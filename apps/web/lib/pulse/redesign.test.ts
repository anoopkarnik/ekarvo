import { describe, expect, it } from "vitest";
import { modelRedesign, redesignDefaults, redesignProfiles } from "./redesign";

const account = { volume: 4900, rate: 18, revenue: 94000, unitCost: 22, queue: "Claims follow-up", team: "Claims North" };

describe("Human–AI redesign model", () => {
  it("reproduces the prototype's Meridian pilot at default inputs", () => {
    const model = modelRedesign(redesignProfiles.meridian!, account, redesignDefaults);
    expect(model.flow).toEqual({ suitable: 2940, attempted: 1029, handback: 123, success: 906, retained: 3871 });
    expect(model.costs.baselineHours).toBeCloseTo(102.9, 1);
    expect(model.costs.releasedHours).toBeCloseTo(69.4, 1);
    expect(model.costs).toMatchObject({ pilotCost: 306.38, before: 2263.8, after: 1043.38, netValue: 1220.42 });
    expect(model.eligible).toBe(true);
  });
  it("keeps final authorization human and rejects pilots without a benefit", () => {
    expect(modelRedesign(redesignProfiles.meridian!, account, { ...redesignDefaults, candidate: "authorize" }).reason).toBe("humanOnly");
    expect(modelRedesign(redesignProfiles.meridian!, account, { ...redesignDefaults, exception: 100 }).reason).toBe("noBenefit");
    expect(modelRedesign(redesignProfiles.meridian!, account, { ...redesignDefaults, coverage: 0 }).reason).toBe("invalid");
  });
});
