import { expect, it } from "vitest";
import {
  automationPreview,
  evidenceSource,
  activeRunEvidence,
  reportingDate,
  reservedPulseSource,
} from "./workspace-features";

it("models pilot reach, handbacks, retained human work, and runtime cost independently", () => {
  const result = automationPreview({
    weeklyUnits: 1000,
    baselineMinutes: 10,
    coveragePct: 50,
    handbackPct: 20,
    reviewMinutes: 2,
    processingRate: 60,
    runtimeCost: 0.25,
    laborRate: 30,
  });
  expect(result).toMatchObject({
    attempted: 500,
    successful: 400,
    handbacks: 100,
    humanHours: 113.33,
    releasedHours: 53.33,
    runtimeHours: 8.33,
    runtimeSpend: 125,
    weeklyNet: 1475,
  });
});

it("keeps modeled fixtures and demo run events distinct from live observations", () => {
  expect(evidenceSource("pulse-prototype:2026.11-v1")).toBe("synthetic");
  expect(evidenceSource("csv-import")).toBe("observed");
  expect(
    ["pulse-demo", "pulse-frontline:2", " PULSE-PROTOTYPE:fixture "].every(
      reservedPulseSource,
    ),
  ).toBe(true);
  expect(reservedPulseSource("legacy-csv")).toBe(false);
  expect(activeRunEvidence(2)).toEqual({
    OR: [
      { source: { not: { startsWith: "pulse-frontline:" } } },
      { source: "pulse-frontline:2" },
    ],
  });
  expect(reportingDate(new Date("2026-12-02T20:00:00Z"), "Asia/Kolkata")).toBe(
    "2026-12-03",
  );
});
