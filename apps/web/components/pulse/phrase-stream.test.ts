import { afterEach, expect, it, vi } from "vitest";
import { localOrigin, PhraseStream, Segmenter } from "./phrase-stream";

const frame = () => new Float32Array(4800).fill(0.2);
afterEach(() => {
  vi.unstubAllGlobals();
});

it("keeps conversion on loopback", () => {
  for (const origin of [
    "https://example.test",
    "http://localhost.example",
    "http://127.0.0.1.example",
    "http://localhost@third.test",
  ])
    expect(localOrigin(new URL(origin))).toBe(false);
  expect(localOrigin(new URL("http://localhost:3117"))).toBe(true);
  expect(localOrigin(new URL("http://127.0.0.1:3117"))).toBe(true);
});

it("keeps 200 ms of onset, tolerates a short pause and scrubs input after the turn", () => {
  const s = new Segmenter();
  const oldest = frame(),
    first = frame();
  s.add(oldest, false);
  s.add(first, false);
  s.add(frame(), false);
  expect(oldest[0]).toBe(0);
  s.add(frame(), true);
  for (let i = 0; i < 2; i++) expect(s.add(frame(), false)).toBeUndefined();
  s.add(frame(), true);
  s.add(frame(), false);
  s.add(frame(), false);
  const audio = s.add(frame(), false);
  expect(audio?.length).toBe(9 * 2400);
  expect(first[0]).toBe(0);
  expect(s.flush()).toBeUndefined();
});

it("bounds unbroken speech at 12 seconds and drops partial segments on close", () => {
  const s = new Segmenter();
  for (let i = 0; i < 119; i++) expect(s.add(frame(), true)).toBeUndefined();
  expect(s.add(frame(), true)?.length).toBe(12 * 24000);
  const last = frame();
  s.add(last, true);
  s.clear();
  expect(last.every((x) => x === 0)).toBe(true);
});

function setup() {
  vi.stubGlobal("location", new URL("http://localhost:3117/pulse"));
  const mock = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      json: async () => ({ status: "heard", transcript: "first" }),
    });
  vi.stubGlobal("fetch", mock);
  const events = { caption: vi.fn(), status: vi.fn() };
  const stream = new PhraseStream(
    {} as AudioContext,
    {} as AudioNode,
    { convert: true, captions: true, compare: false, strength: 0.85 },
    events,
  );
  return { stream, mock, events };
}
it("finishes the last requested caption after stop without playing anything", async () => {
  const { stream, mock, events } = setup();
  stream.add(frame(), true);
  stream.add(frame(), true);
  await stream.finishText();
  expect(mock).toHaveBeenCalledOnce();
  expect(mock.mock.calls[0]?.[1]).toMatchObject({
    headers: { "X-Pulse-Mode": "caption" },
    cache: "no-store",
    redirect: "error",
    mode: "same-origin",
  });
  expect(events.caption).toHaveBeenCalledWith("first", true);
  stream.close();
});

it("does not submit fragments on either side of a dropped packet", () => {
  const { stream, mock } = setup();
  stream.add(frame(), true);
  stream.drop();
  stream.add(frame(), true);
  for (let i = 0; i < 3; i++) stream.add(frame(), false);
  expect(mock).not.toHaveBeenCalled();
  stream.close();
});

it("cancels in-flight requests and ignores late replies when the panel closes", async () => {
  const { stream, mock, events } = setup();
  stream.add(frame(), true);
  for (let i = 0; i < 3; i++) stream.add(frame(), false);
  const signal = mock.mock.calls[0]?.[1].signal;
  stream.close();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(signal.aborted).toBe(true);
  expect(events.caption).not.toHaveBeenCalled();
});
