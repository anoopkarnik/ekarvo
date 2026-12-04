import db from "@workspace/database/client";
import { prototypeQueueId, prototypeWorkerId } from "@workspace/database/pulse-prototype";
import { periodBounds } from "./metrics";
import { referenceStaffing } from "./planning-reference";
import { planningRun, type PlanningAccess } from "./planning-scope";
import { demoFrontlineEntries } from "./frontline/demo";

type Interval = { from: number; to: number };
type Shift = Interval & {
  workerId: string;
  workTypeId: string;
  date: string;
  proficiency: number | null;
};

function withoutLeave(shift: Shift, exclusions: Interval[]) {
  let segments: Shift[] = [shift];
  for (const excluded of exclusions) {
    segments = segments.flatMap((segment) => {
      if (segment.to <= excluded.from || segment.from >= excluded.to) return [segment];
      return [
        { ...segment, to: Math.min(segment.to, excluded.from) },
        { ...segment, from: Math.max(segment.from, excluded.to) },
      ].filter(({ from, to }) => to > from);
    });
  }
  return segments;
}

export async function forecastStaffing(
  access: PlanningAccess,
  queues: { id: string; name: string }[],
  start: string,
  through: string,
) {
  const queueNames = new Map(queues.map(({ id, name }) => [id, name]));
  const records = await db.pulseFrontlineEntry.findMany({
    where: {
      ...access.where,
      demoRun: planningRun(access),
      operatingDate: { gte: start, lte: through },
      OR: [
        { kind: "SHIFT", status: "PUBLISHED", workTypeId: { in: [...queueNames.keys()] } },
        { kind: "LEAVE", status: "APPROVED" },
      ],
    },
    select: { id: true, workerId: true, workTypeId: true, operatingDate: true, startsAt: true, endsAt: true, kind: true },
  });
  // The demo scene's connected-board shifts and absences live as fixture entries
  // until a change materializes them; include those not yet stored.
  const scene = demoFrontlineEntries({ ...access.bpo, organizationId: access.organizationId, accountId: access.account.id })
    .filter((row) =>
      row.operatingDate >= start && row.operatingDate <= through &&
      ((row.kind === "SHIFT" && row.status === "PUBLISHED" && row.workTypeId && queueNames.has(row.workTypeId)) ||
        (row.kind === "LEAVE" && row.status === "APPROVED")));
  const stored = scene.length
    ? new Set((await db.pulseFrontlineEntry.findMany({
        where: { id: { in: scene.map(({ id }) => id) } },
        select: { id: true },
      })).map(({ id }) => id))
    : new Set<string>();
  records.push(...scene.filter(({ id }) => !stored.has(id)).map((row) => ({
    id: row.id,
    workerId: row.workerId,
    workTypeId: row.workTypeId,
    operatingDate: row.operatingDate,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    kind: row.kind,
  })));
  const live: Shift[] = [];
  const leave = new Map<string, Interval[]>();
  for (const { workerId, workTypeId, operatingDate: date, startsAt, endsAt, kind } of records) {
    if (!workerId || !startsAt || !endsAt || +startsAt >= +endsAt) continue;
    const interval = { from: +startsAt, to: +endsAt };
    if (kind === "SHIFT" && workTypeId && queueNames.has(workTypeId))
      live.push({ ...interval, workerId, workTypeId, date, proficiency: null });
    if (kind === "LEAVE") {
      const intervals = leave.get(workerId) ?? [];
      intervals.push(interval);
      leave.set(workerId, intervals);
    }
  }
  const liveDays = new Set(live.map((row) => `${row.workerId}:${row.date}`));
  const fixtures: Shift[] = referenceStaffing(access).flatMap((row) => {
    if (row.date < start || row.date > through) return [];
    const workTypeId = prototypeQueueId(access.organizationId, row.account, row.queue);
    if (!queueNames.has(workTypeId)) return [];
    const workerId = prototypeWorkerId(access.organizationId, row.account, row.person);
    if (liveDays.has(`${workerId}:${row.date}`)) return [];
    const midnight = periodBounds(row.date, row.date, access.bpo.timezone).start;
    return [{
      date: row.date,
      workerId,
      workTypeId,
      from: +midnight + (540 + row.from) * 60_000,
      to: +midnight + (540 + row.to) * 60_000,
      proficiency: row.qualified ? row.proficiency : null,
    }];
  });
  const modeled = [...live, ...fixtures];
  if (!modeled.length) return { hours: 0, intervals: [] };
  const workers = await db.pulseWorker.findMany({
    where: { ...access.where, id: { in: [...new Set(modeled.map((row) => row.workerId))] } },
    select: { id: true, name: true },
  });
  const names = new Map(workers.map(({ id, name }) => [id, name]));
  const exclusions = new Map(leave);
  let hours = 0;
  const intervals = [];
  for (const shift of modeled) {
    const workerName = names.get(shift.workerId);
    if (!workerName) continue;
    const used = exclusions.get(shift.workerId) ?? [];
    for (const entry of withoutLeave(shift, used)) {
      used.push(entry);
      hours += (entry.to - entry.from) / 3_600_000;
      if (entry.date === start)
        intervals.push({
          accountName: access.account.name,
          queueName: queueNames.get(entry.workTypeId)!,
          workerName,
          from: new Date(entry.from).toISOString(),
          through: new Date(entry.to).toISOString(),
          proficiency: entry.proficiency,
        });
    }
    exclusions.set(shift.workerId, used);
  }
  return { hours, intervals };
}
