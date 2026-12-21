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
  soften: number;
  bypass: boolean;
  transcribe: boolean;
};
type Processor = {
  port: { onmessage(msg: { data: Partial<Settings> | { stop: true } }): void };
  process(input: Float32Array[][], output: Float32Array[][]): boolean;
};
function session(overrides: Partial<Settings> = {}) {
  const settings = {
    noise: true,
    clarity: true,
    soften: 0.6,
    bypass: false,
    transcribe: false,
    ...overrides,
  };
  const messages: { samples?: Float32Array; active?: boolean }[] = [];
  let make!: () => Processor;
  runInNewContext(source, {
    sampleRate: 48000,
    AudioWorkletProcessor: class {
      port = {
        postMessage: (msg: (typeof messages)[number]) => messages.push(msg),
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
    configure: (transcribe: boolean) =>
      processor.port.onmessage({ data: { ...settings, transcribe } }),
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
it("reduces steady noise and sends only meter values unless transcription is enabled", () => {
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
  expect(messages.every((m) => !m.samples && !m.active)).toBe(true);
});
it("bounds queued speech, clears partial frames on opt-out and stops the worklet", () => {
  const { processor, render, messages, configure } = session({
    transcribe: true,
    bypass: true,
  });
  render(new Float32Array(48000).fill(0.25));
  const chunks = () => messages.filter((m) => m.samples);
  expect(chunks()).toHaveLength(6);
  configure(false);
  render(new Float32Array(4800));
  expect(chunks()).toHaveLength(6);
  configure(true);
  render(new Float32Array(4800));
  expect(chunks()).toHaveLength(7);
  expect(
    chunks()
      .at(-1)
      ?.samples?.every((x) => x === 0),
  ).toBe(true);
  processor.port.onmessage({ data: { stop: true } });
  expect(processor.process([], [])).toBe(false);
});
