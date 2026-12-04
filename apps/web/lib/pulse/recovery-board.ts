import {
  prototypeAccountId,
  prototypeQueueId,
  prototypeWorkerId,
  pulsePrototype,
} from "@workspace/database/pulse-prototype";
import { accountAccess } from "./access";
import { getFrontlineBoard } from "./frontline/queries";
import { forbidden } from "./frontline/scope";
import { shiftWindow } from "./frontline/state";
import type { RecoveryBoard } from "./recovery-preview";

export async function readRecoveryBoard(
  actor: string,
  scope: { organizationId: string; accountId: string; operatingDate: string },
) {
  const { organizationId, accountId, operatingDate } = scope;
  const access = await accountAccess(actor, organizationId, accountId);
  if (access.grant.role !== "OPS_MANAGER" && access.grant.role !== "TEAM_LEAD")
    forbidden();
  const board = await getFrontlineBoard(actor, {
    ...scope,
    page: access.grant.role === "TEAM_LEAD" ? "team-day-board" : "whole-day-allocations",
    from: operatingDate,
    through: operatingDate,
  });
  const sceneId = access.bpo.demoScene;
  const scene =
    access.bpo.demoDataVersion === pulsePrototype.meta.datasetVersion &&
    accountId === prototypeAccountId(organizationId, "meridian")
      ? pulsePrototype.scenes[
          sceneId && Object.hasOwn(pulsePrototype.scenes, sceneId)
            ? (sceneId as keyof typeof pulsePrototype.scenes)
            : "reset-baseline"
        ]
      : null;
  const fixture = scene?.board.date === operatingDate ? scene : null;
  const workerKey = (key: string) =>
    prototypeWorkerId(organizationId, "meridian", key);
  const queueKey = (key: string) =>
    prototypeQueueId(organizationId, "meridian", key);
  const { start } = shiftWindow(operatingDate, "09:00", "17:00", board.timezone);
  const interval = (workerId: string | null, from: string | null, to: string | null) => {
    if (!workerId || !from || !to) return [];
    const left = Math.max(0, Math.round((Date.parse(from) - +start) / 60_000));
    const right = Math.min(480, Math.round((Date.parse(to) - +start) / 60_000));
    return left < right ? [{ workerId, from: left, to: right }] : [];
  };
  const entries = board.entries.filter((row) => row.operatingDate === operatingDate);
  const scheduled = entries.filter((row) => row.kind === "SHIFT" && row.status === "PUBLISHED");
  const scheduledWorkers = new Set(scheduled.map((row) => row.workerId));
  const shifts: RecoveryBoard["shifts"] = [
    ...scheduled.flatMap((row) => row.workTypeId ? interval(row.workerId, row.startsAt, row.endsAt)
      .map((span) => ({ ...span, queueId: row.workTypeId!, entryId: row.id })) : []),
    ...board.evidence.flatMap((row) => row.kind === "SHIFT" && row.workTypeId &&
      !scheduledWorkers.has(row.workerId) ? interval(row.workerId, row.start, row.end)
        .map((span) => ({ ...span, queueId: row.workTypeId! })) : []),
  ];
  if (!shifts.length) return null;
  const donorId = fixture ? queueKey(fixture.board.donorQueue) : shifts[0]!.queueId;
  const recipientId = fixture
    ? queueKey(fixture.board.recipientQueue)
    : board.queuePerformance.find((row) => row.id !== donorId && row.backlog > 0)?.id;
  const queue = (id: string | undefined, fixtureKey?: string) => {
    const standard = board.queues.find((row) => row.id === id);
    const totals = board.queuePerformance.find((row) => row.id === id);
    if (!standard || !totals) return null;
    const demand = fixture && fixtureKey
      ? (fixture.board.backlogs as Record<string, number>)[fixtureKey]
      : totals.backlog;
    const rate = fixture?.board.ratePerHour ?? 60 / standard.standardMinutes;
    return demand == null || !Number.isFinite(rate) || rate <= 0
      ? null
      : { id: standard.id, name: standard.name, demand, rate };
  };
  const donor = queue(donorId, fixture?.board.donorQueue);
  const recipient = queue(recipientId, fixture?.board.recipientQueue);
  if (!donor || !recipient) return null;
  const requiredSkill = board.queues.find((row) => row.id === recipient.id)?.requiredSkill;
  const workers = new Map(board.workers.map((worker) => [worker.id, worker]));
  const roster = fixture
    ? fixture.board.people.flatMap((row) => {
        const worker = workers.get(workerKey(row.person));
        return worker ? [{ ...worker, qualified: row.certificateExpires >= operatingDate }] : [];
      })
    : board.workers.filter(({ id }) => shifts.some((row) => row.workerId === id)).map((worker) => ({
        ...worker,
        qualified: !requiredSkill || board.certifications.some((cert) =>
          cert.workerId === worker.id && cert.skill === requiredSkill &&
          cert.validUntil.slice(0, 10) >= operatingDate
        ),
      }));
  // Board absences arrive as schedule-origin approved LEAVE entries.
  const leave = [
    ...entries.flatMap((row) => row.kind === "LEAVE" && row.status === "APPROVED"
      ? interval(row.workerId, row.startsAt, row.endsAt) : []),
  ];
  const activeWork = entries.flatMap((row) => row.kind === "WORK" &&
    (row.status === "ASSIGNED" || row.status === "IN_PROGRESS")
    ? interval(row.workerId, row.startsAt, row.endsAt) : []);
  const observed = [
    ...(fixture?.time ?? []).filter((row) => row.date === operatingDate)
      .map((row) => ({
        workerId: workerKey(row.person),
        from: row.start,
        to: row.end,
        productiveQueueId: row.activity === "production" && row.queue
          ? queueKey(row.queue) : null,
      })),
    ...board.evidence.flatMap((row) => row.kind === "TIME_ENTRY"
      ? interval(row.workerId, row.start, row.end).map((span) => ({
          ...span,
          productiveQueueId: "activity" in row && row.activity === "production"
            ? row.workTypeId : null,
        })) : []),
  ];
  const people = roster.map((worker) => {
    const referenceKey = worker.externalId;
    const fixtureReviews = fixture?.audits.filter((row) => row.person === referenceKey);
    const reviews = fixtureReviews?.length ?? board.evidence.filter((row) =>
      row.kind === "QA" && row.workerId === worker.id
    ).length;
    const pass = fixtureReviews?.length
      ? fixtureReviews.filter((row) => row.passed).length / fixtureReviews.length * 100
      : reviews ? board.qualityByWorker.find((row) => row.workerId === worker.id)?.pass ?? null : null;
    const production = fixture?.time.filter((row) => row.person === referenceKey &&
      row.activity === "production" && row.date === operatingDate)
      .reduce((sum, row) => sum + row.end - row.start, 0) ?? 0;
    const output = fixture?.actuals.filter((row) => row.person === referenceKey &&
      row.date === operatingDate).reduce((sum, row) => sum + row.units, 0) ?? 0;
    return {
      id: worker.id, name: worker.name, qualified: worker.qualified,
      production, velocity: production > 0 && output > 0 ? output * 60 / production : null,
      reviews, pass,
    };
  });
  return { donor, recipient, people, shifts, leave, activeWork, observed, synthetic: Boolean(fixture) };
}
