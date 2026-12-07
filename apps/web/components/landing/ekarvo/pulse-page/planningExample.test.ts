import { describe, expect, it } from "vitest";
import {
  evaluatePlanningOption,
  previewLeaveResponse,
} from "./planningExample";

describe("public Pulse planning example", () => {
  it("reconciles every capacity option with the source team's protected work", () => {
    const current = evaluatePlanningOption("current");
    const reallocate = evaluatePlanningOption("reallocate");
    const combined = evaluatePlanningOption("combined");

    expect([current.capacity, reallocate.capacity, combined.capacity]).toEqual([
      1000, 1120, 1200,
    ]);
    expect([current.gap, reallocate.gap, combined.gap]).toEqual([200, 80, 0]);
    expect(reallocate.reassigned).toBe(120);
    expect(combined.rules).toBe(80);
    expect(reallocate.donorCapacity).toBe(reallocate.donorFloor);
    expect(current.donorCapacity - reallocate.donorCapacity).toBe(
      reallocate.reassigned,
    );
  });

  it("adds separately modeled delivery costs before calculating contribution", () => {
    const reallocate = evaluatePlanningOption("reallocate");
    const combined = evaluatePlanningOption("combined");
    expect([reallocate.additionalCost, combined.additionalCost]).toEqual([
      720, 880,
    ]);
    expect(reallocate.margin).toBeCloseTo(24);
    expect(combined.margin).toBeCloseTo(22.66667);
  });

  it("retains uncovered work when overtime has lower capacity", () => {
    expect(previewLeaveResponse("reassign")).toEqual({
      shortfall: 240,
      coverage: 240,
      gap: 0,
    });
    expect(previewLeaveResponse("overtime")).toEqual({
      shortfall: 240,
      coverage: 180,
      gap: 60,
    });
  });
});
