import { expect, it } from "vitest";
import { buildShiftPacing } from "./day";

const date = "2026-11-09";
const clock = (hour: string) => new Date(`${date}T${hour}+05:30`);
const window = (from: string, through: string) => ({
  start: clock(from),
  end: clock(through),
});
const bounds = window("00:00:00", "23:59:00");

it("reconciles planned pacing with approved leave, QA and uniquely counted output", () => {
  expect(
    buildShiftPacing({
      bounds,
      shifts: [{ ...window("09:00:00", "17:00:00"), rate: 10 }],
      unavailable: [
        window("11:00:00", "12:00:00"),
        window("11:30:00", "12:30:00"),
      ],
      productiveHours: 2,
      output: [
        { status: "CLOSED", units: 10 },
        { status: "AWAITING_QA", units: 4 },
        { status: "REWORK", units: 3 },
      ],
    }),
  ).toEqual({
    plannedMinutes: 390,
    targetUnits: 65,
    plannedRate: 10,
    acceptedUnits: 10,
    pendingUnits: 4,
    reworkUnits: 3,
    productionMinutes: 120,
    velocity: 7,
    pacingPercent: 22,
  });
});

it("shows an unavailable target and velocity when a dated board has no evidence", () => {
  expect(
    buildShiftPacing({
      bounds,
      shifts: [],
      unavailable: [],
      productiveHours: 0,
      output: [],
    }),
  ).toMatchObject({
    targetUnits: null,
    plannedRate: null,
    pacingPercent: null,
    velocity: null,
  });
});
