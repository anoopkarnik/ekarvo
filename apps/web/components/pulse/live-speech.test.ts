import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

const source = readFileSync("public/pulse-voice/live.js", "utf8");
const noiseModule = new WebAssembly.Module(
  new Uint8Array(readFileSync("public/pulse-voice/rnnoise.wasm")),
);
type Settings = {
  noise: boolean;
  clarity: boolean;
  utterance: boolean;
  run?: number;
  bypass: boolean;
  transcribe: boolean;
};
type Processor = {
  port: {
    onmessage(msg: {
      data:
        | Partial<Settings>
        | { stop: true }
        | { ack: true }
        | { speechAck: true };
    }): void;
  };
  process(input: Float32Array[][], output: Float32Array[][]): boolean;
};
function session(overrides: Partial<Settings> = {}) {
  const settings = {
    noise: true,
    clarity: true,
    utterance: false,
    bypass: false,
    transcribe: false,
    ...overrides,
  };
  const messages: {
    samples?: Float32Array;
    speech?: Float32Array;
    voiced?: boolean;
    speechDrop?: boolean;
    run?: number;
    active?: boolean;
  }[] = [];
  let make!: () => Processor;
  runInNewContext(source, {
    sampleRate: 48000,
    AudioWorkletProcessor: class {
      port = {
        postMessage: (
          msg: (typeof messages)[number],
          transfer: ArrayBuffer[] = [],
        ) => {
          messages.push(structuredClone(msg, { transfer }));
        },
      };
    },
    registerProcessor(_: string, Worklet: new (opts: unknown) => Processor) {
      make = () =>
        new Worklet({ processorOptions: { module: noiseModule, settings } });
    },
  });
  const processor = make();
  function render(input: Float32Array) {
    const out = new Float32Array(input.length);
    for (let i = 0; i < input.length; i += 128)
      processor.process(
        [[input.subarray(i, i + 128)]],
        [[out.subarray(i, i + 128)]],
      );
    return out;
  }
  return {
    processor,
    messages,
    render,
    configure: (change: Partial<Settings>) => {
      Object.assign(settings, change);
      processor.port.onmessage({ data: { ...settings } });
    },
    ack: (channel: "ack" | "speechAck") =>
      processor.port.onmessage({
        data: channel === "ack" ? { ack: true } : { speechAck: true },
      }),
  };
}
it("aligns the original with the two-frame live path without changing pitch or timing", () => {
  const { render } = session({ bypass: true });
  const input = Float32Array.from(
    { length: 4800 },
    (_, i) => 0.1 * Math.sin((2 * Math.PI * 220 * i) / 48000),
  );
  const out = render(input);
  expect(out.slice(0, 960).every((x) => x === 0)).toBe(true);
  expect(out.slice(960)).toEqual(input.slice(0, -960));
});
it("reduces steady noise and sends only meter values by default", () => {
  const { render, messages } = session();
  let seed = 5;
  const noise = Float32Array.from({ length: 48000 }, () => {
    seed = (16807 * seed) % 2147483647;
    return 0.04 * (seed / 2147483647 - 0.5);
  });
  const out = render(noise);
  const power = (signal: Float32Array) =>
    signal.slice(24000).reduce((sum, x) => sum + x * x, 0);
  expect(power(out)).toBeLessThan(power(noise) * 0.1);
  expect(messages.length).toBeGreaterThan(0);
  expect(messages.every((m) => !m.samples && !m.speech && !m.active)).toBe(
    true,
  );
});
it("bounds queued captions, clears partial frames on opt-out and stops the worklet", () => {
  const { processor, render, messages, configure } = session({
    transcribe: true,
    noise: false,
    clarity: false,
  });
  render(new Float32Array(48000).fill(0.25));
  const chunks = () => messages.filter((m) => m.samples);
  expect(chunks()).toHaveLength(6);
  configure({ transcribe: false });
  render(new Float32Array(4800));
  expect(chunks()).toHaveLength(6);
  configure({ transcribe: true });
  render(new Float32Array(5280));
  expect(chunks()).toHaveLength(7);
  expect(
    chunks()
      .at(-1)
      ?.samples?.every((x) => x === 0),
  ).toBe(true);
  processor.port.onmessage({ data: { stop: true } });
  expect(processor.process([], [])).toBe(false);
});

it("delivers 100 ms of cleaned speech per packet independently of original playback", () => {
  const monitor = session({ bypass: true, utterance: true });
  const clean = session();
  const input = Float32Array.from({ length: 9600 }, (_, i) =>
    i % 2 ? 0.04 : -0.04,
  );
  const dry = monitor.render(input);
  // The worklet sends each frame before the next playback quantum.
  const padded = new Float32Array(input.length + 480);
  padded.set(input);
  const enhanced = clean.render(padded).slice(480);
  const packets = monitor.messages.filter((m) => m.speech);
  expect(packets).toHaveLength(2);
  expect(monitor.messages.some((m) => m.samples)).toBe(false);
  expect(dry.slice(960)).toEqual(input.slice(0, -960));
  for (const [i, packet] of packets.entries()) {
    expect(packet.speech?.length).toBe(4800);
    expect(
      packet.speech?.every(
        (v, j) => Math.abs(v - enhanced[i * 4800 + j]!) < 1e-7,
      ),
    ).toBe(true);
    expect(typeof packet.voiced).toBe("boolean");
  }
});
it("keeps independent backpressure, reports a single gap, then resumes on speechAck", () => {
  const { messages, render, ack } = session({
    utterance: true,
    transcribe: true,
  });
  const count = () => [
    messages.filter((m) => m.speech).length,
    messages.filter((m) => m.samples).length,
    messages.filter((m) => m.speechDrop).length,
  ];
  const chunk = new Float32Array(4800);
  render(new Float32Array(6 * 4800));
  expect(count()).toEqual([6, 6, 0]);
  ack("ack");
  render(chunk);
  render(chunk);
  expect(count()).toEqual([6, 7, 1]);
  ack("speechAck");
  render(chunk);
  expect(count()).toEqual([7, 7, 1]);
  expect(
    messages.filter((m) => m.speech).every((m) => m.voiced === false),
  ).toBe(true);
  render(chunk);
  expect(count()).toEqual([7, 7, 2]);
});
it("clears speech at opt-out, excluding pre-consent samples and partial frames", () => {
  const { messages, render, configure } = session({
    utterance: true,
    noise: false,
    clarity: false,
  });
  render(new Float32Array(4700).fill(0.3));
  configure({ utterance: false });
  render(new Float32Array(4800).fill(0.3));
  configure({ utterance: true });
  render(new Float32Array(4800));
  expect(messages.some((m) => m.speech)).toBe(false);
  render(new Float32Array(960));
  const chunks = messages.filter((m) => m.speech);
  expect(chunks).toHaveLength(1);
  expect(chunks[0]?.speech?.every((x) => x === 0)).toBe(true);
});

it("clears the old onset window when switching caption or output consent", () => {
  const { render, configure, messages } = session({
    utterance: true,
    run: 1,
    noise: false,
    clarity: false,
  });
  render(new Float32Array(2400).fill(0.2));
  configure({ run: 2 });
  render(new Float32Array(5760));
  const packets = messages.filter((m) => m.speech);
  expect(packets).toHaveLength(1);
  expect(packets[0]?.run).toBe(2);
  expect(packets[0]?.speech?.every((x) => x === 0)).toBe(true);
});
