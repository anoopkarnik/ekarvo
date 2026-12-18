import { describe, expect, it } from "vitest";
import { coveredLeaveHours } from "./planning-leave";

it("subtracts approved leave only where it overlaps a worker's dated queue allocation", () => {
  const interval = (from: string, through: string) => ({
    startsAt: new Date(`2026-11-09T${from}:00Z`),
    endsAt: new Date(`2026-11-09T${through}:00Z`),
  });
  const shifts = [
    {
      workerId: "asha",
      workTypeId: "denials",
      operatingDate: "2026-11-09",
      ...interval("09:00", "12:00"),
    },
    {
      workerId: "asha",
      workTypeId: "appeals",
      operatingDate: "2026-11-09",
      ...interval("12:00", "16:00"),
    },
  ];
  const leave = [
    {
      workerId: "asha",
      operatingDate: "2026-11-09",
      ...interval("11:00", "14:00"),
    },
  ];
  expect(Object.fromEntries(coveredLeaveHours(shifts, leave))).toEqual({
    "denials:2026-11-09": 1,
    "appeals:2026-11-09": 2,
  });

  // Two sources can cover the same absence. Count each scheduled minute once.
  const overlapping = { ...leave[0]!, ...interval("10:30", "12:30") };
  const separate = { ...leave[0]!, ...interval("15:00", "15:30") };
  const absences = [
    separate,
    ...leave,
    overlapping,
    ...leave,
    { ...overlapping, workerId: "another-worker" },
  ];
  expect(Object.fromEntries(coveredLeaveHours(shifts, absences))).toEqual({
    "denials:2026-11-09": 1.5,
    "appeals:2026-11-09": 2.5,
  });

  // Overlapping shifts on the same worker-day also never subtract the same leave hour twice.
  const overlappingShifts = [
    ...shifts,
    {
      workerId: "asha",
      workTypeId: "appeals",
      operatingDate: "2026-11-09",
      ...interval("10:00", "13:00"),
    },
  ];
  expect(
    Object.fromEntries(coveredLeaveHours(overlappingShifts, absences)),
  ).toEqual({
    "denials:2026-11-09": 1.5,
    "appeals:2026-11-09": 2.5,
  });
});
import {
  approvedLaunchUnits,
  comparePricing,
  forecastWeek,
  summarizeForecast,
} from "./planning-model";

describe("Pulse planning estimates", () => {
  it("prorates an approved launch to eligible weekdays and skips drafts", () => {
    const launches = [
      {
        status: "APPROVED",
        startDate: "2026-11-11",
        endDate: "2026-11-17",
        recurrence: "WEEKLY",
        units: 100,
      },
      {
        status: "DRAFT",
        startDate: "2026-11-09",
        endDate: null,
        recurrence: "WEEKLY",
        units: 500,
      },
      {
        status: "APPROVED",
        startDate: "2026-11-16",
        endDate: null,
        recurrence: "ONE_OFF",
        units: 10,
      },
    ] as const;
    expect(approvedLaunchUnits(launches, "2026-11-09")).toBe(60);
    expect(approvedLaunchUnits(launches, "2026-11-16")).toBe(50);
    expect(approvedLaunchUnits(launches, "2026-11-23")).toBe(0);
  });

  it("applies only the intake change since publication and computes FTE from an explicit rate", () => {
    expect(
      forecastWeek({
        baselineArrivals: 400,
        baselineHours: 20,
        unitsPerHour: 10,
        backlog: 0,
        approvedUnits: 100,
        source: "DEMO_MODEL",
        plan: {
          arrivals: 460,
          openingBacklog: 20,
          rework: 10,
          unitsPerHour: 10,
          grossHours: 54,
          leaveHours: 8,
          supportHours: 6,
          launchUnitsAtSave: 60,
        },
      }),
    ).toMatchObject({
      arrivals: 500,
      demand: 530,
      plannedHours: 40,
      requiredHours: 53,
      requiredFte: 1.325,
      plannedFte: 1,
      gapUnits: 130,
      source: "PUBLISHED",
    });
  });

  it("keeps incomplete evidence unknown and keeps queue shortfalls even with spare capacity elsewhere", () => {
    const params = {
      baselineArrivals: 200,
      unitsPerHour: 10,
      backlog: 0,
      approvedUnits: 0,
      source: "OBSERVED_BASELINE",
      plan: null,
    } as const;
    const missing = forecastWeek({ ...params, baselineHours: null });
    expect(missing).toMatchObject({
      plannedHours: null,
      gapUnits: null,
      requiredFte: 0.5,
    });
    const known = [
      forecastWeek({ ...params, baselineHours: 10 }),
      forecastWeek({ ...params, baselineHours: 45 }),
    ];
    expect(summarizeForecast(known, 5)).toMatchObject({
      plannedFte: 1.375,
      gapUnits: 100,
      gapFte: 0.25,
    });
    expect(summarizeForecast([missing, ...known], 5)).toMatchObject({
      plannedFte: null,
      gapUnits: null,
    });
    expect(summarizeForecast([], 5)).toMatchObject({
      demand: null,
      requiredFte: null,
    });
  });

  it("marks forecasts without a demand baseline as unknown even when launch evidence exists", () => {
    expect(
      forecastWeek({
        baselineArrivals: null,
        baselineHours: 10,
        unitsPerHour: 3,
        backlog: 0,
        approvedUnits: 50,
        source: "INSUFFICIENT",
        plan: null,
      }),
    ).toMatchObject({
      arrivals: null,
      demand: null,
      requiredHours: null,
      approvedUnits: 50,
    });
  });

  it("compares discount and gainshare without double-counting the same savings", () => {
    expect(
      comparePricing({
        basisRevenue: 1000,
        basisCost: 720,
        discountPct: 5,
        marginFloor: 25,
        downsideCost: 50,
        savings: 100,
        gainsharePct: 40,
      }),
    ).toMatchObject({
      discountedRevenue: 950,
      baseContribution: 280,
      scenarioCost: 670,
      contribution: 280,
      marginPct: (280 / 950) * 100,
      clientGainshare: 40,
      retainedSavings: 60,
    });
    expect(
      comparePricing({
        basisRevenue: 0,
        basisCost: 25,
        discountPct: 0,
        marginFloor: 25,
        downsideCost: 0,
        savings: 0,
        gainsharePct: 0,
      }),
    ).toMatchObject({ marginPct: null, meetsFloor: null });
  });
});

describe("capacity queue context", () => {
  it("does not select a different queue when an explicit queue is unavailable", async () => {
    const { selectCapacityQueue } = await import("./capacity-docket");
    const queues = [{ id: "one" }, { id: "two" }];
    expect(selectCapacityQueue(queues, "missing", "one")).toBeUndefined();
    expect(selectCapacityQueue(queues, "two", "one")).toEqual(queues[1]);
    expect(selectCapacityQueue(queues, null, "one")).toEqual(queues[0]);
  });
});

it("charges overnight leave to the week of the overlapping shift even across Monday midnight", () => {
  const totals = coveredLeaveHours(
    [
      {
        workTypeId: "night",
        workerId: "a",
        operatingDate: "2026-11-08",
        startsAt: new Date("2026-11-08T23:00:00Z"),
        endsAt: new Date("2026-11-09T03:00:00Z"),
      },
    ],
    [
      {
        workerId: "a",
        operatingDate: "2026-11-09",
        startsAt: new Date("2026-11-09T00:30:00Z"),
        endsAt: new Date("2026-11-09T01:45:00Z"),
      },
    ],
  );
  expect(Object.fromEntries(totals)).toEqual({ "night:2026-11-02": 1.25 });
});
