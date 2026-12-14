import type { OperatingDemand } from "./operating-demand";

export const QUALIFIED_CAPACITY_VERSION = "pulse-qualified-capacity-v1";

type Window = { start: string; end: string };
export type CapacityAssignment = Window & { workerId: string; queueId: string };
export type CapacityUnavailable = Window & {
  workerId: string;
  kind: "leave" | "protected-qa" | "break" | "other";
};
export type CapacityQualification = {
  workerId: string;
  skill: string;
  start: string;
  end?: string;
  proficiency?: number;
};
export type CapacityRate = {
  queueId: string;
  workUnit: string;
  unitsPerHour: number;
  source: "measured" | "planned" | "standard";
  workerId?: string;
  subtype?: string;
  start?: string;
  end?: string;
};
export type CapacityInput = {
  from: string;
  through: string;
  demand: readonly OperatingDemand[];
  shifts: readonly CapacityAssignment[];
  qualifications: readonly CapacityQualification[];
  unavailable: readonly CapacityUnavailable[];
  rates: readonly CapacityRate[];
};

type CapacityIssue =
  | { kind: "assignment-conflict"; workerId: string; queueIds: string[] }
  | {
      kind: "unknown-rate" | "conflicting-rate";
      workerId: string;
      queueId: string;
      demandId: string;
    }
  | {
      kind: "unresolved-deadline";
      queueId: string;
      demandId: string;
      reason: string;
    };
type Allocation = Window & {
  workerId: string;
  queueId: string;
  demandId: string;
  units: number;
  rate: CapacityRate;
  onTime: boolean | null;
};
type DeadlineBucket = {
  queueId: string;
  workUnit: string;
  dueAt: string;
  dueUnits: number;
  projectedOnTimeUnits: number;
  unitsAtRisk: number | null;
};
type WorkerTime = {
  workerId: string;
  scheduledMinutes: number;
  unavailableMinutes: number;
  conflictingMinutes: number;
  availableMinutes: number;
  processingMinutes: number;
};

type Span = { startMs: number; endMs: number };
type EffectiveRate = Span & { value: CapacityRate };
type Work = {
  demand: OperatingDemand;
  arrival: number;
  cutoff: number | null;
  remaining: number;
  onTimeUnits: number;
};
const hourMs = 3_600_000;
const minuteMs = 60_000;
const sourceOrder = { measured: 0, planned: 1, standard: 2 };

function instant(value: string): number {
  const date = Date.parse(value);
  if (!Number.isFinite(date) || !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value))
    throw new RangeError("Capacity timestamps require an explicit UTC offset.");
  return date;
}

function span(start?: string, end?: string): Span {
  const startMs = start === undefined ? -Infinity : instant(start);
  const endMs = end === undefined ? Infinity : instant(end);
  if (startMs >= endMs)
    throw new RangeError("Capacity intervals require a positive duration.");
  return { startMs, endMs };
}

const activeAt = (window: Span, time: number) =>
  window.startMs <= time && time < window.endMs;

const idOrder = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function groupBy<T>(rows: readonly T[], key: (row: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const id = key(row);
    const group = groups.get(id);
    if (group) group.push(row);
    else groups.set(id, [row]);
  }
  return groups;
}

function workOrder(a: Work, b: Work, time: number) {
  // Give work that can still meet its deadline precedence, then finish overdue
  // work, then undated and unresolved work. Larger priority values win ties.
  const dueClass = (cutoff: number | null) =>
    cutoff === null ? 2 : cutoff <= time ? 1 : 0;
  return (
    dueClass(a.cutoff) - dueClass(b.cutoff) ||
    (a.cutoff ?? Infinity) - (b.cutoff ?? Infinity) ||
    b.demand.priority - a.demand.priority ||
    a.arrival - b.arrival ||
    idOrder(a.demand.id, b.demand.id)
  );
}

function selectRate(
  queueRates: EffectiveRate[],
  workerId: string,
  demand: OperatingDemand,
  time: number,
) {
  const rateOrder = (a: EffectiveRate, b: EffectiveRate) =>
    Number(Boolean(b.value.workerId)) - Number(Boolean(a.value.workerId)) ||
    Number(Boolean(b.value.subtype)) - Number(Boolean(a.value.subtype)) ||
    sourceOrder[a.value.source] - sourceOrder[b.value.source] ||
    (a.startMs > b.startMs ? -1 : a.startMs < b.startMs ? 1 : 0);
  const candidates = queueRates
    .filter(
      ({ value: rate, ...interval }) =>
        rate.workUnit === demand.workUnit &&
        (rate.workerId === undefined || rate.workerId === workerId) &&
        (rate.subtype === undefined || rate.subtype === demand.subtype) &&
        activeAt(interval, time),
    )
    .sort(
      (a, b) =>
        rateOrder(a, b) || (a.endMs < b.endMs ? -1 : a.endMs > b.endMs ? 1 : 0),
    );
  const preferred = candidates[0];
  if (!preferred) return { issue: "unknown-rate" } as const;
  if (
    candidates.some(
      (candidate) =>
        !rateOrder(preferred, candidate) &&
        candidate.value.unitsPerHour !== preferred.value.unitsPerHour,
    )
  )
    return { issue: "conflicting-rate" } as const;
  return { rate: preferred.value } as const;
}

function deadlineBuckets(work: Work[], through: number): DeadlineBucket[] {
  const groups = new Map<string, DeadlineBucket>();
  for (const { demand, cutoff, onTimeUnits } of work) {
    if (cutoff === null) continue;
    const dueAt = new Date(cutoff).toISOString();
    const key = JSON.stringify([demand.queueId, demand.workUnit, dueAt]);
    const row = groups.get(key) ?? {
      queueId: demand.queueId,
      workUnit: demand.workUnit,
      dueAt,
      dueUnits: 0,
      projectedOnTimeUnits: 0,
      unitsAtRisk: null,
    };
    row.dueUnits += demand.remainingUnits;
    row.projectedOnTimeUnits += onTimeUnits;
    if (cutoff <= through)
      row.unitsAtRisk = Math.max(0, row.dueUnits - row.projectedOnTimeUnits);
    groups.set(key, row);
  }
  return [...groups.values()].sort(
    (a, b) =>
      idOrder(a.dueAt, b.dueAt) ||
      idOrder(a.queueId, b.queueId) ||
      idOrder(a.workUnit, b.workUnit),
  );
}

/**
 * A deterministic, preemptible fluid-work projection against explicit assignments.
 * One worker has one queue at a time. Allocations use chronological event segments
 * and stable worker IDs, and may use fractions of the documented work unit.
 * Rate priority is worker-specific, subtype-specific, measured, planned, standard,
 * then most recent effective start. Tied contradictory rates are unresolved.
 * Apply the same inputs to each baseline and counterfactual; only projected
 * on-time units can count toward a cutoff. Buckets contain exact due cohorts.
 */
export function calculateQualifiedCapacity(input: CapacityInput) {
  const horizon = span(input.from, input.through);
  const issues = new Map<string, CapacityIssue>();
  const addIssue = (issue: CapacityIssue) =>
    issues.set(JSON.stringify(issue), issue);
  const boundaries = new Set([horizon.startMs, horizon.endMs]);
  const addBoundary = (time: number) => {
    if (horizon.startMs < time && time < horizon.endMs) boundaries.add(time);
  };
  const normalize = <T extends { start?: string; end?: string }>(row: T) => {
    const interval = span(row.start, row.end);
    addBoundary(interval.startMs);
    addBoundary(interval.endMs);
    return { ...row, ...interval };
  };
  const shifts = groupBy(input.shifts.map(normalize), (row) => row.workerId);
  const unavailable = groupBy(
    input.unavailable.map(normalize),
    (row) => row.workerId,
  );
  const qualifications = groupBy(
    input.qualifications.map(normalize),
    (row) => row.workerId,
  );
  const rates = groupBy(
    input.rates.map((row) => {
      if (!Number.isFinite(row.unitsPerHour) || row.unitsPerHour <= 0)
        throw new RangeError("Productivity must be a finite positive rate.");
      return { ...normalize({ start: row.start, end: row.end }), value: row };
    }),
    (row) => row.value.queueId,
  );

  const seenDemand = new Set<string>();
  const work: Work[] = [...input.demand]
    .sort((a, b) => idOrder(a.id, b.id))
    .flatMap((demand) => {
      if (seenDemand.has(demand.id))
        throw new RangeError("Demand IDs must be unique.");
      seenDemand.add(demand.id);
      if (
        !Number.isFinite(demand.remainingUnits) ||
        demand.remainingUnits < 0 ||
        !Number.isFinite(demand.priority) ||
        (demand.minimumProficiency !== undefined &&
          (!Number.isFinite(demand.minimumProficiency) ||
            !demand.requiredSkill))
      ) {
        throw new RangeError(
          "Invalid demand quantity, priority or proficiency.",
        );
      }
      if (demand.remainingUnits === 0) return [];
      const arrival = instant(demand.arrivedAt);
      addBoundary(arrival);
      const cutoff =
        demand.deadline.kind === "known"
          ? instant(demand.deadline.dueAt)
          : null;
      if (cutoff !== null) addBoundary(cutoff);
      if (demand.deadline.kind === "unresolved")
        addIssue({
          kind: "unresolved-deadline",
          demandId: demand.id,
          queueId: demand.queueId,
          reason: demand.deadline.reason,
        });
      return [
        {
          demand,
          arrival,
          cutoff,
          remaining: demand.remainingUnits,
          onTimeUnits: 0,
        },
      ];
    });

  const workByQueue = groupBy(work, ({ demand }) => demand.queueId);
  const orderedBoundaries = [...boundaries].sort((a, b) => a - b);
  const workers = [...shifts.keys()].sort(idOrder);
  const workerTime: WorkerTime[] = workers.map((workerId) => ({
    workerId,
    scheduledMinutes: 0,
    unavailableMinutes: 0,
    conflictingMinutes: 0,
    availableMinutes: 0,
    processingMinutes: 0,
  }));
  const allocations: Allocation[] = [];
  for (let i = 1; i < orderedBoundaries.length; i++) {
    const start = orderedBoundaries[i - 1]!;
    const end = orderedBoundaries[i]!;
    const pending = new Map<string, Work[]>();
    for (const summary of workerTime) {
      const { workerId } = summary;
      const assigned = (shifts.get(workerId) ?? []).filter((row) =>
        activeAt(row, start),
      );
      const queueIds = [...new Set(assigned.map((row) => row.queueId))].sort(
        idOrder,
      );
      if (!queueIds.length) continue;
      const minutes = (end - start) / minuteMs;
      summary.scheduledMinutes += minutes;
      const conflict = queueIds.length > 1;
      if (conflict)
        addIssue({ kind: "assignment-conflict", workerId, queueIds });
      if (unavailable.get(workerId)?.some((row) => activeAt(row, start))) {
        summary.unavailableMinutes += minutes;
        continue;
      }
      if (conflict) {
        summary.conflictingMinutes += minutes;
        continue;
      }

      const queueId = queueIds[0]!;
      summary.availableMinutes += minutes;
      const eligible =
        qualifications.get(workerId)?.filter((row) => activeAt(row, start)) ??
        [];
      const queueRates = rates.get(queueId) ?? [];
      let candidates = pending.get(queueId);
      if (!candidates) {
        candidates = (workByQueue.get(queueId) ?? [])
          .filter(({ arrival, remaining }) => arrival <= start && remaining > 0)
          .sort((a, b) => workOrder(a, b, start));
        pending.set(queueId, candidates);
      }
      let cursor = start;
      for (const item of candidates) {
        if (cursor >= end) break;
        if (item.remaining <= 0) continue;
        const { demand, cutoff } = item;
        if (
          demand.requiredSkill &&
          !eligible.some(
            (qualification) =>
              qualification.skill === demand.requiredSkill &&
              (demand.minimumProficiency === undefined ||
                (qualification.proficiency ?? -Infinity) >=
                  demand.minimumProficiency),
          )
        )
          continue;

        const selection = selectRate(queueRates, workerId, demand, start);
        if (selection.issue) {
          addIssue({
            kind: selection.issue,
            workerId,
            queueId,
            demandId: demand.id,
          });
          continue;
        }
        const { rate } = selection;
        const units = Math.min(
          item.remaining,
          ((end - cursor) * rate.unitsPerHour) / hourMs,
        );
        const finish = Math.min(
          end,
          cursor + (units * hourMs) / rate.unitsPerHour,
        );
        if (finish <= cursor) continue;
        const onTime = cutoff === null ? null : end <= cutoff;
        allocations.push({
          workerId,
          queueId,
          demandId: demand.id,
          start: new Date(cursor).toISOString(),
          end: new Date(finish).toISOString(),
          units,
          rate,
          onTime,
        });
        item.remaining = Math.max(0, item.remaining - units);
        if (onTime) item.onTimeUnits += units;
        summary.processingMinutes += (finish - cursor) / minuteMs;
        cursor = finish;
      }
    }
  }

  return {
    version: QUALIFIED_CAPACITY_VERSION,
    from: new Date(horizon.startMs).toISOString(),
    through: new Date(horizon.endMs).toISOString(),
    allocations: allocations.sort(
      (a, b) => idOrder(a.start, b.start) || idOrder(a.workerId, b.workerId),
    ),
    deadlineBuckets: deadlineBuckets(work, horizon.endMs),
    workerTime,
    demand: work.map(({ demand, remaining, onTimeUnits }) => ({
      ...demand,
      projectedUnits: demand.remainingUnits - remaining,
      projectedOnTimeUnits:
        demand.deadline.kind === "known" ? onTimeUnits : null,
      projectedRemainingUnits: remaining,
    })),
    issues: [...issues.values()],
  };
}
