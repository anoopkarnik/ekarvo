import { describe, expect, it } from "vitest";
import { pulsePrototypeViews } from "@workspace/database/pulse-prototype-views";
import { evaluateLab, type LabBase, type LabParams } from "./decision-lab";

const lab = (
  pulsePrototypeViews.lab as unknown as Record<
    string,
    {
      params: LabParams;
      base: LabBase;
      presets: Record<string, { gap: number; cost: number }>;
    }
  >
).meridian!;
const none = {
  staff: 0,
  overtime: 0,
  capacityUnits: 0,
  directCost: 0,
  reworkUnits: lab.base.reworkUnits,
  qualityCost: 0,
};

describe("Decision lab service scenario", () => {
  it("matches the prototype engine for each illustrative option", () => {
    for (const [key, scenario] of [
      ["redeploy", { staff: 2, overtime: 0 }],
      ["overtime", { staff: 0, overtime: 2 }],
      ["combined", { staff: 2, overtime: 1 }],
    ] as const) {
      const q = evaluateLab(lab.params, lab.base, none, {
        donor: "eligible",
        ...scenario,
      });
      expect(q.result.gap).toBeCloseTo(lab.presets[key]!.gap, 3);
      expect(q.incrementalCost).toBe(lab.presets[key]!.cost);
    }
  });
  it("applies donor policy, pool and overtime limits", () => {
    expect(
      evaluateLab(lab.params, lab.base, none, {
        donor: "restricted",
        staff: 1,
        overtime: 0,
      }).reason,
    ).toBe("restricted");
    expect(
      evaluateLab(lab.params, lab.base, none, {
        donor: "eligible",
        staff: 6,
        overtime: 0,
      }).reason,
    ).toBe("pool");
    expect(
      evaluateLab(
        lab.params,
        lab.base,
        { ...none, overtime: 4 },
        { donor: "eligible", staff: 0, overtime: 2 },
      ).reason,
    ).toBe("limits");
    expect(
      evaluateLab(lab.params, lab.base, none, {
        donor: "eligible",
        staff: 0,
        overtime: 0,
      }).reason,
    ).toBe("empty");
  });
});
