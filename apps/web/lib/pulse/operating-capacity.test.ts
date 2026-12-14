import { describe, expect, it } from "vitest";
import {
  calculateQualifiedCapacity,
  type CapacityInput,
} from "./operating-capacity";
import type { OperatingDemand } from "./operating-demand";

const time = (hour: number) =>
  `2026-12-14T${String(hour).padStart(2, "0")}:00:00Z`;

function work(overrides: Partial<OperatingDemand> = {}): OperatingDemand {
  return {
    id: "urgent",
    queueId: "queue-a",
    arrivedAt: time(9),
    deadline: { kind: "known", dueAt: time(12) },
    remainingUnits: 100,
    workUnit: "claim",
    priority: 1,
    ...overrides,
  };
}

function calculate(overrides: Partial<CapacityInput> = {}) {
  return calculateQualifiedCapacity({
    from: time(9),
    through: time(15),
    demand: [work()],
    shifts: [
      {
        workerId: "worker-a",
        queueId: "queue-a",
        start: time(9),
        end: time(15),
      },
    ],
    qualifications: [],
    unavailable: [],
    rates: [
      {
        queueId: "queue-a",
        workUnit: "claim",
        unitsPerHour: 10,
        source: "standard",
      },
    ],
    ...overrides,
  });
}

describe("qualified capacity by cutoff", () => {
  it("counts overlapping leave and protected QA once and respects certification expiry", () => {
    const result = calculate({
      demand: [work({ requiredSkill: "claims", minimumProficiency: 3 })],
      shifts: [
        {
          workerId: "worker-a",
          queueId: "queue-a",
          start: time(9),
          end: time(15),
        },
        {
          workerId: "worker-b",
          queueId: "queue-a",
          start: time(9),
          end: time(15),
        },
        {
          workerId: "worker-c",
          queueId: "queue-a",
          start: time(9),
          end: time(15),
        },
      ],
      qualifications: [
        {
          workerId: "worker-a",
          skill: "claims",
          start: time(8),
          end: time(12),
          proficiency: 3,
        },
        {
          workerId: "worker-b",
          skill: "claims",
          start: time(8),
          proficiency: 2,
        },
        { workerId: "worker-c", skill: "claims", start: time(8) },
      ],
      unavailable: [
        { workerId: "worker-a", start: time(9), end: time(11), kind: "leave" },
        {
          workerId: "worker-a",
          start: time(10),
          end: time(11),
          kind: "protected-qa",
        },
      ],
    });
    expect(
      result.allocations.map(({ workerId, units }) => ({ workerId, units })),
    ).toEqual([{ workerId: "worker-a", units: 10 }]);
    expect(
      result.workerTime.find((row) => row.workerId === "worker-a"),
    ).toMatchObject({
      scheduledMinutes: 360,
      unavailableMinutes: 120,
      processingMinutes: 60,
    });
    expect(result.deadlineBuckets).toMatchObject([
      { dueUnits: 100, projectedOnTimeUnits: 10, unitsAtRisk: 90 },
    ]);
  });

  it("uses explicit queue-/worker-specific rates and identifies the applied rate source", () => {
    const result = calculate({
      demand: [work({ remainingUnits: 200, subtype: "appeal" })],
      rates: [
        {
          queueId: "queue-b",
          workUnit: "claim",
          unitsPerHour: 999,
          source: "measured",
        },
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 10,
          source: "standard",
        },
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 30,
          source: "planned",
          workerId: "worker-a",
        },
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 40,
          source: "measured",
          workerId: "worker-a",
          subtype: "appeal",
          start: time(10),
        },
      ],
    });
    expect(result.allocations.slice(0, 2)).toMatchObject([
      { units: 30, rate: { source: "planned", unitsPerHour: 30 } },
      { units: 80, rate: { source: "measured", unitsPerHour: 40 } },
    ]);
    expect(result.deadlineBuckets[0]?.projectedOnTimeUnits).toBe(110);
  });

  it("reports unknown rate explicitly without treating it as zero productivity", () => {
    const result = calculate({ rates: [] });
    expect(result.allocations).toEqual([]);
    expect(result.issues).toContainEqual({
      kind: "unknown-rate",
      workerId: "worker-a",
      queueId: "queue-a",
      demandId: "urgent",
    });
  });

  it("declines contradictory equally ranked rates rather than falling back silently", () => {
    const result = calculate({
      rates: [
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 10,
          source: "standard",
        },
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 20,
          source: "planned",
        },
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 22,
          source: "planned",
        },
      ],
    });
    expect(result.allocations).toEqual([]);
    expect(result.issues).toContainEqual({
      kind: "conflicting-rate",
      workerId: "worker-a",
      queueId: "queue-a",
      demandId: "urgent",
    });
  });

  it("does not invent cutoffs for undated or unresolved work", () => {
    const result = calculate({
      demand: [
        work({ id: "undated", deadline: { kind: "none" }, remainingUnits: 5 }),
        work({
          id: "unresolved",
          deadline: { kind: "unresolved", reason: "No source date" },
          remainingUnits: 5,
        }),
      ],
    });
    expect(result.deadlineBuckets).toEqual([]);
    expect(result.demand).toMatchObject([
      { id: "undated", deadline: { kind: "none" }, projectedUnits: 5 },
      { id: "unresolved", deadline: { kind: "unresolved" }, projectedUnits: 5 },
    ]);
    expect(result.issues).toContainEqual({
      kind: "unresolved-deadline",
      demandId: "unresolved",
      queueId: "queue-a",
      reason: "No source date",
    });
  });

  it("allocates once across cutoffs and never processes work before arrival", () => {
    const result = calculate({
      demand: [
        work({ id: "late-arrival", arrivedAt: time(11), remainingUnits: 20 }),
        work({
          id: "later-cutoff",
          deadline: { kind: "known", dueAt: time(13) },
          remainingUnits: 30,
        }),
      ],
      through: time(13),
    });
    expect(
      result.allocations.find((row) => row.demandId === "late-arrival")?.start,
    ).toBe("2026-12-14T11:00:00.000Z");
    expect(result.deadlineBuckets).toMatchObject([
      { dueUnits: 20, projectedOnTimeUnits: 10, unitsAtRisk: 10 },
      { dueUnits: 30, projectedOnTimeUnits: 30, unitsAtRisk: 0 },
    ]);
    expect(
      result.allocations.reduce((total, row) => total + row.units, 0),
    ).toBe(40);
  });

  it("excludes a conflicting interval across queues and deduplicates overlapping same-queue shifts", () => {
    const result = calculate({
      shifts: [
        {
          workerId: "worker-a",
          queueId: "queue-a",
          start: time(9),
          end: time(13),
        },
        {
          workerId: "worker-a",
          queueId: "queue-a",
          start: time(10),
          end: time(14),
        },
        {
          workerId: "worker-a",
          queueId: "queue-b",
          start: time(11),
          end: time(12),
        },
      ],
    });
    expect(result.issues).toContainEqual({
      kind: "assignment-conflict",
      workerId: "worker-a",
      queueIds: ["queue-a", "queue-b"],
    });
    expect(result.workerTime[0]).toMatchObject({
      scheduledMinutes: 300,
      conflictingMinutes: 60,
      processingMinutes: 240,
    });
    expect(result.deadlineBuckets[0]).toMatchObject({
      projectedOnTimeUnits: 20,
      unitsAtRisk: 80,
    });
  });

  it("judges donor queues against their own cutoffs and service rates", () => {
    const result = calculate({
      demand: [
        work({
          id: "donor",
          queueId: "queue-b",
          deadline: { kind: "known", dueAt: time(10) },
          remainingUnits: 12,
        }),
        work({ id: "recipient", remainingUnits: 20 }),
      ],
      shifts: [
        {
          workerId: "worker-a",
          queueId: "queue-b",
          start: time(9),
          end: time(10),
        },
        {
          workerId: "worker-a",
          queueId: "queue-a",
          start: time(10),
          end: time(12),
        },
      ],
      rates: [
        {
          queueId: "queue-a",
          workUnit: "claim",
          unitsPerHour: 10,
          source: "standard",
        },
        {
          queueId: "queue-b",
          workUnit: "claim",
          unitsPerHour: 8,
          source: "standard",
        },
      ],
    });
    expect(result.deadlineBuckets).toMatchObject([
      { queueId: "queue-b", projectedOnTimeUnits: 8, unitsAtRisk: 4 },
      { queueId: "queue-a", projectedOnTimeUnits: 20, unitsAtRisk: 0 },
    ]);
  });

  it("compares explicit overnight instants across time zones and daylight-saving changes", () => {
    const result = calculate({
      from: "2026-11-01T00:00:00-04:00",
      through: "2026-11-01T03:00:00-05:00",
      demand: [
        work({
          arrivedAt: "2026-11-01T04:00:00Z",
          deadline: { kind: "known", dueAt: "2026-11-01T08:00:00Z" },
        }),
      ],
      shifts: [
        {
          workerId: "worker-a",
          queueId: "queue-a",
          start: "2026-10-31T23:00:00-04:00",
          end: "2026-11-01T03:00:00-05:00",
        },
      ],
    });
    expect(result.workerTime[0]?.scheduledMinutes).toBe(240);
    expect(result.deadlineBuckets[0]?.projectedOnTimeUnits).toBe(40);
  });

  it("leaves risk unresolved when the deadline is beyond the calculation horizon", () => {
    const result = calculate({ through: time(10) });
    expect(result.deadlineBuckets[0]).toMatchObject({
      projectedOnTimeUnits: 10,
      unitsAtRisk: null,
    });
  });
});
