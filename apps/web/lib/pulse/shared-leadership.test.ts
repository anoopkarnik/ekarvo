import { describe, expect, it } from "vitest";
import {
  reconcileSharedLedger,
  sharedLeadershipLedger,
} from "./shared-leadership";

describe("shared leadership allocation", () => {
  it("splits one lead's day across engagements at the effective rate", () => {
    const result = reconcileSharedLedger(sharedLeadershipLedger, "2026-11-09");
    expect(result.engagements).toEqual([
      expect.objectContaining({
        name: "Meridian revenue operations",
        minutes: 120,
        fte: 0.25,
        cost: 160,
      }),
      expect.objectContaining({
        name: "Northstar finance operations",
        minutes: 360,
        fte: 0.75,
        cost: 480,
      }),
    ]);
    expect(result).toMatchObject({ people: 1, workedMinutes: 480, cost: 640 });
  });

  it("has no allocation on a day without time records", () => {
    expect(
      reconcileSharedLedger(sharedLeadershipLedger, "2026-11-10").engagements,
    ).toHaveLength(0);
  });
});
