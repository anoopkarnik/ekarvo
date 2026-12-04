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

export function coveredLeaveHours(
  shifts: readonly QueueShift[],
  leave: readonly DatedInterval[],
) {
  const byWorkerDay = new Map<string, DatedInterval[]>();
  for (const request of leave) {
    const key = `${request.workerId}:${request.operatingDate}`;
    byWorkerDay.set(key, [...(byWorkerDay.get(key) ?? []), request]);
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
    const key = weeklyQueueKey(shift.workTypeId, shift.operatingDate);
    for (const request of byWorkerDay.get(
      `${shift.workerId}:${shift.operatingDate}`,
    ) ?? []) {
      if (!request.startsAt || !request.endsAt) continue;
      const minutes =
        Math.min(+shift.endsAt, +request.endsAt) -
        Math.max(+shift.startsAt, +request.startsAt);
      if (minutes > 0)
        totals.set(key, (totals.get(key) ?? 0) + minutes / 3_600_000);
    }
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
