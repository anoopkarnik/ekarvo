import db from "@workspace/database/client";
import { addPlanningDays, planningMonday } from "./planning-model";
import { planningRun, type PlanningAccess } from "./planning-scope";

type DatedInterval = {
  workerId: string | null;
  operatingDate: string;
  startsAt: Date | null;
  endsAt: Date | null;
};
type QueueShift = DatedInterval & { workTypeId: string | null };
type Span = { start: number; end: number };

function mergeIntervals(intervals: Span[]): Span[] {
  if (!intervals.length) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Span[] = [{ ...sorted[0]! }];
  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i]!;
    const last = merged[merged.length - 1]!;
    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}

export function coveredLeaveHours(
  shifts: readonly QueueShift[],
  leave: readonly DatedInterval[],
) {
  const rawByWorkerDay = new Map<string, Span[]>();
  for (const request of leave) {
    if (!request.workerId || !request.startsAt || !request.endsAt) continue;
    const start = +request.startsAt;
    const end = +request.endsAt;
    if (end <= start) continue;
    const key = `${request.workerId}:${request.operatingDate}`;
    const intervals = rawByWorkerDay.get(key) ?? [];
    intervals.push({ start, end });
    rawByWorkerDay.set(key, intervals);
  }
  const remainingByWorkerDay = new Map<string, Span[]>();
  for (const [key, intervals] of rawByWorkerDay.entries()) {
    remainingByWorkerDay.set(key, mergeIntervals(intervals));
  }

  const totals = new Map<string, number>();
  for (const shift of shifts) {
    if (
      !shift.workerId ||
      !shift.workTypeId ||
      !shift.startsAt ||
      !shift.endsAt
    )
      continue;
    const shiftStart = +shift.startsAt;
    const shiftEnd = +shift.endsAt;
    if (shiftEnd <= shiftStart) continue;

    const workerDayKey = `${shift.workerId}:${shift.operatingDate}`;
    const remaining = remainingByWorkerDay.get(workerDayKey);
    if (!remaining?.length) continue;

    const queueWeekKey = weeklyQueueKey(shift.workTypeId, shift.operatingDate);
    const nextRemaining: Span[] = [];
    for (const span of remaining) {
      if (span.end <= shiftStart || span.start >= shiftEnd) {
        nextRemaining.push(span);
        continue;
      }
      if (span.start < shiftStart) {
        nextRemaining.push({ start: span.start, end: shiftStart });
      }
      const overlapStart = Math.max(span.start, shiftStart);
      const overlapEnd = Math.min(span.end, shiftEnd);
      if (overlapEnd > overlapStart) {
        totals.set(
          queueWeekKey,
          (totals.get(queueWeekKey) ?? 0) + (overlapEnd - overlapStart) / 3_600_000,
        );
      }
      if (span.end > shiftEnd) {
        nextRemaining.push({ start: shiftEnd, end: span.end });
      }
    }
    remainingByWorkerDay.set(workerDayKey, nextRemaining);
  }
  return totals;
}

const weeklyQueueKey = (queue: string, day: string) =>
  `${queue}:${planningMonday(day)}`;

export async function capacityAttendance(
  access: PlanningAccess,
  queueIds: string[],
  firstWeek: string,
  lastWeek = firstWeek,
) {
  const where = {
    ...access.where,
    demoRun: planningRun(access),
    operatingDate: { gte: firstWeek, lte: addPlanningDays(lastWeek, 6) },
    startsAt: { not: null },
    endsAt: { not: null },
  };
  const select = {
    workerId: true,
    operatingDate: true,
    startsAt: true,
    endsAt: true,
    workTypeId: true,
  } as const;
  const [shifts, leave] = await Promise.all([
    db.pulseFrontlineEntry.findMany({
      where: {
        ...where,
        kind: "SHIFT",
        status: "PUBLISHED",
        workTypeId: { in: queueIds },
      },
      select,
    }),
    db.pulseFrontlineEntry.findMany({
      where: { ...where, kind: "LEAVE", status: "APPROVED" },
      select,
    }),
  ]);
  const approved = coveredLeaveHours(shifts, leave);
  const scheduled = new Map<string, number>();
  for (const shift of shifts) {
    if (!shift.workTypeId || !shift.startsAt || !shift.endsAt) continue;
    const key = weeklyQueueKey(shift.workTypeId, shift.operatingDate);
    scheduled.set(
      key,
      (scheduled.get(key) ?? 0) + (+shift.endsAt - +shift.startsAt) / 3_600_000,
    );
  }
  return (queueId: string, week: string) => {
    const key = weeklyQueueKey(queueId, week);
    return {
      approvedHours: approved.get(key) ?? 0,
      scheduledHours: scheduled.get(key) ?? null,
    };
  };
}
