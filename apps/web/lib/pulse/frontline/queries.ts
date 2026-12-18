import db from "@workspace/database/client";
import type { Tx } from "../access";
import {
  prototypeQueueId,
  pulsePrototype,
} from "@workspace/database/pulse-prototype";
import { data, ratio } from "../metrics";
import { buildShiftPacing } from "./day";
import {
  demoFrontlineEntries,
  demoFrontlineObservations,
  frontlineDemoScene,
} from "./demo";
import { type FrontlineBoardInput } from "./input";
import {
  badRequest,
  currentRunSource,
  forbidden,
  frontlineBounds,
  frontlineScope,
} from "./scope";
import {
  batchProgress,
  entryInScope,
  frontlineMetrics,
  frontlinePageAllowed,
} from "./state";

const observationKinds = [
  "WORK_ITEM",
  "SHIFT",
  "TIME_ENTRY",
  "QA",
  "CERTIFICATION",
  "COACHING",
] as const;
export async function getFrontlineBoard(
  userId: string,
  input: FrontlineBoardInput,
  client: Tx = db,
  completeEntries = false,
) {
  const { access, account, operator, run, recordScope } = await frontlineScope(
    userId,
    input,
    client,
    true,
  );
  if (!frontlinePageAllowed(input.page, access.grant.role)) forbidden();
  const reporting = frontlineBounds(
    input.from,
    input.through,
    access.bpo.timezone,
  );
  const board = frontlineBounds(
    input.operatingDate,
    input.operatingDate,
    access.bpo.timezone,
  );
  // Recovery needs every interval touching its reporting horizon, including
  // overnight shifts that started before the first operating day.
  const evidenceBounds = completeEntries ? reporting : board;
  const calendarEnd = new Date(`${input.operatingDate}T00:00:00Z`);
  calendarEnd.setUTCDate(calendarEnd.getUTCDate() + 27);
  const calendarThrough = calendarEnd.toISOString().slice(0, 10);
  const skillsOnly = input.page === "skills-readiness";
  if (
    input.page === "team-performance" &&
    +reporting.end - +reporting.start > 94 * 86400000
  )
    badRequest("Select a reporting period of 93 days or less.");
  const teamFilter =
    access.grant.role === "TEAM_LEAD"
      ? { id: { in: access.grant.teamIds } }
      : {};
  const scopedFixtures = demoFrontlineEntries({
    ...account,
    ...access.bpo,
  }).filter(
    // Leadership reads the whole account (read-only, enforced by frontlineScope).
    (entry) =>
      access.grant.role === "COO_EXECUTIVE" ||
      entryInScope(entry, access.grant),
  );
  const scene = frontlineDemoScene({ ...account, ...access.bpo });
  const [
    liveEntries,
    workers,
    allQueues,
    queueGrants,
    liveRecords,
    replacedFixtures,
  ] = await Promise.all([
    skillsOnly
      ? []
      : client.pulseFrontlineEntry.findMany({
          where: {
            ...account,
            ...recordScope,
            demoRun: run,
            OR: [
              {
                operatingDate: {
                  gte:
                    input.from <= input.operatingDate
                      ? input.from
                      : input.operatingDate,
                  lte:
                    input.through >= input.operatingDate
                      ? input.through
                      : input.operatingDate,
                },
              },
              {
                kind: "WORK",
                status: { not: "CLOSED" },
                operatingDate: { lte: input.operatingDate },
              },
              ...(completeEntries
                ? [
                    {
                      kind: {
                        in: ["SHIFT", "LEAVE", "WORK", "QA", "COACHING"],
                      },
                      startsAt: { lt: reporting.end },
                      endsAt: { gt: reporting.start },
                    },
                  ]
                : []),
              { kind: "LEAVE", status: "PENDING" },
              {
                kind: "LEAVE",
                status: "APPROVED",
                operatingDate: {
                  gte: input.operatingDate,
                  lte: calendarThrough,
                },
              },
              { kind: "CANDIDATE" },
              { kind: "COACHING", status: { not: "COMPLETED" } },
              { kind: "LESSON", operatingDate: { lte: input.operatingDate } },
              { kind: { in: ["PLAN", "CHALLENGE"] } },
            ],
          },
          select: {
            id: true,
            kind: true,
            status: true,
            operatingDate: true,
            teamId: true,
            workerId: true,
            workTypeId: true,
            sourceId: true,
            subject: true,
            startsAt: true,
            endsAt: true,
            dueAt: true,
            details: true,
            revision: true,
          },
          orderBy: [{ operatingDate: "desc" }, { createdAt: "desc" }],
          take: completeEntries ? undefined : 1200,
        }),
    client.pulseWorker.findMany({
      where: {
        ...account,
        ...(operator ? { id: access.grant.workerId! } : recordScope),
        active: true,
      },
      select: { id: true, name: true, teamId: true, externalId: true },
      orderBy: { name: "asc" },
    }),
    client.pulseWorkType.findMany({
      where: account,
      select: {
        id: true,
        name: true,
        externalId: true,
        processId: true,
        standardMinutes: true,
        complexity: true,
        slaHours: true,
        requiredSkill: true,
        archetype: true,
      },
      orderBy: { name: "asc" },
    }),
    client.pulseQueueTeam.findMany({
      where: account,
      select: { workTypeId: true, teamId: true },
    }),
    client.pulseRecord.findMany({
      where: {
        ...account,
        ...recordScope,
        ...currentRunSource(run),
        kind: { in: skillsOnly ? ["CERTIFICATION"] : [...observationKinds] },
        occurredAt: { lt: new Date(Math.max(+reporting.end, +board.end)) },
      },
      select: {
        id: true,
        kind: true,
        payload: true,
        teamId: true,
        workerId: true,
        occurredAt: true,
        externalId: true,
        source: true,
      },
      orderBy: { occurredAt: "asc" },
    }),
    scopedFixtures.length
      ? client.pulseFrontlineEntry.findMany({
          where: {
            ...account,
            demoRun: run,
            id: { in: scopedFixtures.map((entry) => entry.id) },
          },
          select: { id: true },
        })
      : [],
  ]);
  const existingIds = new Set(replacedFixtures.map(({ id }) => id));
  const fixtureEntries = scopedFixtures.filter(
    (entry) => !existingIds.has(entry.id),
  );
  const liveRawIds = new Set(liveRecords.map(({ externalId }) => externalId));
  const workersByExternalId = new Map(
    workers.map((worker) => [worker.externalId, worker]),
  );
  const sceneHasBoard = scene?.board.date === input.operatingDate;
  const sceneClock = (minutes: number) =>
    new Date(
      Date.parse(`${input.operatingDate}T09:00:00+05:30`) + minutes * 60_000,
    );
  const sceneTime =
    sceneHasBoard && !skillsOnly
      ? scene.time.flatMap((item, index) => {
          const worker = workersByExternalId.get(item.person);
          if (!worker || item.date !== input.operatingDate) return [];
          const id = `${account.accountId}:scenario-time:${run}:${index}`;
          const start = sceneClock(item.start);
          return [
            {
              id,
              kind: "TIME_ENTRY",
              source: "pulse-prototype-scene",
              externalId: id,
              teamId: worker.teamId,
              workerId: worker.id,
              occurredAt: start,
              payload: {
                category:
                  item.activity === "production" ? "PRODUCTIVE" : "DOWNTIME",
                hours: (item.end - item.start) / 60,
                start: start.toISOString(),
                end: sceneClock(item.end).toISOString(),
                workTypeId: item.queue
                  ? prototypeQueueId(
                      account.organizationId,
                      "meridian",
                      item.queue,
                    )
                  : null,
              },
            },
          ];
        })
      : [];
  const records = [
    ...liveRecords.filter(
      (item) =>
        !(
          sceneHasBoard &&
          item.kind === "SHIFT" &&
          item.source.startsWith("pulse-prototype:") &&
          item.occurredAt >= board.start &&
          item.occurredAt < board.end
        ),
    ),
    ...demoFrontlineObservations(fixtureEntries).filter(
      ({ externalId }) => !liveRawIds.has(externalId),
    ),
    ...sceneTime,
  ];
  const entries = [...liveEntries, ...fixtureEntries];

  const teams = await client.pulseTeam.findMany({
    where: {
      ...account,
      ...teamFilter,
      ...(operator ? { id: workers[0]?.teamId ?? "unassigned" } : {}),
    },
    select: { id: true, name: true, processId: true },
    orderBy: { name: "asc" },
  });
  if (operator && !workers[0]) forbidden();
  const queueTeamIds = (id: string, processId: string) => {
    const explicit = queueGrants.filter((item) => item.workTypeId === id);
    return explicit.length
      ? explicit.map((item) => item.teamId)
      : teams
          .filter((team) => team.processId === processId)
          .map((team) => team.id);
  };
  const visibleTeamIds = new Set(teams.map(({ id }) => id));
  const queues = allQueues
    .map((queue) => ({
      ...queue,
      teamIds: queueTeamIds(queue.id, queue.processId).filter((teamId) =>
        visibleTeamIds.has(teamId),
      ),
    }))
    .filter(
      (queue) =>
        queue.teamIds.length ||
        entries.some(({ workTypeId }) => workTypeId === queue.id) ||
        records.some(
          (item) =>
            item.kind === "WORK_ITEM" && data(item).workTypeId === queue.id,
        ),
    );

  const asOf =
    access.bpo.seeded && access.bpo.demoDataVersion
      ? new Date(Math.min(Date.now(), Math.max(+reporting.end, +board.end)))
      : new Date();
  const boardMetrics = frontlineMetrics(records, queues, {
    ...reporting,
    asOf,
  });
  const actuals = records.filter(
    (item) =>
      +item.occurredAt >= +reporting.start && +item.occurredAt < +reporting.end,
  );
  const pass = (workerId: string) => {
    const qa = actuals.filter(
      (item) => item.workerId === workerId && item.kind === "QA",
    );
    return ratio(
      qa.filter((item) => data(item).passed === true).length,
      qa.length,
    );
  };
  const certifications = records
    .filter((item) => item.kind === "CERTIFICATION")
    .map((item) => ({
      id: item.id,
      workerId: item.workerId,
      skill: String(data(item).skill ?? ""),
      validUntil: String(data(item).validUntil ?? ""),
      effectiveAt: item.occurredAt.toISOString(),
      ...(typeof data(item).proficiency === "number"
        ? { proficiency: data(item).proficiency }
        : {}),
    }));
  const evidence = records
    .filter((item) => {
      if (item.kind === "SHIFT" || item.kind === "TIME_ENTRY") {
        const detail = data(item);
        if (item.kind === "SHIFT" && detail.status === "REPLACED") return false;
        const start = Date.parse(String(detail.start));
        const end = Date.parse(String(detail.end));
        if (start < end)
          return start < +evidenceBounds.end && end > +evidenceBounds.start;
        return (
          item.occurredAt >= evidenceBounds.start &&
          item.occurredAt < evidenceBounds.end
        );
      }
      return (
        (item.kind === "WORK_ITEM" ||
          item.kind === "QA" ||
          item.kind === "COACHING") &&
        item.occurredAt >= reporting.start &&
        item.occurredAt < reporting.end
      );
    })
    .map((item) => {
      const d = data(item);
      return {
        id: item.id,
        key: item.externalId,
        kind: item.kind,
        date: item.occurredAt.toISOString(),
        teamId: item.teamId,
        workerId: item.workerId,
        workTypeId: typeof d.workTypeId === "string" ? d.workTypeId : null,
        workItemId: typeof d.workItemId === "string" ? d.workItemId : null,
        completedAt: typeof d.completedAt === "string" ? d.completedAt : null,
        dueAt: typeof d.dueAt === "string" ? d.dueAt : null,
        passed: typeof d.passed === "boolean" ? d.passed : null,
        label: String(d.defect ?? d.note ?? ""),
        start: typeof d.start === "string" ? d.start : null,
        end: typeof d.end === "string" ? d.end : null,
        status: typeof d.status === "string" ? d.status : null,
        activity: typeof d.category === "string" ? d.category : null,
      };
    });
  const queuePerformance = queues.map((queue) => {
    const items = records.filter(
      (item) => item.kind === "WORK_ITEM" && data(item).workTypeId === queue.id,
    );
    const metrics = frontlineMetrics(items, [queue], { ...reporting, asOf });
    return {
      id: queue.id,
      name: queue.name,
      slaHours: queue.slaHours,
      arrivals: metrics.arrivals,
      completed: metrics.workCompleted,
      backlog: metrics.backlog,
      sla: metrics.sla,
    };
  });
  const queueById = new Map(queues.map((queue) => [queue.id, queue]));
  const dated = entries.filter(
    (row) => row.operatingDate === input.operatingDate,
  );
  const published = dated.filter(
    (row) => row.kind === "SHIFT" && row.status === "PUBLISHED",
  );
  const workerScheduleIds = new Set(published.map((row) => row.workerId));
  const schedule = [
    ...published.map((row) => ({
      workerId: row.workerId,
      workTypeId: row.workTypeId,
      start: row.startsAt,
      end: row.endsAt,
    })),
    ...evidence
      .filter(
        (row) => row.kind === "SHIFT" && !workerScheduleIds.has(row.workerId),
      )
      .map((row) => ({
        workerId: row.workerId,
        workTypeId: row.workTypeId,
        start: row.start ? new Date(row.start) : null,
        end: row.end ? new Date(row.end) : null,
      })),
  ];
  const observedDay = records.filter(
    (item) => item.occurredAt >= board.start && item.occurredAt < board.end,
  );
  const shiftsByWorker = new Map(
    workers.map((worker) => {
      const time = observedDay.filter(
        (row) => row.kind === "TIME_ENTRY" && row.workerId === worker.id,
      );
      const vacations = dated
        .filter(
          (row) =>
            row.kind === "LEAVE" &&
            row.workerId === worker.id &&
            row.status === "APPROVED",
        )
        .flatMap(({ startsAt, endsAt }) =>
          startsAt && endsAt ? [{ start: startsAt, end: endsAt }] : [],
        );
      const unavailable = [
        ...vacations,
        ...time.flatMap((item) => {
          const row = data(item);
          return row.category !== "PRODUCTIVE" &&
            typeof row.start === "string" &&
            typeof row.end === "string"
            ? [{ start: new Date(row.start), end: new Date(row.end) }]
            : [];
        }),
      ];
      const shifts = schedule
        .filter((row) => row.workerId === worker.id)
        .flatMap((row) => {
          if (!row.start || !row.end) return [];
          const standard = row.workTypeId
            ? queueById.get(row.workTypeId)?.standardMinutes
            : null;
          return [
            {
              start: row.start,
              end: row.end,
              workTypeId: row.workTypeId,
              rate: sceneHasBoard
                ? scene.board.ratePerHour
                : standard
                  ? 60 / standard
                  : null,
            },
          ];
        });
      return [worker.id, { shifts, unavailable, time }] as const;
    }),
  );
  const currentWorker = operator ? workers[0] : undefined;
  // Recorded time by local date: queues worked and production minutes.
  const localDay = new Intl.DateTimeFormat("en-CA", {
    timeZone: access.bpo.timezone,
  });
  const shiftHistory = (workerId: string) => {
    const days = new Map<string, { queues: Set<string>; minutes: number }>();
    for (const row of records) {
      if (row.kind !== "TIME_ENTRY" || row.workerId !== workerId) continue;
      const detail = data(row);
      const date = localDay.format(row.occurredAt);
      const day = days.get(date) ?? { queues: new Set<string>(), minutes: 0 };
      if (typeof detail.workTypeId === "string")
        day.queues.add(detail.workTypeId);
      if (detail.category === "PRODUCTIVE")
        day.minutes += Math.round((Number(detail.hours) || 0) * 60);
      days.set(date, day);
    }
    return [...days.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, day]) => ({
        date,
        queueIds: [...day.queues],
        productionMinutes: day.minutes,
      }));
  };
  // The connected board's credential registry names the shift's recipient queue.
  const personalCredential = (worker: { id: string; externalId: string }) => {
    const person =
      scene && sceneHasBoard
        ? scene.board.people.find(({ person }) => person === worker.externalId)
        : undefined;
    if (scene && person) {
      const queue = pulsePrototype.meridian.queues.find(
        ({ id }) => id === scene.board.recipientQueue,
      );
      return {
        queue: queue?.name ?? scene.board.recipientQueue,
        validUntil: person.certificateExpires,
        source: "board" as const,
      };
    }
    const latest = certifications
      .filter((row) => row.workerId === worker.id)
      .sort((a, b) => b.validUntil.localeCompare(a.validUntil))[0];
    return latest
      ? {
          queue: latest.skill,
          validUntil: latest.validUntil,
          source: "record" as const,
        }
      : null;
  };
  const personalPages = [
    "my-day",
    "my-quality",
    "my-development",
    "assigned-work",
  ];
  const personalDay =
    currentWorker && personalPages.includes(input.page)
      ? (() => {
          const { shifts, unavailable, time } = shiftsByWorker.get(
            currentWorker.id,
          )!;
          const tracked = entries.filter(
            (row) => row.kind === "WORK" && row.workerId === currentWorker.id,
          );
          const trackedKeys = new Set(tracked.map((row) => row.id));
          const inDay = (stamp: unknown) =>
            typeof stamp === "string" &&
            Date.parse(stamp) >= +board.start &&
            Date.parse(stamp) < +board.end;
          const output = tracked.flatMap((row) => {
            const detail = row.details as Record<string, unknown>;
            const units = typeof detail.units === "number" ? detail.units : 1;
            if (
              (row.status === "CLOSED" || row.status === "AWAITING_QA") &&
              inDay(detail.completedAt)
            )
              return [{ status: row.status, units }];
            if (
              row.status === "REWORK" &&
              dated.some(
                (item) =>
                  item.kind === "QA" &&
                  item.sourceId === row.id &&
                  item.status === "FAILED",
              )
            )
              return [
                {
                  status: row.status,
                  units: Number(detail.reworkUnits) || units,
                },
              ];
            return [];
          });
          for (const item of records) {
            if (
              item.kind !== "WORK_ITEM" ||
              item.workerId !== currentWorker.id ||
              trackedKeys.has(item.externalId)
            )
              continue;
            const detail = data(item);
            if (!inDay(detail.completedAt)) continue;
            const review = records
              .filter(
                (row) => row.kind === "QA" && data(row).workItemId === item.id,
              )
              .sort((a, b) => +a.occurredAt - +b.occurredAt)
              .at(-1);
            output.push({
              status: review
                ? data(review).passed === true
                  ? "CLOSED"
                  : "REWORK"
                : "AWAITING_QA",
              units: 1,
            });
          }
          const productiveHours = time
            .filter((row) => data(row).category === "PRODUCTIVE")
            .reduce((sum, row) => sum + Number(data(row).hours), 0);
          return {
            ...buildShiftPacing({
              bounds: board,
              shifts,
              unavailable,
              productiveHours,
              output,
            }),
            activeWork: tracked.filter((row) =>
              ["ASSIGNED", "IN_PROGRESS", "REWORK"].includes(row.status),
            ).length,
            pendingRequests: entries.filter(
              (row) => row.kind === "LEAVE" && row.status === "PENDING",
            ).length,
            outputBlocks: output.length,
            credential: personalCredential(currentWorker),
            shiftHistory: shiftHistory(currentWorker.id),
          };
        })()
      : null;
  const dayQueues =
    input.page === "operations-desk" ||
    input.page === "work-queues" ||
    input.page === "work-coaching"
      ? queues.map((queue) => {
          const related = records.filter(
            (row) =>
              row.kind === "WORK_ITEM" && data(row).workTypeId === queue.id,
          );
          const metrics = frontlineMetrics(related, [queue], {
            ...board,
            asOf,
          });
          const staffing = [...shiftsByWorker.values()].map(
            ({ shifts, unavailable }) =>
              buildShiftPacing({
                bounds: board,
                shifts: shifts.filter(
                  ({ workTypeId }) => workTypeId === queue.id,
                ),
                unavailable,
                productiveHours: 0,
                output: [],
              }),
          );
          const reference = scene
            ? pulsePrototype.meridian.queues.find(
                ({ id }) =>
                  prototypeQueueId(account.organizationId, "meridian", id) ===
                  queue.id,
              )
            : undefined;
          const fixtureDemand =
            reference && sceneHasBoard
              ? (scene.board.backlogs as Record<string, number>)[reference.id]
              : undefined;
          const close = dated.find(
            (row) =>
              row.kind === "QUEUE_CLOSE" &&
              row.status === "CLOSED" &&
              row.workTypeId === queue.id,
          );
          const closedUnits = close
            ? Number((close.details as { units: number }).units)
            : undefined;
          return {
            id: queue.id,
            arrivals: metrics.arrivals,
            completed: metrics.workCompleted,
            backlog: metrics.backlog,
            demand:
              closedUnits ??
              fixtureDemand ??
              (related.length
                ? metrics.arrivals + metrics.openingBacklog
                : null),
            availableWorkers: staffing.filter(
              ({ plannedMinutes }) => plannedMinutes > 0,
            ).length,
            plannedMinutes: staffing.reduce(
              (sum, row) => sum + row.plannedMinutes,
              0,
            ),
            capacity: staffing.some(({ targetUnits }) => targetUnits !== null)
              ? staffing.reduce((sum, row) => sum + (row.targetUnits ?? 0), 0)
              : null,
            reference: reference
              ? {
                  phase:
                    pulsePrototype.meridian.archetypes.find(
                      ({ name }) => name === reference.archetype,
                    )?.phase ?? null,
                  archetype: reference.archetype,
                  weeklyInflow: reference.weeklyInflow,
                  backlog: reference.backlog,
                  rate: reference.standardRate,
                }
              : null,
          };
        })
      : [];
  const dayAvailability = dayQueues.length
    ? workers.flatMap(({ id, name, teamId }) => {
        const { shifts, unavailable, time } = shiftsByWorker.get(id)!;
        if (!shifts.length && !unavailable.length && !time.length) return [];
        const productiveHours = time
          .filter((row) => data(row).category === "PRODUCTIVE")
          .reduce((sum, row) => sum + (Number(data(row).hours) || 0), 0);
        return [
          {
            id,
            name,
            teamId,
            ...buildShiftPacing({
              bounds: board,
              shifts,
              unavailable,
              productiveHours,
              output: [],
            }),
          },
        ];
      })
    : [];

  const entryDates = entries.map(
    ({ startsAt, endsAt, dueAt, details, ...entry }) => ({
      ...entry,
      startsAt: startsAt?.toISOString() ?? null,
      endsAt: endsAt?.toISOString() ?? null,
      dueAt: dueAt?.toISOString() ?? null,
      details: Object.fromEntries(
        Object.entries(details && typeof details === "object" ? details : {})
          .filter(
            ([key, value]) =>
              [
                "note",
                "defect",
                "severity",
                "rubric",
                "output",
                "cohort",
                "priority",
                "blocker",
                "originalStage",
                "sourceQueue",
                "provenance",
                "reviewNote",
                "reviewedAt",
                "origin",
                "lesson",
                "jobAid",
                "question",
                "author",
                "sources",
                "approvedBy",
                "completion",
                "withdrawal",
                "reviewer",
                "caseMode",
                "identifiers",
                "assessedAt",
                "assessedBy",
                "rejection",
                "snapshot",
              ].includes(key) && typeof value === "string",
          )
          .concat(
            Object.entries(
              details && typeof details === "object" && !Array.isArray(details)
                ? {
                    ...details,
                    ...(entry.kind === "WORK"
                      ? batchProgress(entry.status, details)
                      : {}),
                  }
                : {},
            )
              .filter(
                ([key, value]) =>
                  [
                    "units",
                    "closeRevision",
                    "remaining",
                    "cases",
                    "failedCases",
                    "volume",
                    "version",
                    "planVersion",
                  ].includes(key) && typeof value === "number",
              )
              .map(([key, value]) => [key, String(value)]),
          ),
      ) as Record<string, string>,
    }),
  );
  // Engagement plan (account-wide): latest published version, else the demo baseline.
  const publishedPlan = (
    await client.pulseFrontlineEntry.findMany({
      where: { ...account, demoRun: run, kind: "PLAN", status: "PUBLISHED" },
      select: { details: true },
    })
  )
    .map((row) => ({
      details: row.details,
      version: Number((row.details as Record<string, unknown>).version) || 1,
    }))
    .sort((a, b) => b.version - a.version)
    .at(0);
  const planDetails = (publishedPlan?.details ?? {}) as Record<string, unknown>;
  const plan = publishedPlan
    ? {
        version: Number(planDetails.version) || 1,
        volume: Number(planDetails.volume) || 0,
        rate: Number(planDetails.rate) || 10,
        author: String(planDetails.author ?? ""),
      }
    : scene
      ? {
          version: 1,
          volume: 250,
          rate: scene.board.ratePerHour,
          author: "Operations lead",
        }
      : null;
  return {
    role: access.grant.role,
    accountName: access.account.name,
    plan,
    timezone: access.bpo.timezone,
    entries: entryDates,
    teams,
    queues,
    workers: workers.map((worker) => ({
      ...worker,
      lead: scene
        ? pulsePrototype.meridian.seniorOperators.some(
            ({ id }) => id === worker.externalId,
          )
        : null,
    })),
    certifications,
    evidence,
    metrics: boardMetrics,
    queuePerformance,
    personalDay,
    dayQueues,
    dayAvailability,
    qualityByWorker: workers.map((worker) => ({
      workerId: worker.id,
      pass: pass(worker.id),
    })),
  };
}
