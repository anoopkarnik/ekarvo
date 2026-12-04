type Interval = { from: number; to: number };
type WorkerInterval = Interval & { workerId: string };
type Queue = { id: string; demand: number; rate: number };

export type RecoveryBoard = {
  donor: Queue;
  recipient: Queue;
  people: { id: string; qualified: boolean }[];
  shifts: (WorkerInterval & { queueId: string; entryId?: string })[];
  leave: WorkerInterval[];
  activeWork: WorkerInterval[];
  observed: (WorkerInterval & { productiveQueueId: string | null })[];
};

export type RecoveryInterval = Interval & { minimumCoverage: number };
type Eligibility =
  | "unqualified" | "onLeave" | "noSourceBlock" | "trackedWork"
  | "observedTime" | "donorMinimum" | "eligible";

const overlaps = (a: Interval, b: Interval) => a.from < b.to && b.from < a.to;
const contains = (span: Interval, minute: number) =>
  span.from <= minute && minute < span.to;

export function previewCoverage(board: RecoveryBoard, interval: RecoveryInterval) {
  const { from, to, minimumCoverage } = interval;
  if (
    ![from, to, minimumCoverage].every(Number.isInteger) ||
    from < 0 ||
    to > 480 ||
    from >= to ||
    minimumCoverage < 0 ||
    minimumCoverage > 3
  ) return null;

  const shiftMinutes = Array.from({ length: 480 }, (_, minute) => minute);
  const minutesInMove = shiftMinutes.slice(from, to);
  const coverage = (queueId: string) => shiftMinutes.map((minute) => {
    const occupants = new Set<string>();
    for (const shift of board.shifts) {
      if (shift.queueId !== queueId || !contains(shift, minute)) continue;
      const absence = board.leave.some((row) =>
        row.workerId === shift.workerId && contains(row, minute)
      );
      const occupied = board.observed.some((row) =>
        row.workerId === shift.workerId &&
        row.productiveQueueId !== queueId &&
        contains(row, minute)
      );
      if (!absence && !occupied) occupants.add(shift.workerId);
    }
    return occupants;
  });
  const donorCoverage = coverage(board.donor.id);
  const recipientCoverage = coverage(board.recipient.id);
  const eligibility = (person: RecoveryBoard["people"][number]): Eligibility => {
    const matches = (row: WorkerInterval) =>
      row.workerId === person.id && overlaps(row, interval);
    if (!person.qualified) return "unqualified";
    if (board.leave.some(matches)) return "onLeave";
    if (!board.shifts.some((row) =>
      row.workerId === person.id && row.queueId === board.donor.id &&
      row.from <= from && row.to >= to
    )) return "noSourceBlock";
    if (board.activeWork.some(matches)) return "trackedWork";
    if (board.observed.some(matches)) return "observedTime";
    if (minutesInMove.some((minute) => {
      const occupants = donorCoverage[minute]!;
      return occupants.size - Number(occupants.has(person.id)) < minimumCoverage;
    })) return "donorMinimum";
    return "eligible";
  };
  const candidates = board.people.map((person) => ({
    workerId: person.id, eligibility: eligibility(person),
  }));
  const selected = candidates.find((person) => person.eligibility === "eligible");
  const moved = selected ? to - from : 0;
  const minutes = (shifts: Set<string>[]) =>
    shifts.reduce((sum, workers) => sum + workers.size, 0);
  const uncovered = (queue: Queue, minutesBefore: number, delta: number) => ({
    before: Math.max(0, queue.demand - minutesBefore / 60 * queue.rate),
    after: Math.max(0, queue.demand - (minutesBefore + delta) / 60 * queue.rate),
  });
  return {
    candidates,
    selected: selected?.workerId ?? null,
    uncovered: {
      donor: uncovered(board.donor, minutes(donorCoverage), -moved),
      recipient: uncovered(board.recipient, minutes(recipientCoverage), moved),
    },
  };
}
