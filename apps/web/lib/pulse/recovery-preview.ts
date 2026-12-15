type Interval = { from: number; to: number };
type WorkerInterval = Interval & { workerId: string };
type QueueInterval = WorkerInterval & { queueId: string };
export type DeadlineCohort = {
  dueAt: string;
  dueMinute: number;
  remainingUnits: number;
  label?: string;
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

export function previewCoverage(
  board: RecoveryBoard,
  interval: RecoveryInterval,
) {
  const horizon = board.windowMinutes ?? 480;
  const { from, to, minimumCoverage } = interval;
  if (
    ![from, to, minimumCoverage].every(Number.isInteger) ||
    from < 0 ||
    to > horizon ||
    from >= to ||
    minimumCoverage < 0 ||
    minimumCoverage > 10
  )
    return null;

  const shiftMinutes = Array.from({ length: horizon }, (_, minute) => minute);
  const minutesInMove = shiftMinutes.slice(from, to);
  const coverage = (queueId: string) =>
    shiftMinutes.map((minute) => {
      const occupants = new Set<string>();
      for (const shift of board.shifts) {
        if (shift.queueId !== queueId || !contains(shift, minute)) continue;
        const absence = board.leave.some(
          (row) => row.workerId === shift.workerId && contains(row, minute),
        );
        const occupied =
          board.observed.some(
            (row) =>
              row.workerId === shift.workerId &&
              row.productiveQueueId !== queueId &&
              contains(row, minute),
          ) ||
          (board.blocked ?? []).some(
            (row) => row.workerId === shift.workerId && contains(row, minute),
          ) ||
          (board.conflicts ?? board.shifts).some(
            (row) =>
              row.workerId === shift.workerId &&
              row.queueId !== queueId &&
              contains(row, minute),
          );
        if (!absence && !occupied) occupants.add(shift.workerId);
      }
      return occupants;
    });
  const donorCoverage = coverage(board.donor.id);
  const recipientCoverage = coverage(board.recipient.id);
  const eligibility = (
    person: RecoveryBoard["people"][number],
  ): Eligibility => {
    const matches = (row: WorkerInterval) =>
      row.workerId === person.id && overlaps(row, interval);
    if (!person.qualified) return "unqualified";
    if (
      person.qualificationWindows &&
      !person.qualificationWindows.some(
        (window) => window.from <= from && window.to >= to,
      )
    )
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
    if (
      minutesInMove.some((minute) => {
        const occupants = donorCoverage[minute]!;
        return (
          occupants.size - Number(occupants.has(person.id)) < minimumCoverage
        );
      })
    )
      return "donorMinimum";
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
  const countMinutes = (shifts: Set<string>[], limit?: number | null) => {
    const bound =
      limit == null ? shifts.length : Math.max(0, Math.min(shifts.length, limit));
    let sum = 0;
    for (let m = 0; m < bound; m++) sum += shifts[m]!.size;
    return sum;
  };
  const movedBefore = (limit?: number | null) => {
    if (!selected) return 0;
    if (limit == null) return to - from;
    return Math.max(0, Math.min(to, limit) - from);
  };

  const donorRate = selectedPerson?.donorRatePerHour ?? board.donor.rate;
  const recipientRate =
    selectedPerson?.recipientRatePerHour ?? board.recipient.rate;

  const uncovered = (
    queue: Queue,
    shifts: Set<string>[],
    deltaMinutes: number,
    moveRate: number,
  ) => {
    if (queue.demand === null) return { before: null, after: null };
    const minutesBefore = countMinutes(shifts, queue.deadlineMinute);
    const capacityBefore = (minutesBefore / 60) * queue.rate;
    const capacityDelta = (deltaMinutes / 60) * moveRate;
    return {
      before: Math.max(0, queue.demand - capacityBefore),
      after: Math.max(0, queue.demand - (capacityBefore + capacityDelta)),
    };
  };

  const donorDeltaMinutes = -movedBefore(board.donor.deadlineMinute);
  const recipientDeltaMinutes = movedBefore(board.recipient.deadlineMinute);
  const donorUncovered = uncovered(
    board.donor,
    donorCoverage,
    donorDeltaMinutes,
    donorRate,
  );
  const recipientUncovered = uncovered(
    board.recipient,
    recipientCoverage,
    recipientDeltaMinutes,
    recipientRate,
  );
  const donorMinutesBefore = countMinutes(
    donorCoverage,
    board.donor.deadlineMinute,
  );
  const donorSpareBefore =
    board.donor.demand === null
      ? null
      : Math.max(
          0,
          (donorMinutesBefore / 60) * board.donor.rate - board.donor.demand,
        );
  const donorConsumedUnits = (Math.abs(donorDeltaMinutes) / 60) * donorRate;
  const recipientRecoveredUnits =
    recipientUncovered.before !== null && recipientUncovered.after !== null
      ? Math.max(0, recipientUncovered.before - recipientUncovered.after)
      : (recipientDeltaMinutes / 60) * recipientRate;

  const recipientCohorts = (() => {
    const cohorts = [...(board.recipient.cohorts ?? [])].sort(
      (a, b) => a.dueMinute - b.dueMinute,
    );
    if (!cohorts.length) return [];
    let cumDemand = 0;
    return cohorts.map((cohort) => {
      cumDemand += cohort.remainingUnits;
      const minutesBefore = countMinutes(recipientCoverage, cohort.dueMinute);
      const addedMinutes = selected ? movedBefore(cohort.dueMinute) : 0;
      const capBefore = (minutesBefore / 60) * board.recipient.rate;
      const addedCap = (addedMinutes / 60) * recipientRate;
      const beforeShortfall = Math.max(0, cumDemand - capBefore);
      const afterShortfall = Math.max(0, cumDemand - (capBefore + addedCap));
      return {
        dueAt: cohort.dueAt,
        dueMinute: cohort.dueMinute,
        demandUnits: cohort.remainingUnits,
        cumulativeDemandUnits: cumDemand,
        beforeShortfall,
        afterShortfall,
      };
    });
  })();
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
  const donorNewSlaExposure =
    donorUncovered.before !== null && donorUncovered.after !== null
      ? Math.max(0, donorUncovered.after - donorUncovered.before)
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
