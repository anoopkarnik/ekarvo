import { beforeEach, describe, expect, it, vi } from "vitest";
import { queryForecast } from "./planning-forecast";
import { forecastInput } from "./planning-schemas";

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  queues: vi.fn(),
  plans: vi.fn(),
  launches: vi.fn(),
  records: vi.fn(),
  attendance: vi.fn(),
  shifts: vi.fn(),
  workers: vi.fn(),
}));

vi.mock("@workspace/database/client", () => ({
  default: {
    pulseCapacityPlan: { findMany: mocks.plans },
    pulseLaunch: { findMany: mocks.launches },
    pulseRecord: { findMany: mocks.records },
    pulseFrontlineEntry: { findMany: mocks.shifts },
    pulseWorker: { findMany: mocks.workers },
  },
}));
vi.mock("./planning-scope", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./planning-scope")>()),
  visiblePlanningAccounts: mocks.access,
  visiblePlanningQueues: mocks.queues,
  capacityScope: () => ({
    organizationId: "org",
    accountId: "org:prototype:meridian",
    runId: 1,
  }),
  planningRun: () => 1,
}));
vi.mock("./planning-leave", () => ({ capacityAttendance: mocks.attendance }));

const base = {
  organizationId: "org",
  accountId: "org:prototype:meridian",
  operatingDate: "2026-11-09",
  start: "2026-11-09",
  horizon: 4,
  grain: "WEEK",
} as const;
const queueId = "org:prototype:meridian:queue:q1";
const ready = "2026-11-09";
const plan = {
  queueId,
  week: ready,
  arrivals: 400,
  openingBacklog: 20,
  rework: 0,
  unitsPerHour: 10,
  grossHours: 30,
  supportHours: 0,
  leaveHours: 0,
  launchUnitsAtSave: 0,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue([
    {
      organizationId: "org",
      account: {
        id: base.accountId,
        name: "Meridian Healthcare",
        demoTier: "core",
      },
      grant: { role: "OPS_MANAGER", teamIds: [] },
      bpo: { demoDataVersion: "2026.11-v1", timezone: "Asia/Kolkata" },
      where: { accountId: base.accountId, organizationId: "org" },
    },
  ]);
  mocks.queues.mockResolvedValue([
    {
      id: queueId,
      externalId: "q1",
      name: "Denial follow-up",
      standardMinutes: 6,
    },
  ]);
  mocks.plans.mockResolvedValue([]);
  mocks.launches.mockResolvedValue([]);
  mocks.records.mockResolvedValue([]);
  mocks.shifts.mockResolvedValue([]);
  mocks.workers.mockResolvedValue([]);
  mocks.attendance.mockResolvedValue(() => ({
    approvedHours: 0,
    scheduledHours: null,
  }));
});

describe("Forecast & FTE reference series", () => {
  it("returns the seeded unified source series with the same demand, supply and uncovered units", async () => {
    const result = await queryForecast("user", forecastInput.parse(base));
    expect(result.totals[0]).toMatchObject({
      period: "2026-11-09",
      demand: 2722,
      plannedHours: 200.82,
      openingInventory: 168,
      closingInventory: 714,
      gapUnits: 714,
      eligibleDays: 5,
    });
    expect(result.totals[0]!.requiredFte).toBeCloseTo(6.805);
    expect(result.queueSummaries[0]?.eligibleDays).toBe(20);
  });

  it("uses working drafts only in the working overlay and never invents supply in plan-only audit", async () => {
    mocks.plans.mockImplementation(({ where }) =>
      Promise.resolve(
        where.status === "PUBLISHED"
          ? [{ ...plan, status: "PUBLISHED", version: 1 }]
          : [
              { ...plan, status: "DRAFT", version: 2, arrivals: 800 },
              { ...plan, status: "PUBLISHED", version: 1 },
            ],
      ),
    );
    const published = await queryForecast("user", forecastInput.parse(base));
    const working = await queryForecast(
      "user",
      forecastInput.parse({ ...base, version: "working" }),
    );
    const explicit = await queryForecast(
      "user",
      forecastInput.parse({ ...base, version: "explicit" }),
    );
    expect(published.totals[0]).toMatchObject({
      demand: 420,
      source: "PUBLISHED",
    });
    expect(working.totals[0]).toMatchObject({ demand: 820, source: "DRAFT" });
    expect(explicit.totals[0]).toMatchObject({
      demand: 420,
      source: "PUBLISHED",
    });
    expect(explicit.totals[1]).toMatchObject({
      plannedFte: null,
      gapUnits: null,
      knownSupplyDays: 0,
    });
  });

  it("retains an arbitrary start day and the same demand and horizon across weekly and monthly views", async () => {
    const start = "2026-11-11";
    const weekly = await queryForecast(
      "user",
      forecastInput.parse({ ...base, start }),
    );
    const monthly = await queryForecast(
      "user",
      forecastInput.parse({ ...base, start, grain: "MONTH" }),
    );
    expect(weekly).toMatchObject({ start, through: "2026-12-08" });
    expect(weekly.totals.map((row) => row.period)).toEqual([
      "2026-11-11",
      "2026-11-18",
      "2026-11-25",
      "2026-12-02",
    ]);
    expect(monthly.totals.map((row) => row.period)).toEqual([
      "2026-11",
      "2026-12",
    ]);
    expect(weekly.horizonSummary).toEqual(monthly.horizonSummary);
  });

  it("incorporates newly approved launch units once in their scheduled month", async () => {
    mocks.launches.mockResolvedValue([
      {
        queueId,
        status: "APPROVED",
        recurrence: "ONE_OFF",
        startDate: "2026-12-01",
        endDate: null,
        units: 100,
      },
    ]);
    const result = await queryForecast(
      "user",
      forecastInput.parse({ ...base, grain: "MONTH" }),
    );
    expect(result.totals.map(({ approvedUnits }) => approvedUnits)).toEqual([
      0, 100,
    ]);
  });

  it("keeps recorded operating trends independent of queue selection and separate by source", async () => {
    mocks.records.mockImplementation(({ where }) =>
      Promise.resolve(
        where.kind === "TIME_ENTRY"
          ? [
              {
                id: "time",
                kind: "TIME_ENTRY",
                source: "pulse-prototype:test",
                occurredAt: new Date("2026-11-06T09:00:00Z"),
                workerId: "worker",
                payload: { hours: 8, category: "PRODUCTIVE" },
              },
            ]
          : [],
      ),
    );
    const result = await queryForecast(
      "user",
      forecastInput.parse({ ...base, queueId }),
    );
    expect(result.observed).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          source: "CLOSED_WEEK",
          period: "2026-10-26",
          coveredDays: 5,
          productionFte: 38.3,
        }),
        expect.objectContaining({
          source: "CONNECTED_SHIFT",
          period: "2026-11-02",
          coveredDays: 1,
          productionFte: 1,
        }),
      ]),
    );
  });

  it("shows the published named staffing evidence without adding it to the unified outlook", async () => {
    mocks.workers.mockResolvedValue([{ id: "worker", name: "Asha Rao" }]);
    mocks.shifts.mockResolvedValue([
      { workerId: "worker", workTypeId: queueId, operatingDate: ready, kind: "SHIFT", startsAt: new Date("2026-11-09T03:30:00Z"), endsAt: new Date("2026-11-09T11:30:00Z") },
      { workerId: "worker", workTypeId: null, operatingDate: ready, kind: "LEAVE", startsAt: new Date("2026-11-09T09:30:00Z"), endsAt: new Date("2026-11-09T11:30:00Z") },
    ]);
    const output = await queryForecast("user", forecastInput.parse({ ...base, queueId }));
    expect(output.staffing).toMatchObject({
      hours: 6,
      intervals: [{
        workerName: "Asha Rao",
        queueName: "Denial follow-up",
        from: "2026-11-09T03:30:00.000Z",
        through: "2026-11-09T09:30:00.000Z",
        proficiency: null,
      }],
    });
    expect(output.totals[0]?.plannedHours).toBeCloseTo(200.82);
  });
});
