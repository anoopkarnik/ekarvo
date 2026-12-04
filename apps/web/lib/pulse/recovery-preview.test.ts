import { describe, expect, it } from "vitest";
import { previewCoverage } from "./recovery-preview";

const board = {
  donor: { id: "denials", demand: 200, rate: 10 },
  recipient: { id: "appeals", demand: 80, rate: 10 },
  people: [
    { id: "dev", qualified: false },
    { id: "mira", qualified: true },
    { id: "asha", qualified: true },
  ],
  shifts: ["dev", "mira", "asha"].map((workerId) => ({
    workerId, queueId: "denials", from: 0, to: 480,
  })),
  leave: [{ workerId: "mira", from: 0, to: 480 }],
  activeWork: [],
  observed: [],
};

describe("coverage recovery preview", () => {
  it("matches the reference connected board's initial candidate and uncovered demand", () => {
    const result = previewCoverage(board, { from: 0, to: 120, minimumCoverage: 1 });
    expect(result?.candidates).toEqual([
      { workerId: "dev", eligibility: "unqualified" },
      { workerId: "mira", eligibility: "onLeave" },
      { workerId: "asha", eligibility: "eligible" },
    ]);
    expect(result?.uncovered).toEqual({
      donor: { before: 40, after: 60 },
      recipient: { before: 80, after: 60 },
    });
  });

  it("tests coverage across the entire proposed interval, counting each worker once", () => {
    const result = previewCoverage({
      ...board,
      observed: [
        { workerId: "dev", from: 60, to: 90, productiveQueueId: null },
      ],
      shifts: [...board.shifts, { ...board.shifts[0]! }],
    }, { from: 0, to: 120, minimumCoverage: 1 });
    expect(result?.candidates.at(-1)?.eligibility).toBe("donorMinimum");
    expect(result?.uncovered.donor).toEqual({ before: 45, after: 45 });
  });

  it("keeps tracked work commitments and rejects empty or invalid intervals", () => {
    expect(previewCoverage({
      ...board, activeWork: [{ workerId: "asha", from: 50, to: 90 }],
    }, { from: 0, to: 120, minimumCoverage: 1 })?.candidates.at(-1)?.eligibility)
      .toBe("trackedWork");
    expect(previewCoverage(board, { from: 1, to: 1, minimumCoverage: 1 })).toBeNull();
  });
});
