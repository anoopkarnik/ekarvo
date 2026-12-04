import {
  PULSE_DEMO_DATA_VERSION,
  prototypeAccountId,
  prototypeQueueId,
  prototypeTeamId,
  prototypeWorkerId,
  pulsePrototype,
} from "@workspace/database/pulse-prototype";
import type { Prisma } from "@workspace/database/prisma";

type FixtureScope = {
  organizationId: string;
  accountId: string;
  demoDataVersion: string | null;
  demoScene: string | null;
  demoRun: number;
};

const fixtureWorkState: Record<string, string> = {
  queued: "QUEUED",
  assigned: "ASSIGNED",
  in_progress: "IN_PROGRESS",
  completed: "AWAITING_QA",
  closed: "CLOSED",
  rework: "REWORK",
  escalated: "ESCALATED",
  returned: "QUEUED",
};
const fixtureSteps: Record<string, string> = {
  "Live Certified": "CLEARED",
  "Classroom Training": "TRAINING",
  "Supervised Nesting": "TRAINING",
};
const fixtureStamp = (date: string, minutes: number) =>
  new Date(Date.parse(`${date}T09:00:00+05:30`) + minutes * 60_000);
const castJson = (value: object): Prisma.JsonObject =>
  JSON.parse(JSON.stringify(value));

export function frontlineDemoScene({
  organizationId,
  accountId,
  demoDataVersion,
  demoScene,
}: Omit<FixtureScope, "demoRun">) {
  const meridian = "meridian";
  if (
    demoDataVersion !== PULSE_DEMO_DATA_VERSION ||
    accountId !== prototypeAccountId(organizationId, meridian)
  )
    return null;
  const sceneKey =
    demoScene && Object.hasOwn(pulsePrototype.scenes, demoScene)
      ? (demoScene as keyof typeof pulsePrototype.scenes)
      : "reset-baseline";
  return pulsePrototype.scenes[sceneKey];
}

export function demoFrontlineEntries(scope: FixtureScope) {
  const meridian = "meridian";
  const { organizationId, accountId, demoRun } = scope;
  const scene = frontlineDemoScene(scope);
  if (!scene) return [];
  const validQueues = new Map(
    pulsePrototype.meridian.queues.map((q) => [q.id, q]),
  );
  const teamsByWorker = new Map<string, string>([
    ...pulsePrototype.meridian.operators.map(
      ({ id, supervisorId }) => [id, supervisorId] as const,
    ),
    ...pulsePrototype.meridian.seniorOperators.map(
      ({ id }) => [id, id] as const,
    ),
  ]);
  const teamForQueue = (queue: string) =>
    pulsePrototype.meridian.operators.find((person) => person.queueId === queue)
      ?.supervisorId;
  const rowId = (kind: string, id: string) =>
    `${accountId}:scene:${demoRun}:${kind}:${id}`;
  const make = (
    kind: string,
    id: string,
    operatingDate: string,
    row: {
      status: string;
      subject: string;
      teamKey: string;
      details: object;
      workerKey?: string;
      workTypeKey?: string;
      startsAt?: Date;
      endsAt?: Date;
      dueAt?: Date;
      sourceId?: string;
      revision?: number;
    },
  ) => ({
    id: rowId(kind, id),
    kind,
    operatingDate,
    status: row.status,
    subject: row.subject,
    teamId: prototypeTeamId(organizationId, meridian, row.teamKey),
    workerId: row.workerKey
      ? prototypeWorkerId(organizationId, meridian, row.workerKey)
      : null,
    workTypeId: row.workTypeKey
      ? prototypeQueueId(organizationId, meridian, row.workTypeKey)
      : null,
    startsAt: row.startsAt ?? null,
    endsAt: row.endsAt ?? null,
    dueAt: row.dueAt ?? null,
    sourceId: row.sourceId ?? null,
    revision: row.revision ?? 1,
    details: castJson({ ...row.details, provenance: "synthetic-demo-scene" }),
  });
  const shifts = scene.board.blocks.flatMap((block) => {
    const teamKey = teamsByWorker.get(block.person),
      queue = validQueues.get(block.queue);
    if (block.status !== "active" || !teamKey || !queue) return [];
    return [
      make("SHIFT", block.id, scene.board.date, {
        status: "PUBLISHED",
        teamKey,
        workerKey: block.person,
        workTypeKey: block.queue,
        subject: queue.name,
        startsAt: fixtureStamp(scene.board.date, block.from),
        endsAt: fixtureStamp(scene.board.date, block.to),
        details: {},
      }),
    ];
  });
  const work = scene.workItems.flatMap((item) => {
    const queue = validQueues.get(item.queue),
      person = item.person ?? item.lastPerson;
    if (
      item.account !== meridian ||
      !queue ||
      (person && !teamsByWorker.has(person))
    )
      return [];
    const teamKey = person
      ? teamsByWorker.get(person)!
      : teamForQueue(item.queue);
    const status = fixtureWorkState[item.status];
    if (!teamKey || !status) return [];
    const assignment = scene.assignments.find(
      ({ id }) => id === item.assignment,
    );
    const actual = scene.actuals
      .filter(({ workItem }) => workItem === item.id)
      .at(-1);
    return [
      make("WORK", item.id, item.date, {
        status,
        teamKey,
        workerKey: person,
        workTypeKey: item.queue,
        subject: item.identifiers?.join(", ") || item.id,
        revision: item.version,
        dueAt: fixtureStamp(item.due, 480),
        startsAt: assignment
          ? fixtureStamp(assignment.date, assignment.from)
          : undefined,
        endsAt: assignment
          ? fixtureStamp(assignment.date, assignment.to)
          : undefined,
        details: {
          note: item.reason,
          arrivedAt: fixtureStamp(item.date, 0).toISOString(),
          priority: item.priority.toUpperCase(),
          complexity: 1,
          reworked: Boolean(item.reworkCount),
          rubric: item.qaRubric,
          output: actual?.note,
          completedAt:
            status === "CLOSED" || status === "AWAITING_QA"
              ? fixtureStamp(actual?.date ?? item.date, 480).toISOString()
              : undefined,
          identifiers: item.identifiers,
          units: item.units,
          remaining: item.remaining,
          acceptedUnits: item.qaSummary?.acceptedUnits ?? item.acceptedUnits,
          pendingUnits: item.qaSummary?.pendingQaUnits,
          reworkUnits:
            item.qaSummary?.reworkAttemptUnits ?? item.reworkAttemptUnits,
        },
      }),
    ];
  });
  const qa = scene.audits.flatMap((record) => {
    const item = scene.workItems.find(
      ({ id, account }) => id === record.workItem && account === meridian,
    );
    const teamKey = teamsByWorker.get(record.person);
    if (!item || !teamKey || !validQueues.has(record.queue)) return [];
    return [
      make("QA", record.id, item.date, {
        status: record.passed ? "PASSED" : "FAILED",
        teamKey,
        workerKey: record.person,
        workTypeKey: record.queue,
        subject: item.identifiers?.join(", ") || item.id,
        sourceId: rowId("WORK", item.id),
        details: {
          defect: record.reason,
          severity: record.severity.toUpperCase(),
          rubric: record.rubric,
          observedAt: record.recordedAt,
        },
      }),
    ];
  });
  const coaching = scene.coaching.flatMap((record) => {
    const teamKey = teamsByWorker.get(record.person);
    if (
      record.account !== meridian ||
      !teamKey ||
      !validQueues.has(record.queue)
    )
      return [];
    const finding = qa.find(({ id }) => id === rowId("QA", record.source));
    if (!finding) return [];
    return [
      make("COACHING", record.id, record.due, {
        status: "PLANNED",
        teamKey,
        workerKey: record.person,
        workTypeKey: record.queue,
        subject: finding.subject,
        sourceId: finding.id,
        revision: record.version,
        details: { note: record.reason, rubric: record.sourceEvidence.rubric },
      }),
    ];
  });
  const leaves = scene.leaveRequests.flatMap((record) => {
    const teamKey = teamsByWorker.get(record.person);
    if (record.account !== meridian || !teamKey) return [];
    return [
      make("LEAVE", record.id, record.date, {
        status: record.status.toUpperCase(),
        teamKey,
        workerKey: record.person,
        subject: record.kind.toUpperCase(),
        sourceId: record.id,
        revision: record.version,
        startsAt: fixtureStamp(record.date, record.from),
        endsAt: fixtureStamp(record.date, record.to),
        details: { note: record.reason, requestedBy: "prototype-operator" },
      }),
    ];
  });
  // Board absences displace scheduled minutes but are not leave requests.
  const absences = scene.board.absence.flatMap((record, index) => {
    const teamKey = teamsByWorker.get(record.person);
    if (!teamKey) return [];
    return [
      make("LEAVE", `ABS-${index + 1}`, scene.board.date, {
        status: "APPROVED",
        teamKey,
        workerKey: record.person,
        subject: "PTO",
        startsAt: fixtureStamp(scene.board.date, record.from),
        endsAt: fixtureStamp(scene.board.date, record.to),
        details: { note: record.type, origin: "schedule" },
      }),
    ];
  });
  const candidates = pulsePrototype.onboarding.flatMap((candidate) => {
    const queue = validQueues.get(
      candidate.queueId === "q-claims-fu"
        ? candidate.queue === "Claims intake"
          ? "q3"
          : "q1"
        : candidate.queueId,
    );
    const teamKey = queue && teamForQueue(queue.id);
    if (!queue || !teamKey || candidate.account !== meridian) return [];
    return [
      make("CANDIDATE", candidate.id, candidate.targetStart, {
        status: fixtureSteps[candidate.stage] ?? "SCREENING",
        teamKey,
        workTypeKey: queue.id,
        subject: candidate.name,
        revision: candidate.version,
        details: {
          cohort: candidate.cohort,
          note: candidate.blocker,
          originalStage: candidate.stage,
          sourceQueue: candidate.queue,
          ...("assessedAt" in candidate
            ? {
                assessedAt: candidate.assessedAt,
                assessedBy: candidate.assessedBy,
              }
            : {}),
        },
      }),
    ];
  });
  return [
    ...shifts,
    ...work,
    ...qa,
    ...coaching,
    ...leaves,
    ...absences,
    ...candidates,
  ];
}

export function demoFrontlineObservations(
  entries: ReturnType<typeof demoFrontlineEntries>,
) {
  const created = entries.filter(
    ({ kind }) => kind === "WORK" || kind === "QA",
  );
  return created.map((entry) => ({
    id: entry.id,
    kind: entry.kind === "WORK" ? "WORK_ITEM" : "QA",
    source: "pulse-prototype-scene",
    occurredAt:
      entry.kind === "WORK"
        ? new Date(String(entry.details.arrivedAt))
        : new Date(String(entry.details.observedAt)),
    externalId: entry.id,
    workerId: entry.workerId,
    teamId: entry.teamId,
    payload:
      entry.kind === "WORK"
        ? {
            ...entry.details,
            workTypeId: entry.workTypeId,
            dueAt: entry.dueAt?.toISOString(),
            firstPass: entry.details.completedAt
              ? !entry.details.reworked
              : undefined,
          }
        : {
            ...entry.details,
            workItemId: entry.sourceId,
            passed: entry.status === "PASSED",
            sopVersion: entry.details.rubric,
          },
  }));
}
