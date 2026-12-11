import { describe, expect, it } from "vitest";
import { recoverySnapshot } from "./recovery-snapshot";

describe("recovery preview snapshot", () => {
  it("is stable across record ordering and changes when operational evidence changes", () => {
    const board = {
      donor: { id: "d", demand: 100, rate: 10 },
      recipient: { id: "r", demand: 90, rate: 8 },
      people: [
        { id: "a", qualified: true },
        { id: "b", qualified: true },
      ],
      shifts: [{ workerId: "a", queueId: "d", from: 0, to: 480 }],
      leave: [],
      activeWork: [],
      observed: [],
    };
    const first = recoverySnapshot(board);
    expect(
      recoverySnapshot({ ...board, people: [...board.people].reverse() }),
    ).toBe(first);
    expect(
      recoverySnapshot({
        ...board,
        leave: [{ workerId: "a", from: 30, to: 60 }],
      }),
    ).not.toBe(first);
    expect(
      recoverySnapshot({
        ...board,
        recipient: { ...board.recipient, demand: 91 },
      }),
    ).not.toBe(first);
  });
});

it("invalidates the preview when underlying operational evidence changes", () => {
  const board = {
    donor: { id: "d", demand: 1, rate: 1 },
    recipient: { id: "r", demand: 1, rate: 1 },
    people: [],
    shifts: [],
    leave: [],
    activeWork: [],
    observed: [],
  };
  expect(recoverySnapshot(board, [{ certification: "current" }])).not.toBe(
    recoverySnapshot(board, [{ certification: "expired" }]),
  );
});
