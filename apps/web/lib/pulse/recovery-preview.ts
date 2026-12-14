type Interval = { from: number; to: number };
type WorkerInterval = Interval & { workerId: string };
type QueueInterval = WorkerInterval & { queueId: string };
type Queue = { id: string; demand: number | null; rate: number };

export function recoveryMinuteWindow(
  from: number,
  to: number,
  anchor: number,
  mode: "available" | "blocked",
): Interval | null {
  const roundStart = mode === "available" ? Math.ceil : Math.floor;
  const roundEnd = mode === "available" ? Math.floor : Math.ceil;
  const start = Math.max(0, roundStart((from - anchor) / 60_000));
  const end = Math.min(480, roundEnd((to - anchor) / 60_000));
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
  certifications: { skill: string; validUntil: string; effectiveAt?: string }[];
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
  people: {
    id: string;
    qualified: boolean;
    qualificationWindows?: Interval[];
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
  const { from, to, minimumCoverage } = interval;
  if (
    ![from, to, minimumCoverage].every(Number.isInteger) ||
    from < 0 ||
    to > 480 ||
    from >= to ||
    minimumCoverage < 0 ||
    minimumCoverage > 3
  )
    return null;

  const shiftMinutes = Array.from({ length: 480 }, (_, minute) => minute);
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
  const moved = selected ? to - from : 0;
  const minutes = (shifts: Set<string>[]) =>
    shifts.reduce((sum, workers) => sum + workers.size, 0);
  const uncovered = (queue: Queue, minutesBefore: number, delta: number) =>
    queue.demand === null
      ? { before: null, after: null }
      : {
          before: Math.max(0, queue.demand - (minutesBefore / 60) * queue.rate),
          after: Math.max(
            0,
            queue.demand - ((minutesBefore + delta) / 60) * queue.rate,
          ),
        };
  return {
    candidates,
    selected: selected?.workerId ?? null,
    uncovered: {
      donor: uncovered(board.donor, minutes(donorCoverage), -moved),
      recipient: uncovered(board.recipient, minutes(recipientCoverage), moved),
    },
  };
}
