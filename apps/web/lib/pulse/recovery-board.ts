import {
  prototypeAccountId,
  prototypeQueueId,
  prototypeWorkerId,
  pulsePrototype,
} from "@workspace/database/pulse-prototype";
import db from "@workspace/database/client";
import { accountAccess, type Tx } from "./access";
import { getFrontlineBoard } from "./frontline/queries";
import { forbidden } from "./frontline/scope";
import { shiftWindow } from "./frontline/state";
import { additionalProtection } from "./operating-protection";
import { reconcileOperatingDemand } from "./operating-demand";
import { readBatches, resolveQueueOperatingContext } from "./operating-model";
import {
  qualifiedForRecovery,
  recoveryDemand,
  recoveryMinuteWindow,
  representedByPublishedShift,
  type DeadlineCohort,
  type RecoveryBoard,
} from "./recovery-preview";
import { recoverySnapshot } from "./recovery-snapshot";

const MAX_HORIZON_MINUTES = 14 * 24 * 60;

export async function readRecoveryBoard(
  actor: string,
  scope: {
    organizationId: string;
    accountId: string;
    operatingDate: string;
    recipientId?: string;
    donorId?: string;
  },
  client: Tx = db,
) {
  const { organizationId, accountId, operatingDate } = scope;
  const access = await accountAccess(
    actor,
    organizationId,
    accountId,
    undefined,
    client,
  );
  if (access.grant.role !== "OPS_MANAGER" && access.grant.role !== "TEAM_LEAD")
    forbidden();
  const isMeridianFixture =
    access.bpo.demoDataVersion === pulsePrototype.meta.datasetVersion &&
    accountId === prototypeAccountId(organizationId, "meridian");
  const horizonEnd = new Date(
    Date.parse(`${operatingDate}T00:00:00.000Z`) + 14 * 86_400_000,
  )
    .toISOString()
    .slice(0, 10);
  const board = await getFrontlineBoard(
    actor,
    {
      ...scope,
      page:
        access.grant.role === "TEAM_LEAD"
          ? "team-day-board"
          : "whole-day-allocations",
      from: operatingDate,
      through: isMeridianFixture ? operatingDate : horizonEnd,
    },
    client,
    true,
  );
  const sceneId = access.bpo.demoScene;
  const scene = isMeridianFixture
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

  const entries = fixture
    ? board.entries.filter((row) => row.operatingDate === operatingDate)
    : board.entries;
  const workerIds = new Set(board.workers.map((worker) => worker.id));
  const scheduled = entries.filter(
    (row) => row.kind === "SHIFT" && row.status === "PUBLISHED",
  );
  const defaultAnchor = shiftWindow(
    operatingDate,
    "09:00",
    "17:00",
    board.timezone,
  );
  const shiftTimes = [
    ...scheduled.flatMap((row) =>
      row.startsAt && row.endsAt
        ? [{ start: Date.parse(row.startsAt), end: Date.parse(row.endsAt) }]
        : [],
    ),
    ...board.evidence.flatMap((row) =>
      row.kind === "SHIFT" && row.start && row.end
        ? [{ start: Date.parse(row.start), end: Date.parse(row.end) }]
        : [],
    ),
  ].filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end));
  const earliestShiftStart = shiftTimes.reduce<number>(
    (min, item) => Math.min(min, item.start),
    +defaultAnchor.start,
  );
  const anchorMs = Math.min(+defaultAnchor.start, earliestShiftStart);
  const latestShiftEnd = shiftTimes.reduce<number>(
    (max, item) => Math.max(max, item.end),
    anchorMs + 480 * 60_000,
  );
  const windowMinutes = Math.min(
    MAX_HORIZON_MINUTES,
    Math.max(480, Math.ceil((latestShiftEnd - anchorMs) / 60_000)),
  );
  const anchorStart = new Date(anchorMs).toISOString();

  const interval = (
    workerId: string | null,
    from: string | null,
    to: string | null,
    mode: "available" | "blocked" = "available",
  ) => {
    if (!workerId || !workerIds.has(workerId) || !from || !to) return [];
    const window = recoveryMinuteWindow(
      Date.parse(from),
      Date.parse(to),
      anchorMs,
      mode,
      windowMinutes,
    );
    return window ? [{ workerId, ...window }] : [];
  };

  const publishedShifts = scheduled.flatMap((row) =>
    row.workTypeId
      ? interval(row.workerId, row.startsAt, row.endsAt).map((span) => ({
          ...span,
          queueId: row.workTypeId!,
          entryId: row.id,
        }))
      : [],
  );
  const shifts: RecoveryBoard["shifts"] = [
    ...publishedShifts,
    ...board.evidence.flatMap((row) =>
      row.kind === "SHIFT" && row.workTypeId
        ? interval(row.workerId, row.start, row.end)
            .map((span) => ({
              ...span,
              queueId: row.workTypeId!,
            }))
            .filter(
              (span) => !representedByPublishedShift(span, publishedShifts),
            )
        : [],
    ),
  ];
  const conflicts = [
    ...scheduled.flatMap((row) =>
      row.workTypeId
        ? interval(row.workerId, row.startsAt, row.endsAt, "blocked").map(
            (span) => ({ ...span, queueId: row.workTypeId! }),
          )
        : [],
    ),
    ...board.evidence.flatMap((row) =>
      row.kind === "SHIFT" && row.workTypeId
        ? interval(row.workerId, row.start, row.end, "blocked").map((span) => ({
            ...span,
            queueId: row.workTypeId!,
          }))
        : [],
    ),
  ];
  if (!shifts.length) return null;
  // A registered batch can be the only source of demand. Pick the earliest
  // outstanding commitment before choosing a donor, independent of shift order.
  const canSupply = (queueId: string) =>
    queueId !== scope.donorId &&
    shifts.some((shift) => shift.queueId !== queueId && !!shift.entryId);
  const batchQueue = entries
    .filter(
      (row) =>
        row.kind === "WORK" &&
        row.workTypeId &&
        canSupply(row.workTypeId) &&
        ![
          "AWAITING_QA",
          "CLOSED",
          "COMPLETED",
          "CANCELLED",
          "WITHDRAWN",
        ].includes(row.status) &&
        Number(row.details.remaining ?? row.details.units) > 0,
    )
    .sort(
      (a, b) =>
        (a.dueAt ? Date.parse(a.dueAt) : Infinity) -
          (b.dueAt ? Date.parse(b.dueAt) : Infinity) ||
        a.id.localeCompare(b.id),
    )[0]?.workTypeId;
  const recipientId =
    scope.recipientId ??
    (fixture
      ? queueKey(fixture.board.recipientQueue)
      : (batchQueue ??
        board.queuePerformance.find(
          (row) => row.backlog > 0 && canSupply(row.id),
        )?.id));
  const donorId =
    scope.donorId ??
    (fixture && queueKey(fixture.board.donorQueue) !== recipientId
      ? queueKey(fixture.board.donorQueue)
      : shifts.find((shift) => shift.queueId !== recipientId && !!shift.entryId)
          ?.queueId);
  if (donorId === recipientId) return null;

  const accountScope = { organizationId, accountId };
  const planningAccess = {
    ...access,
    grants: access.grants,
    where: access.where,
  };
  // The visual anchor can precede the first actual assignment by hours.
  const anchorDate = new Date(
    shiftTimes.reduce((first, shift) => Math.min(first, shift.start), Infinity),
  );
  const loadQueueContext = async (
    id: string | undefined,
    fixtureKey?: string,
  ) => {
    const standard = board.queues.find((row) => row.id === id);
    const totals = board.queuePerformance.find((row) => row.id === id);
    if (!standard || !totals) return null;
    const [opContext, liveBatches] = await Promise.all([
      resolveQueueOperatingContext(
        client,
        accountScope,
        {
          id: standard.id,
          archetype: standard.archetype ?? null,
          slaHours: standard.slaHours,
          requiredSkill: standard.requiredSkill ?? null,
          standardMinutes: standard.standardMinutes,
        },
        board.timezone,
        anchorDate,
        false,
      ),
      readBatches(client, planningAccess as never, {
        id: standard.id,
        archetype: standard.archetype ?? null,
        slaHours: standard.slaHours,
        requiredSkill: standard.requiredSkill ?? null,
      }),
    ]);
    const workUnit = opContext.productivityStandard.workUnit;
    const reconciled = liveBatches.length
      ? reconcileOperatingDemand({
          batches: liveBatches.map((batch) => ({
            ...batch,
            queueId: standard.id,
            completedUnits: batch.units - batch.remainingUnits,
            workUnit,
            requiredSkill: batch.requiredSkill ?? undefined,
          })),
        })
      : { demand: [], issues: [] };
    const cohortMap = new Map<string, { minute: number; units: number }[]>();
    let undatedRemaining = 0;
    for (const item of reconciled.demand) {
      if (item.remainingUnits <= 0) continue;
      if (item.deadline.kind === "known") {
        const arrivals = cohortMap.get(item.deadline.dueAt) ?? [];
        arrivals.push({
          minute: Math.max(
            0,
            Math.ceil((Date.parse(item.arrivedAt) - anchorMs) / 60_000),
          ),
          units: item.remainingUnits,
        });
        cohortMap.set(item.deadline.dueAt, arrivals);
      } else {
        undatedRemaining += item.remainingUnits;
      }
    }
    const cohorts: DeadlineCohort[] = [...cohortMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dueAt, arrivals]) => ({
        dueAt,
        dueMinute: Math.max(
          0,
          Math.floor((Date.parse(dueAt) - anchorMs) / 60_000),
        ),
        remainingUnits: arrivals.reduce((sum, row) => sum + row.units, 0),
        arrivals,
      }));
    const hasLiveDemand = cohorts.length > 0 || undatedRemaining > 0;
    const demand = hasLiveDemand
      ? (cohorts[0]?.remainingUnits ?? undatedRemaining)
      : recoveryDemand(
          fixture && fixtureKey
            ? (fixture.board.backlogs as Record<string, number>)[fixtureKey]
            : undefined,
        );
    const deadlineMinute = cohorts[0]?.dueMinute ?? null;
    const rate =
      opContext.productivityStandard.version &&
      opContext.productivityStandard.unitsPerHour
        ? opContext.productivityStandard.unitsPerHour
        : fixtureKey
          ? fixture!.board.ratePerHour
          : 60 / standard.standardMinutes;
    if (!Number.isFinite(rate) || rate <= 0) return null;
    return {
      queue: {
        id: standard.id,
        name: standard.name,
        demand,
        rate,
        deadlineMinute,
        cohorts,
      },
      opContext,
      liveBatches,
    };
  };

  const [donorLoaded, recipientLoaded] = await Promise.all([
    loadQueueContext(
      donorId,
      donorId === (fixture && queueKey(fixture.board.donorQueue))
        ? fixture?.board.donorQueue
        : undefined,
    ),
    loadQueueContext(
      recipientId,
      recipientId === (fixture && queueKey(fixture.board.recipientQueue))
        ? fixture?.board.recipientQueue
        : undefined,
    ),
  ]);
  if (!donorLoaded || !recipientLoaded) return null;
  const donor = donorLoaded.queue;
  const recipient = recipientLoaded.queue;

  const requiredSkill = board.queues.find(
    (row) => row.id === recipient.id,
  )?.requiredSkill;
  const minProficiency =
    recipientLoaded.opContext.productivityStandard.minimumProficiency;
  const donorSkill = board.queues.find(
    (row) => row.id === donor.id,
  )?.requiredSkill;
  const credentialWindows = (
    workerId: string,
    skill: string | null | undefined,
    minimum?: number,
  ) =>
    !skill
      ? undefined
      : board.certifications
          .filter(
            (cert) =>
              cert.workerId === workerId &&
              cert.skill === skill &&
              (minimum === undefined ||
                (typeof cert.proficiency === "number" &&
                  cert.proficiency >= minimum)),
          )
          .flatMap((cert) =>
            interval(workerId, cert.effectiveAt, cert.validUntil).map(
              ({ from, to }) => ({ from, to }),
            ),
          );
  const donorWorkerRates = new Map(
    (donorLoaded.opContext.productivityStandard.workerTargets ?? []).map(
      (t) => [t.workerId, t.unitsPerHour],
    ),
  );
  const recipientWorkerRates = new Map(
    (recipientLoaded.opContext.productivityStandard.workerTargets ?? []).map(
      (t) => [t.workerId, t.unitsPerHour],
    ),
  );
  const workers = new Map(board.workers.map((worker) => [worker.id, worker]));
  const fixtureRecipient =
    !!fixture && recipient.id === queueKey(fixture.board.recipientQueue);
  const roster =
    fixture && fixtureRecipient
      ? fixture.board.people.flatMap((row) => {
          const worker = workers.get(workerKey(row.person));
          return worker
            ? [
                {
                  ...worker,
                  qualified: qualifiedForRecovery({
                    operatingDate,
                    requiredSkill,
                    minimumProficiency: minProficiency,
                    certifications: [],
                    fixtureRecipient: true,
                    fixtureExpires: row.certificateExpires,
                  }),
                  qualificationWindows: undefined,
                },
              ]
            : [];
        })
      : board.workers
          .filter(({ id }) => shifts.some((row) => row.workerId === id))
          .map((worker) => {
            const windows = credentialWindows(
              worker.id,
              requiredSkill,
              minProficiency,
            );
            return {
              ...worker,
              qualified: !requiredSkill || !!windows?.length,
              qualificationWindows: windows,
            };
          });
  // Board absences arrive as schedule-origin approved LEAVE entries.
  const leave = [
    ...entries.flatMap((row) =>
      row.kind === "LEAVE" && row.status === "APPROVED"
        ? interval(row.workerId, row.startsAt, row.endsAt, "blocked")
        : [],
    ),
  ];
  const activeWork = entries.flatMap((row) =>
    row.kind === "WORK" &&
    (row.status === "ASSIGNED" || row.status === "IN_PROGRESS")
      ? interval(row.workerId, row.startsAt, row.endsAt, "blocked")
      : [],
  );
  const appointments = entries.flatMap((row) =>
    (row.kind === "COACHING" &&
      (row.status === "PLANNED" || row.status === "IN_PROGRESS")) ||
    (row.kind === "QA" && row.status !== "CANCELLED")
      ? interval(row.workerId, row.startsAt, row.endsAt, "blocked").map(
          (span) => ({
            ...span,
            kind: row.kind === "QA" ? ("qa" as const) : undefined,
          }),
        )
      : [],
  );
  const observed = [
    ...(fixture?.time ?? [])
      .filter((row) => row.date === operatingDate)
      .map((row) => ({
        workerId: workerKey(row.person),
        from: row.start,
        to: row.end,
        kind: undefined,
        productiveQueueId:
          row.activity === "production" && row.queue
            ? queueKey(row.queue)
            : null,
      })),
    ...board.evidence.flatMap((row) =>
      row.kind === "TIME_ENTRY"
        ? interval(row.workerId, row.start, row.end, "blocked").map((span) => ({
            ...span,
            kind:
              row.activity === "PROTECTED_QA"
                ? ("qa" as const)
                : row.activity === "TRAINING"
                  ? ("training" as const)
                  : undefined,
            productiveQueueId:
              "activity" in row && row.activity === "PRODUCTIVE"
                ? row.workTypeId
                : null,
          }))
        : [],
    ),
  ];
  const blocked = [
    ...appointments,
    ...[donorLoaded, recipientLoaded].flatMap(({ queue, opContext }) =>
      additionalProtection(
        shifts.filter((row) => row.queueId === queue.id),
        [
          ...appointments,
          ...activeWork,
          ...leave,
          ...observed,
          ...conflicts.filter((row) => row.queueId !== queue.id),
        ],
        opContext.productivityStandard,
      ),
    ),
  ];
  const people = roster.map((worker) => {
    const referenceKey = worker.externalId;
    const fixtureReviews = fixture?.audits.filter(
      (row) => row.person === referenceKey,
    );
    const reviews =
      fixtureReviews?.length ??
      board.evidence.filter(
        (row) => row.kind === "QA" && row.workerId === worker.id,
      ).length;
    const pass = fixtureReviews?.length
      ? (fixtureReviews.filter((row) => row.passed).length /
          fixtureReviews.length) *
        100
      : reviews
        ? (board.qualityByWorker.find((row) => row.workerId === worker.id)
            ?.pass ?? null)
        : null;
    const production =
      fixture?.time
        .filter(
          (row) =>
            row.person === referenceKey &&
            row.activity === "production" &&
            row.date === operatingDate,
        )
        .reduce((sum, row) => sum + row.end - row.start, 0) ?? 0;
    const output =
      fixture?.actuals
        .filter(
          (row) => row.person === referenceKey && row.date === operatingDate,
        )
        .reduce((sum, row) => sum + row.units, 0) ?? 0;
    return {
      id: worker.id,
      name: worker.name,
      qualified: worker.qualified,
      qualificationWindows: worker.qualificationWindows,
      donorQualificationWindows:
        fixture && donor.id === queueKey(fixture.board.donorQueue)
          ? undefined
          : credentialWindows(
              worker.id,
              donorSkill,
              donorLoaded.opContext.productivityStandard.minimumProficiency,
            ),
      donorRatePerHour: donorWorkerRates.get(worker.id),
      recipientRatePerHour: recipientWorkerRates.get(worker.id),
      production,
      velocity:
        production > 0 && output > 0 ? (output * 60) / production : null,
      reviews,
      pass,
    };
  });
  const recovery = {
    donor,
    recipient,
    windowMinutes,
    anchorStart,
    people,
    shifts,
    conflicts,
    leave,
    activeWork,
    blocked,
    observed,
  };
  const donorOptions = board.queues
    .filter(
      (candidate) =>
        candidate.id !== recipient.id &&
        shifts.some((shift) => shift.queueId === candidate.id),
    )
    .map(({ id, name }) => ({ id, name }));
  return {
    ...recovery,
    timezone: board.timezone,
    donorOptions,
    snapshot: recoverySnapshot(recovery, [
      ...board.certifications,
      ...board.queuePerformance,
      ...board.evidence,
      board.plan,
      ...donorLoaded.opContext.deadlineVersions.map((v) => v.id),
      ...recipientLoaded.opContext.deadlineVersions.map((v) => v.id),
      donorLoaded.opContext.productivityStandard.version,
      recipientLoaded.opContext.productivityStandard.version,
      ...donorLoaded.liveBatches,
      ...recipientLoaded.liveBatches,
    ]),
    synthetic: Boolean(fixture),
  };
}
