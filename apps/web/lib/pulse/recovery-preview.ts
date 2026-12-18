type Interval = { from: number; to: number };
type WorkerInterval = Interval & { workerId: string };
type QueueInterval = WorkerInterval & { queueId: string };
export type DeadlineCohort = {
  dueAt: string;
  dueMinute: number;
  remainingUnits: number;
  label?: string;
  arrivals?: readonly { minute: number; units: number }[];
};
type Queue = {
  id: string;
  demand: number | null;
  rate: number;
  deadlineMinute?: number | null;
  cohorts?: readonly DeadlineCohort[];
};

export function recoveryMinuteWindow(
  from: number,
  to: number,
  anchor: number,
  mode: "available" | "blocked",
  horizonMinutes = 480,
): Interval | null {
  const roundStart = mode === "available" ? Math.ceil : Math.floor;
  const roundEnd = mode === "available" ? Math.floor : Math.ceil;
  const start = Math.max(0, roundStart((from - anchor) / 60_000));
  const end = Math.min(horizonMinutes, roundEnd((to - anchor) / 60_000));
  return start < end ? { from: start, to: end } : null;
}

export function recoveryDemand(fixtureDemand: number | undefined) {
  return fixtureDemand ?? null;
}

export function representedByPublishedShift(
  observed: QueueInterval,
  published: QueueInterval[],
) {
  return published.some(
    (shift) =>
      shift.workerId === observed.workerId &&
      shift.queueId === observed.queueId &&
      shift.from === observed.from &&
      shift.to === observed.to,
  );
}

export function qualifiedForRecovery(input: {
  operatingDate: string;
  requiredSkill: string | null | undefined;
  minimumProficiency?: number;
  certifications: {
    skill: string;
    validUntil: string;
    effectiveAt?: string;
    proficiency?: number;
  }[];
  fixtureRecipient: boolean;
  fixtureExpires?: string;
  windowStart?: string;
  windowEnd?: string;
}) {
  if (input.fixtureRecipient && input.fixtureExpires)
    return input.fixtureExpires >= input.operatingDate;
  if (!input.requiredSkill) return true;
  return Boolean(
    input.requiredSkill &&
    input.certifications.some(
      (cert) =>
        cert.skill === input.requiredSkill &&
        (input.minimumProficiency === undefined ||
          (cert.proficiency ?? -Infinity) >= input.minimumProficiency) &&
        (input.windowStart && input.windowEnd
          ? !!cert.effectiveAt &&
            Date.parse(cert.effectiveAt) <= Date.parse(input.windowStart) &&
            Date.parse(cert.validUntil) >= Date.parse(input.windowEnd)
          : cert.validUntil.slice(0, 10) >= input.operatingDate),
    ),
  );
}

export type RecoveryBoard = {
  donor: Queue;
  recipient: Queue;
  windowMinutes?: number;
  anchorStart?: string;
  people: {
    id: string;
    qualified: boolean;
    qualificationWindows?: Interval[];
    donorQualificationWindows?: Interval[];
    donorRatePerHour?: number;
    recipientRatePerHour?: number;
  }[];
  shifts: (WorkerInterval & { queueId: string; entryId?: string })[];
  conflicts?: QueueInterval[];
  leave: WorkerInterval[];
  activeWork: WorkerInterval[];
  blocked?: WorkerInterval[];
  observed: (WorkerInterval & { productiveQueueId: string | null })[];
};

export type RecoveryInterval = Interval & { minimumCoverage: number };
type Eligibility =
  | "unqualified"
  | "onLeave"
  | "noSourceBlock"
  | "trackedWork"
  | "protectedTime"
  | "observedTime"
  | "donorMinimum"
  | "eligible";

const overlaps = (a: Interval, b: Interval) => a.from < b.to && b.from < a.to;
const contains = (span: Interval, minute: number) =>
  span.from <= minute && minute < span.to;

function covers(windows: Interval[] | undefined, target: Interval) {
  if (!windows) return true;
  let cursor = target.from;
  for (const row of [...windows].sort((a, b) => a.from - b.from)) {
    if (row.from > cursor) break;
    cursor = Math.max(cursor, row.to);
    if (cursor >= target.to) return true;
  }
  return false;
}

// Allocate each segment of qualified capacity once, only to work that has
// arrived and can still meet its cutoff. A later shift cannot undo a miss.
function cohortRisk(queue: Queue, capacity: (minute: number) => number) {
  const cohorts = [...(queue.cohorts ?? [])].sort(
    (a, b) => a.dueMinute - b.dueMinute,
  );
  const arrivals = cohorts
    .flatMap((cohort, index) =>
      (cohort.arrivals ?? [{ minute: 0, units: cohort.remainingUnits }]).map(
        (row) => ({ ...row, index }),
      ),
    )
    .sort((a, b) => a.minute - b.minute);
  const events = [
    ...new Set([
      0,
      ...arrivals.map((a) => a.minute),
      ...cohorts.map((c) => c.dueMinute),
    ]),
  ].sort((a, b) => a - b);
  const pending = cohorts.map(() => 0);
  const remaining = cohorts.map((c) => c.remainingUnits);
  let next = 0;
  for (let i = 1; i < events.length; i++) {
    const start = events[i - 1]!;
    const end = events[i]!;
    while (next < arrivals.length && arrivals[next]!.minute <= start) {
      const row = arrivals[next++]!;
      pending[row.index] = pending[row.index]! + row.units;
    }
    let available = capacity(end) - capacity(start);
    for (let j = 0; j < cohorts.length && available > 0; j++) {
      if (cohorts[j]!.dueMinute < end) continue;
      const used = Math.min(pending[j]!, available);
      pending[j] = pending[j]! - used;
      remaining[j] = Math.max(0, remaining[j]! - used);
      available -= used;
    }
  }
  let cumulative = 0;
  return cohorts.map((cohort, index) => {
    cumulative += remaining[index]!;
    return { cohort, shortfall: cumulative };
  });
}

export function previewCoverage(
  board: RecoveryBoard,
  interval: RecoveryInterval,
) {
  const horizon = board.windowMinutes ?? 480;
  const { from, to, minimumCoverage } = interval;
  if (
    ![from, to, minimumCoverage, horizon].every(Number.isInteger) ||
    horizon > 14 * 24 * 60 ||
    board.donor.id === board.recipient.id ||
    from < 0 ||
    to > horizon ||
    from >= to ||
    minimumCoverage < 0 ||
    minimumCoverage > 10
  )
    return null;

  const people = new Map(board.people.map((person) => [person.id, person]));
  const byWorker = <T extends WorkerInterval>(rows: T[]) => {
    const groups = new Map<string, T[]>();
    for (const row of rows) {
      const group = groups.get(row.workerId) ?? [];
      group.push(row);
      groups.set(row.workerId, group);
    }
    return groups;
  };
  const shifts = byWorker(board.shifts);
  const conflicts = byWorker(board.conflicts ?? board.shifts);
  const constraints = byWorker([
    ...board.leave,
    ...board.activeWork,
    ...(board.blocked ?? []),
  ]);
  const observed = byWorker(board.observed);
  const donorCount = new Int32Array(horizon);
  const coverage = (side: "donor" | "recipient") => {
    const queue = board[side];
    const rates = new Float64Array(horizon + 1);
    for (const [id, rows] of shifts) {
      const person = people.get(id);
      if (side === "recipient" && person && !person.qualified) continue;
      const windows =
        side === "donor"
          ? person?.donorQualificationWindows
          : person?.qualificationWindows;
      const rate =
        (side === "donor"
          ? person?.donorRatePerHour
          : person?.recipientRatePerHour) ?? queue.rate;
      const blocked = [
        ...(constraints.get(id) ?? []),
        ...(observed.get(id) ?? []).filter(
          (row) => row.productiveQueueId !== queue.id,
        ),
        ...(conflicts.get(id) ?? []).filter((row) => row.queueId !== queue.id),
      ];
      // Visit the union of this worker's shifts. A published shift and its
      // imported mirror must never count as two people.
      let cursor = 0;
      for (const row of rows
        .filter((row) => row.queueId === queue.id)
        .sort((a, b) => a.from - b.from)) {
        cursor = Math.max(cursor, row.from);
        for (; cursor < Math.min(horizon, row.to); cursor++) {
          if (windows && !windows.some((window) => contains(window, cursor)))
            continue;
          if (blocked.some((block) => contains(block, cursor))) continue;
          if (side === "donor") donorCount[cursor] = donorCount[cursor]! + 1;
          rates[cursor + 1] = rates[cursor + 1]! + rate;
        }
      }
    }
    for (let i = 1; i <= horizon; i++) rates[i] = rates[i]! + rates[i - 1]!;
    return (minute = horizon) =>
      rates[Math.max(0, Math.min(horizon, minute))]! / 60;
  };
  const donorCoverage = coverage("donor");
  const recipientCoverage = coverage("recipient");
  const eligibility = (
    person: RecoveryBoard["people"][number],
  ): Eligibility => {
    const matches = (row: WorkerInterval) =>
      row.workerId === person.id && overlaps(row, interval);
    if (!person.qualified || !covers(person.qualificationWindows, interval))
      return "unqualified";
    if (board.leave.some(matches)) return "onLeave";
    if (
      !board.shifts.some(
        (row) =>
          row.workerId === person.id &&
          row.queueId === board.donor.id &&
          !!row.entryId &&
          row.from <= from &&
          row.to >= to,
      )
    )
      return "noSourceBlock";
    if (board.activeWork.some(matches)) return "trackedWork";
    if ((board.blocked ?? []).some(matches)) return "protectedTime";
    if (
      (board.conflicts ?? board.shifts).some(
        (row) => row.queueId !== board.donor.id && matches(row),
      )
    )
      return "trackedWork";
    if (board.observed.some(matches)) return "observedTime";
    for (let minute = from; minute < to; minute++) {
      const onDonor =
        !person.donorQualificationWindows ||
        person.donorQualificationWindows.some((window) =>
          contains(window, minute),
        );
      if (donorCount[minute]! - Number(onDonor) < minimumCoverage)
        return "donorMinimum";
    }
    return "eligible";
  };
  const candidates = board.people.map((person) => ({
    workerId: person.id,
    eligibility: eligibility(person),
  }));
  const selected = candidates.find(
    (person) => person.eligibility === "eligible",
  );
  const selectedPerson = selected
    ? board.people.find((person) => person.id === selected.workerId)
    : undefined;
  const movedBefore = (limit?: number | null) => {
    if (!selected) return 0;
    if (limit == null) return to - from;
    return Math.max(0, Math.min(to, limit) - from);
  };

  const donorRate = selectedPerson?.donorRatePerHour ?? board.donor.rate;
  const recipientRate =
    selectedPerson?.recipientRatePerHour ?? board.recipient.rate;

  const donorCost = (limit: number) => {
    if (!selectedPerson) return 0;
    let minutes = 0;
    for (let minute = from; minute < Math.min(limit, to); minute++) {
      if (
        !selectedPerson.donorQualificationWindows ||
        selectedPerson.donorQualificationWindows.some((window) =>
          contains(window, minute),
        )
      )
        minutes++;
    }
    return (minutes / 60) * donorRate;
  };
  const project = (
    queue: Queue,
    capacity: (minute: number) => number,
    delta: (minute: number) => number,
  ) => {
    const limit = queue.deadlineMinute ?? horizon;
    const before = cohortRisk(queue, capacity);
    const after = cohortRisk(
      queue,
      (minute) => capacity(minute) + delta(minute),
    );
    let cumulativeDemandUnits = 0;
    const cohorts = before.map(({ cohort, shortfall }, index) => {
      cumulativeDemandUnits += cohort.remainingUnits;
      return {
        dueAt: cohort.dueAt,
        dueMinute: cohort.dueMinute,
        demandUnits: cohort.remainingUnits,
        cumulativeDemandUnits,
        beforeShortfall: shortfall,
        afterShortfall: after[index]!.shortfall,
      };
    });
    return {
      uncovered:
        queue.demand === null
          ? { before: null, after: null }
          : {
              before:
                cohorts[0]?.beforeShortfall ??
                Math.max(0, queue.demand - capacity(limit)),
              after:
                cohorts[0]?.afterShortfall ??
                Math.max(0, queue.demand - (capacity(limit) + delta(limit))),
            },
      cohorts,
    };
  };
  const { uncovered: donorUncovered, cohorts: donorCohorts } = project(
    board.donor,
    donorCoverage,
    (minute) => -donorCost(minute),
  );
  const { uncovered: recipientUncovered, cohorts: recipientCohorts } = project(
    board.recipient,
    recipientCoverage,
    (minute) => (movedBefore(minute) / 60) * recipientRate,
  );
  const recipientDeltaMinutes = movedBefore(board.recipient.deadlineMinute);
  const donorLimit = board.donor.deadlineMinute ?? horizon;
  const donorSpareBefore =
    board.donor.demand === null
      ? null
      : Math.max(0, donorCoverage(donorLimit) - board.donor.demand);
  const donorConsumedUnits = donorCost(donorLimit);
  const laterCohortShortfall =
    recipientCohorts.length > 1
      ? recipientCohorts
          .slice(1)
          .reduce((max, row) => Math.max(max, row.afterShortfall), 0)
      : 0;
  const residualRecipientQueueRisk =
    recipientCohorts.length > 0
      ? recipientCohorts.reduce(
          (max, row) => Math.max(max, row.afterShortfall),
          0,
        )
      : recipientUncovered.after;
  const recipientRiskBefore =
    recipientCohorts.length > 0
      ? recipientCohorts.reduce(
          (max, row) => Math.max(max, row.beforeShortfall),
          0,
        )
      : recipientUncovered.before;
  // Compare like-for-like across the full horizon. The first deadline can
  // already be covered while a later cohort benefits from the move.
  const recipientRecoveredUnits =
    recipientRiskBefore !== null && residualRecipientQueueRisk !== null
      ? Math.max(0, recipientRiskBefore - residualRecipientQueueRisk)
      : 0;
  const donorNewSlaExposure =
    donorUncovered.before !== null && donorUncovered.after !== null
      ? Math.max(
          0,
          donorUncovered.after - donorUncovered.before,
          ...donorCohorts.map(
            (row) => row.afterShortfall - row.beforeShortfall,
          ),
        )
      : null;

  return {
    candidates,
    selected: selected?.workerId ?? null,
    uncovered: {
      donor: donorUncovered,
      recipient: recipientUncovered,
    },
    recipientCohorts,
    impact: {
      movedMinutes: selected ? to - from : 0,
      movedQualifiedRecipientMinutes: recipientDeltaMinutes,
      recipientRiskBefore,
      recipientRecoveredUnits,
      recipientRecoveredUnitsKnown: recipientUncovered.before !== null,
      residualRecipientQueueRisk,
      laterCohortShortfall,
      donorConsumedUnits,
      donorHeadroomBefore: donorSpareBefore,
      donorHeadroomAfter:
        donorSpareBefore === null
          ? null
          : Math.max(0, donorSpareBefore - donorConsumedUnits),
      donorNewSlaExposure,
      donorRate,
      recipientRate,
      projectionOnly: true as const,
    },
  };
}
