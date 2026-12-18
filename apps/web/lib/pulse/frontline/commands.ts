import { createHash } from "node:crypto";
import type { PulseFrontlineEntry } from "@workspace/database/prisma";
import { z } from "zod";
import { json, serial, type Tx } from "../access";
import { parseCsv } from "../csv";
import { data } from "../metrics";
import { id } from "../schemas";
import type { DeadlinePolicy, ServiceCalendar } from "../operating-deadlines";
import {
  resolveDefaultPolicy,
  resolveScopedAttribute,
  resolveWorkCommitment,
} from "../operating-policy";
import {
  readAttributeVersions,
  readPolicyVersions,
  serviceCalendarPolicy,
} from "../operating-policy-store";
import { isTransferredBlock } from "./transfer-dispatch";
import { allocationWindow } from "./schedule";
import { writeFrontlineEvidence } from "./evidence";
import { readRecoveryBoard } from "../recovery-board";
import { previewCoverage } from "../recovery-preview";
import { commitmentInput, validateCommitment } from "../service-commitments";
import { checkServiceScenario } from "../prototype-views";
import { executivePreset } from "../leadership";
import { demoFrontlineEntries } from "./demo";
import type { FrontlineChangeInput } from "./input";
import {
  badRequest,
  conflict,
  currentRunSource,
  forbidden,
  frontlineScope,
  timestampOnBoard,
} from "./scope";
import {
  entryInScope,
  entryTransition,
  intakeTotals,
  isOperationalLead,
  managesTeam,
  overlaps,
  batchProgress,
  shiftWindow,
} from "./state";

type Context = Awaited<ReturnType<typeof frontlineScope>> & {
  tx: Tx;
  actor: string;
  eventAt: Date;
};
type Input = FrontlineChangeInput;
type Details = Record<string, unknown>;
const required = (value: string | undefined, label: string) =>
  value || badRequest(`${label} is required.`);
const detailsOf = (entry: PulseFrontlineEntry) => entry.details as Details;
const asText = (value: unknown) =>
  typeof value === "string" ? value : undefined;
const sameDay = (
  date: string,
  context: Context,
  input: Input,
  fullDay = false,
  allowOvernight = false,
) => {
  try {
    if (fullDay && !input.from && !input.through)
      return shiftWindow(date, "00:00", "24:00", context.access.bpo.timezone);
    return shiftWindow(
      date,
      required(input.from, "Start time"),
      required(input.through, "End time"),
      context.access.bpo.timezone,
      allowOvernight,
    );
  } catch (err) {
    badRequest(err instanceof Error ? err.message : "Enter a valid interval.");
  }
};

async function validTeam(ctx: Context, teamId: string) {
  const team = await ctx.tx.pulseTeam.findFirst({
    where: { ...ctx.account, id: teamId },
  });
  if (
    !team ||
    (ctx.access.grant.role === "TEAM_LEAD" &&
      !ctx.access.grant.teamIds.includes(team.id))
  )
    forbidden();
  return team;
}
async function validQueue(ctx: Context, workTypeId: string, teamId: string) {
  const [queue, team, grants] = await Promise.all([
    ctx.tx.pulseWorkType.findFirst({
      where: { ...ctx.account, id: workTypeId },
    }),
    validTeam(ctx, teamId),
    ctx.tx.pulseQueueTeam.findMany({
      where: { ...ctx.account, workTypeId },
      select: { teamId: true },
    }),
  ]);
  if (!queue) forbidden();
  if (
    grants.length
      ? !grants.some((grant) => grant.teamId === teamId)
      : team.processId !== queue.processId
  ) {
    badRequest("This queue is not available to the selected team.");
  }
  return queue;
}
async function validWorker(ctx: Context, workerId: string, teamId?: string) {
  if (ctx.operator && workerId !== ctx.access.grant.workerId) forbidden();
  const worker = await ctx.tx.pulseWorker.findFirst({
    where: {
      ...ctx.account,
      id: workerId,
      active: true,
      ...(teamId ? { teamId } : {}),
    },
  });
  if (!worker) forbidden();
  await validTeam(ctx, worker.teamId);
  return worker;
}
async function ensureNoOverlap(
  ctx: Context,
  workerId: string,
  window: { start: Date; end: Date },
  kind: string,
  statuses: string[],
  except?: string,
) {
  const collision = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      workerId,
      kind,
      status: { in: statuses },
      ...(except ? { id: { not: except } } : {}),
      startsAt: { lt: window.end },
      endsAt: { gt: window.start },
    },
    select: { id: true },
  });
  if (collision)
    conflict(
      `This interval overlaps an existing ${kind.toLocaleLowerCase("en-US")} entry.`,
    );
  const seeded = await fixtureEntries(ctx, kind, workerId);
  if (
    seeded.some(
      (row) =>
        row.id !== except &&
        statuses.includes(row.status) &&
        row.startsAt &&
        row.endsAt &&
        overlaps(window, { start: row.startsAt, end: row.endsAt }),
    )
  )
    conflict(
      `This interval overlaps an existing ${kind.toLocaleLowerCase("en-US")} entry.`,
    );
}

function fixtures(ctx: Context) {
  return demoFrontlineEntries({ ...ctx.account, ...ctx.access.bpo }).filter(
    (row) => entryInScope(row, ctx.access.grant),
  );
}
async function fixtureEntries(ctx: Context, kind: string, workerId: string) {
  const candidates = fixtures(ctx).filter(
    (row) => row.kind === kind && row.workerId === workerId,
  );
  if (!candidates.length) return candidates;
  const materialized = new Set(
    (
      await ctx.tx.pulseFrontlineEntry.findMany({
        where: {
          ...ctx.account,
          demoRun: ctx.run,
          id: { in: candidates.map(({ id }) => id) },
        },
        select: { id: true },
      })
    ).map(({ id }) => id),
  );
  return candidates.filter(({ id }) => !materialized.has(id));
}

function persist(
  ctx: Context,
  entry: {
    kind: string;
    status: string;
    operatingDate: string;
    teamId: string;
    subject: string;
    details: Details;
    workerId?: string | null;
    workTypeId?: string | null;
    sourceId?: string;
    startsAt?: Date;
    endsAt?: Date;
    dueAt?: Date;
  },
) {
  return ctx.tx.pulseFrontlineEntry.create({
    data: {
      ...ctx.account,
      demoRun: ctx.run,
      ...entry,
      details: json(entry.details),
    },
  });
}

async function workEvidence(
  ctx: Context,
  item: PulseFrontlineEntry,
  event?: "ASSIGNED" | "STARTED" | "COMPLETED" | "REOPENED",
) {
  const details = detailsOf(item);
  const arrived = new Date(required(asText(details.arrivedAt), "Arrival date"));
  const completedAt = asText(details.completedAt);
  const record = await writeFrontlineEvidence(
    ctx.tx,
    ctx.account,
    ctx.run,
    ctx.actor,
    "WORK_ITEM",
    item.id,
    arrived,
    item.teamId,
    item.workerId,
    {
      workTypeId: item.workTypeId,
      arrivedAt: arrived.toISOString(),
      dueAt: item.dueAt?.toISOString(),
      firstPass: completedAt ? !details.reworked : undefined,
      completedAt,
      complexity: details.complexity,
      sopVersion: details.rubric ?? "1",
    },
  );
  if (event)
    await writeFrontlineEvidence(
      ctx.tx,
      ctx.account,
      ctx.run,
      ctx.actor,
      "WORK_EVENT",
      `${item.id}:${item.revision}`,
      ctx.eventAt,
      item.teamId,
      item.workerId,
      { workItemId: record.id, event, transferId: asText(details.transferId) },
    );
  return record.id;
}

type WorkInput = Pick<Input, "teamId" | "workTypeId" | "identifiers" | "caseMode" |
  "units" | "subject" | "operatingDate" | "dueDate" | "priority" | "note">;

async function createWork(
  ctx: Context,
  input: WorkInput,
  batch?: { policy?: DeadlinePolicy; priority: number },
) {
  const teamId = required(input.teamId, "Team");
  const queue = await validQueue(
    ctx,
    required(input.workTypeId, "Queue"),
    teamId,
  );
  const identifiers = (input.identifiers ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (
    input.caseMode === "CASE" &&
    (!input.units || identifiers.length !== input.units)
  )
    badRequest("Case-tracked batches need exactly one case ID per unit.");
  if (input.units !== undefined && input.units < 1)
    badRequest("Enter at least one batch unit.");
  const subject =
    input.subject ??
    `WI-${input.operatingDate}-${
      (await ctx.tx.pulseFrontlineEntry.count({
        where: { ...ctx.account, demoRun: ctx.run, kind: "WORK" },
      })) + 1
    }`;
  const existing = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "WORK",
      workTypeId: queue.id,
      subject: { equals: subject, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (existing)
    conflict("This work reference is already recorded for the selected queue.");
  const [versions, calendarVersions] = await Promise.all([
    readPolicyVersions(ctx.tx, ctx.account, queue, ctx.eventAt),
    readAttributeVersions(
      ctx.tx,
      ctx.account,
      queue,
      "service_calendar",
      serviceCalendarPolicy,
      ctx.eventAt,
    ),
  ]);
  const inherited = resolveDefaultPolicy(
    queue,
    versions,
    ctx.eventAt,
    ctx.account.accountId,
  );
  const serviceCalendar = resolveScopedAttribute<ServiceCalendar>(
    queue,
    calendarVersions as never,
    ctx.eventAt,
    ctx.account.accountId,
  )?.value;
  const legacyExplicitDate = input.dueDate
    ? shiftWindow(input.dueDate, "09:00", "17:00", ctx.access.bpo.timezone).end
    : undefined;
  const exception = batch?.policy ?? (legacyExplicitDate && inherited.version
    ? { kind: "absolute" as const, dueAt: legacyExplicitDate.toISOString() }
    : undefined);
  const commitment = legacyExplicitDate && !inherited.version
    ? null
    : resolveWorkCommitment(inherited, ctx.eventAt, exception, serviceCalendar);
  const item = await persist(ctx, {
    kind: "WORK",
    status: "QUEUED",
    operatingDate: input.operatingDate,
    teamId,
    workTypeId: queue.id,
    subject,
    dueAt: commitment
      ? commitment.deadline.kind === "known" ? new Date(commitment.deadline.dueAt) : undefined
      : legacyExplicitDate,
    details: {
      arrivedAt: ctx.eventAt.toISOString(),
      priority: input.priority ?? "NORMAL",
      complexity: queue.complexity,
      note: input.note ?? "",
      ...(commitment ? { operatingCommitment: commitment } : {}),
      ...(batch ? { operatingPriority: batch.priority } : {}),
      ...(input.units
        ? {
            units: input.units,
            remaining: input.units,
            caseMode: input.caseMode ?? "BATCH",
            identifiers: identifiers.join(", "),
          }
        : {}),
    },
  });
  await workEvidence(ctx, item);
  return item.id;
}

export function createOperatingBatch(
  context: Awaited<ReturnType<typeof frontlineScope>> & Pick<Context, "tx" | "actor" | "eventAt">,
  input: { teamId: string; queueId: string; subject: string; operatingDate: string;
    units: number; priority: number; reason: string; policy?: DeadlinePolicy },
) {
  if (!isOperationalLead(context.access.grant.role)) forbidden();
  return createWork(context, {
    teamId: input.teamId,
    workTypeId: input.queueId,
    subject: input.subject,
    operatingDate: input.operatingDate,
    units: input.units,
    caseMode: "BATCH",
    priority: input.priority >= 80 ? "CRITICAL" : input.priority >= 60 ? "HIGH" : "NORMAL",
    note: input.reason,
  }, { policy: input.policy, priority: input.priority });
}

async function createShift(ctx: Context, input: Input) {
  if (!isOperationalLead(ctx.access.grant.role)) forbidden();
  const worker = await validWorker(ctx, required(input.workerId, "Worker"));
  const queue = await validQueue(
    ctx,
    required(input.workTypeId, "Queue"),
    worker.teamId,
  );
  const window = sameDay(input.operatingDate, ctx, input, false, true);
  await ensureNoOverlap(ctx, worker.id, window, "SHIFT", [
    "PUBLISHED",
    "DRAFT",
  ]);
  const result = await persist(ctx, {
    kind: "SHIFT",
    status: "DRAFT",
    operatingDate: input.operatingDate,
    workerId: worker.id,
    teamId: worker.teamId,
    workTypeId: queue.id,
    subject: queue.name,
    startsAt: window.start,
    endsAt: window.end,
    details: { note: input.note ?? "" },
  });
  return result.id;
}

async function requestLeave(ctx: Context, input: Input) {
  const worker = await validWorker(
    ctx,
    ctx.operator
      ? ctx.access.grant.workerId!
      : required(input.workerId, "Worker"),
  );
  const window = sameDay(input.operatingDate, ctx, input, true);
  await ensureNoOverlap(ctx, worker.id, window, "LEAVE", [
    "PENDING",
    "APPROVED",
  ]);
  const result = await persist(ctx, {
    kind: "LEAVE",
    status: "PENDING",
    operatingDate: input.operatingDate,
    workerId: worker.id,
    teamId: worker.teamId,
    subject: input.leaveType ?? "PTO",
    startsAt: window.start,
    endsAt: window.end,
    details: { note: required(input.note, "Reason"), requestedBy: ctx.actor },
  });
  return result.id;
}

async function activeQueueClose(
  ctx: Context,
  queueId: string,
  operatingDate: string,
) {
  return ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "QUEUE_CLOSE",
      workTypeId: queueId,
      operatingDate,
      status: "CLOSED",
    },
  });
}

async function recordIntake(ctx: Context, input: Input) {
  if (!ctx.operator) forbidden();
  const worker = await validWorker(ctx, ctx.access.grant.workerId!);
  const queue = await validQueue(
    ctx,
    required(input.workTypeId, "Queue"),
    worker.teamId,
  );
  const subject = required(input.subject, "Receipt reference");
  const status = input.action === "saveIntakeDraft" ? "DRAFT" : "PENDING";
  const details = {
    units: input.units,
    note: input.note ?? "",
    requestedBy: ctx.actor,
  };
  if (await activeQueueClose(ctx, queue.id, input.operatingDate))
    conflict("This queue is already closed for the selected operating day.");
  const prior = input.entryId ? await findEntry(ctx, input.entryId) : null;
  if (prior) {
    if (
      prior.kind !== "INTAKE" ||
      !entryTransition(prior, "recordIntake", ctx.access.grant) ||
      detailsOf(prior).requestedBy !== ctx.actor
    )
      forbidden();
    if (
      prior.revision !== input.revision ||
      prior.operatingDate !== input.operatingDate
    )
      conflict("This record changed. Refresh and retry.");
  }
  const existing = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "INTAKE",
      subject: { equals: subject, mode: "insensitive" },
      ...(prior ? { id: { not: prior.id } } : {}),
    },
    select: { id: true },
  });
  if (existing) conflict("This receipt reference is already recorded.");
  if (!prior)
    return (
      await persist(ctx, {
        kind: "INTAKE",
        status,
        operatingDate: input.operatingDate,
        teamId: worker.teamId,
        workerId: worker.id,
        workTypeId: queue.id,
        subject,
        details,
      })
    ).id;
  const changed = await ctx.tx.pulseFrontlineEntry.updateMany({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      id: prior.id,
      revision: prior.revision,
    },
    data: {
      status,
      subject,
      workTypeId: queue.id,
      details: json({ ...detailsOf(prior), ...details }),
      revision: { increment: 1 },
    },
  });
  if (changed.count !== 1) conflict("This record changed. Refresh and retry.");
  return prior.id;
}

async function closeQueue(ctx: Context, input: Input) {
  if (!isOperationalLead(ctx.access.grant.role)) forbidden();
  const queue = await validQueue(
    ctx,
    required(input.workTypeId, "Queue"),
    required(input.teamId, "Team"),
  );
  const where = {
    ...ctx.account,
    demoRun: ctx.run,
    workTypeId: queue.id,
    operatingDate: input.operatingDate,
  };
  const [prior, receipts] = await Promise.all([
    activeQueueClose(ctx, queue.id, input.operatingDate),
    ctx.tx.pulseFrontlineEntry.findMany({
      where: { ...where, kind: "INTAKE" },
      select: { id: true, status: true, details: true },
    }),
  ]);
  const { approvedUnits, unresolved } = intakeTotals(receipts);
  if (unresolved) badRequest("Review all receipts before closing this queue.");
  const amendment = input.action === "amendQueueClose";
  if (
    amendment &&
    (!prior || prior.id !== input.entryId || prior.revision !== input.revision)
  )
    conflict("This close changed. Refresh and retry.");
  if (!amendment && prior)
    conflict("This queue is already closed. Use an amendment.");
  if (input.action === "closeQueue" && !approvedUnits)
    badRequest("An explicit zero attestation is required for this queue.");
  if (input.action === "attestZero" && approvedUnits)
    badRequest("Approved receipts must be included in this close.");
  const note = required(input.note, "Sign-off reason");
  const units = amendment ? input.units! : approvedUnits;
  const closeRevision = prior ? Number(detailsOf(prior).closeRevision) + 1 : 1;
  if (prior) {
    const changed = await ctx.tx.pulseFrontlineEntry.updateMany({
      where: {
        ...where,
        id: prior.id,
        status: "CLOSED",
        revision: prior.revision,
      },
      data: { status: "REPLACED", revision: { increment: 1 } },
    });
    if (changed.count !== 1) conflict("This close changed. Refresh and retry.");
  }
  return (
    await persist(ctx, {
      kind: "QUEUE_CLOSE",
      status: "CLOSED",
      operatingDate: input.operatingDate,
      teamId: input.teamId!,
      workTypeId: queue.id,
      subject: queue.name,
      sourceId: prior?.id,
      details: {
        units,
        closeRevision,
        receiptIds: receipts
          .filter(({ status }) => status === "APPROVED")
          .map(({ id }) => id),
        approvedUnits,
        note,
        signedBy: ctx.actor,
        zeroAttested: input.action === "attestZero",
      },
    })
  ).id;
}

async function createHandover(ctx: Context, input: Input) {
  const teamId = required(input.teamId, "Team");
  await validTeam(ctx, teamId);
  const note = required(input.note, "Handoff note");
  // A batch handoff names its batch; each batch keeps one planned handoff.
  if (
    input.subject &&
    (await ctx.tx.pulseFrontlineEntry.findFirst({
      where: {
        ...ctx.account,
        demoRun: ctx.run,
        kind: "HANDOVER",
        subject: input.subject,
      },
      select: { id: true },
    }))
  )
    conflict("This batch already has a planned handoff.");
  const entry = await persist(ctx, {
    kind: "HANDOVER",
    status: "OPEN",
    operatingDate: input.operatingDate,
    teamId,
    subject: input.subject ?? "Shift handoff",
    details: { note, ownerId: ctx.actor },
  });
  await writeFrontlineEvidence(
    ctx.tx,
    ctx.account,
    ctx.run,
    ctx.actor,
    "HANDOVER",
    entry.id,
    ctx.eventAt,
    teamId,
    null,
    { note, ownerId: ctx.actor, status: "OPEN" },
  );
  return entry.id;
}

async function findEntry(ctx: Context, id: string) {
  const row = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: { ...ctx.account, demoRun: ctx.run, id },
  });
  if (row) {
    if (!entryInScope(row, ctx.access.grant)) forbidden();
    return row;
  }
  const fixture = fixtures(ctx).find((entry) => entry.id === id);
  if (!fixture) forbidden();
  const recordedAt = asText(fixture.details.observedAt);
  return ctx.tx.pulseFrontlineEntry.create({
    data: {
      ...ctx.account,
      ...fixture,
      demoRun: ctx.run,
      details: json(fixture.details),
      createdAt: recordedAt
        ? new Date(recordedAt)
        : timestampOnBoard(fixture.operatingDate, ctx.access.bpo.timezone),
    },
  });
}

async function createCoaching(ctx: Context, input: Input) {
  const finding = await findEntry(ctx, required(input.sourceId, "QA finding"));
  if (finding.kind !== "QA" || finding.status !== "FAILED" || !finding.workerId)
    badRequest("Select a failed QA review.");
  const prior = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "COACHING",
      sourceId: finding.id,
    },
    select: { id: true },
  });
  if (prior) conflict("Coaching already exists for this review.");
  const note = required(input.note, "Coaching objective");
  const entry = await persist(ctx, {
    kind: "COACHING",
    status: "PLANNED",
    sourceId: finding.id,
    operatingDate: input.operatingDate,
    teamId: finding.teamId,
    workerId: finding.workerId,
    workTypeId: finding.workTypeId,
    subject: finding.subject,
    details: { note, ownerId: ctx.actor, rubric: detailsOf(finding).rubric },
  });
  await writeFrontlineEvidence(
    ctx.tx,
    ctx.account,
    ctx.run,
    ctx.actor,
    "COACHING",
    entry.id,
    ctx.eventAt,
    entry.teamId,
    entry.workerId,
    { note, ownerId: ctx.actor, hours: 0, status: "PLANNED" },
  );
  return entry.id;
}

/** Planning simulation decision (cross-training); changes no credential or roster. */
async function recordSimulation(ctx: Context, input: Input) {
  const role = ctx.access.grant.role;
  if (role !== "OPS_MANAGER" && role !== "COO_EXECUTIVE") forbidden();
  const decision = required(input.decision, "Decision");
  let simulation: {
    program: string;
    candidate: string;
    hours: number;
    label: string;
    summary: string;
    capacityUnits: number;
    cost: number;
    staff?: number;
    overtime?: number;
    donor?: "eligible" | "restricted";
    gap?: number;
    preset?: string;
  };
  try {
    simulation = z
      .object({
        program: z.enum([
          "training",
          "pilot",
          "quality",
          "service",
          "executive",
        ]),
        preset: z.string().max(80).optional(),
        candidate: id,
        hours: z.number().finite().min(0).max(100),
        label: id,
        summary: z.string().max(2_000),
        capacityUnits: z.number().finite(),
        cost: z.number().finite(),
        staff: z.number().int().min(0).max(8).optional(),
        overtime: z.number().min(0).max(5).optional(),
        donor: z.enum(["eligible", "restricted"]).optional(),
        gap: z.number().finite().optional(),
      })
      .parse(JSON.parse(required(input.payload, "Simulation")));
  } catch {
    badRequest("Choose an eligible learner and supervised learning time.");
  }
  if (simulation.program === "executive") {
    // Leadership portfolio decisions: one of the snapshot's studied presets.
    if (role !== "COO_EXECUTIVE") forbidden();
    const study = executivePreset(
      simulation.candidate,
      simulation.preset ?? "",
    );
    if (!study) badRequest("Choose one of the studied intervention options.");
    if (decision === "APPROVED" && !study.eligible)
      conflict("This intervention does not pass the policy check.");
    if (
      decision === "APPROVED" &&
      (await ctx.tx.pulseFrontlineEntry.findFirst({
        where: {
          ...ctx.account,
          demoRun: ctx.run,
          kind: "SIMULATION",
          status: "APPROVED",
          AND: [
            { details: { path: ["program"], equals: "executive" } },
            { details: { path: ["candidate"], equals: simulation.candidate } },
          ],
        },
        select: { id: true },
      }))
    )
      conflict("An intervention is already approved for this decision.");
  } else if (decision === "SAVED" && simulation.program !== "service")
    badRequest("Only service scenarios can be saved for comparison.");
  if (simulation.program === "service" && decision === "APPROVED") {
    const check = await checkServiceScenario(
      ctx.tx,
      { ...ctx.account, demoRun: ctx.run },
      ctx.access.bpo.demoDataVersion,
      {
        donor: simulation.donor ?? "eligible",
        staff: simulation.staff ?? 0,
        overtime: simulation.overtime ?? 0,
      },
    );
    if (!check.eligible)
      conflict(
        "This scenario is no longer eligible. Refresh and review the limits.",
      );
  }
  if (
    decision === "APPROVED" &&
    simulation.program !== "service" &&
    simulation.program !== "executive" &&
    (await ctx.tx.pulseFrontlineEntry.findFirst({
      where: {
        ...ctx.account,
        demoRun: ctx.run,
        kind: "SIMULATION",
        status: "APPROVED",
        details: { path: ["program"], equals: simulation.program },
        // Quality actions are unique per action; other programs per program.
        ...(simulation.program === "quality"
          ? { subject: simulation.label }
          : {}),
      },
      select: { id: true },
    }))
  )
    conflict(
      simulation.program === "training"
        ? "A training simulation has already been approved for this account and planning week."
        : simulation.program === "quality"
          ? "This quality action is already approved for this account and planning week."
          : "A pilot simulation has already been approved for this account and planning week.",
    );
  const team = await ctx.tx.pulseTeam.findFirst({
    where: ctx.account,
    select: { id: true },
    orderBy: { name: "asc" },
  });
  if (!team) badRequest("No team is available for this account.");
  const entry = await persist(ctx, {
    kind: "SIMULATION",
    status: decision,
    operatingDate: input.operatingDate,
    teamId: team.id,
    subject: simulation.label,
    details: { ...simulation, decidedBy: ctx.actor, role },
  });
  return entry.id;
}

/** Versioned service target snapshot for one queue and service date. */
async function saveCommitment(ctx: Context, input: Input) {
  if (!isOperationalLead(ctx.access.grant.role)) forbidden();
  const queue = await ctx.tx.pulseWorkType.findFirst({
    where: { ...ctx.account, id: required(input.workTypeId, "Delivery queue") },
    select: { id: true },
  });
  if (!queue) forbidden();
  let snapshot: ReturnType<typeof validateCommitment>;
  try {
    snapshot = validateCommitment(
      commitmentInput.parse(
        JSON.parse(required(input.payload, "Service target")),
      ),
    );
  } catch (err) {
    badRequest(
      err instanceof z.ZodError
        ? (err.issues[0]?.message ?? "Invalid service target.")
        : err instanceof Error
          ? err.message
          : "Invalid service target.",
    );
  }
  const prior = (
    await ctx.tx.pulseFrontlineEntry.findMany({
      where: {
        ...ctx.account,
        demoRun: ctx.run,
        kind: "SERVICE_TARGET",
        workTypeId: queue.id,
        operatingDate: snapshot.date,
      },
      select: { details: true },
    })
  ).map(
    ({ details }) =>
      JSON.parse(String((details as Details).snapshot)) as {
        version: number;
        asOf: string;
      },
  );
  const last = prior.sort((a, b) => a.version - b.version).at(-1);
  if (last && Date.parse(snapshot.asOf) < Date.parse(last.asOf))
    badRequest("Invalid source timestamp before the previous snapshot.");
  const owner = await ctx.tx.pulseQueueTeam.findFirst({
    where: { ...ctx.account, workTypeId: queue.id },
    select: { teamId: true },
  });
  const team =
    owner?.teamId ??
    (
      await ctx.tx.pulseTeam.findFirst({
        where: ctx.account,
        select: { id: true },
      })
    )?.id;
  if (!team) badRequest("No team owns this queue.");
  const entry = await persist(ctx, {
    kind: "SERVICE_TARGET",
    status: "RECORDED",
    operatingDate: snapshot.date,
    teamId: team,
    workTypeId: queue.id,
    subject: snapshot.reference,
    details: {
      snapshot: JSON.stringify({
        ...snapshot,
        version: (last?.version ?? 0) + 1,
        recordedAt: new Date().toISOString(),
      }),
    },
  });
  return entry.id;
}

/** Latest published engagement plan version (the demo baseline is v1). */
async function planVersion(ctx: Context) {
  const plans = await ctx.tx.pulseFrontlineEntry.findMany({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "PLAN",
      status: "PUBLISHED",
    },
    select: { details: true },
  });
  return Math.max(
    1,
    ...plans.map(({ details }) => Number((details as Details).version) || 1),
  );
}

/** A lead's evidence-backed request to revise the published daily volume. */
async function submitChallenge(ctx: Context, input: Input) {
  const volume = input.volume;
  if (!volume) badRequest("Enter the revised volume in units per day.");
  const teamId =
    input.teamId ??
    ctx.access.grant.teamIds[0] ??
    (
      await ctx.tx.pulseTeam.findFirst({
        where: ctx.account,
        select: { id: true },
        orderBy: { name: "asc" },
      })
    )?.id;
  if (!teamId) badRequest("No team is available for this challenge.");
  await validTeam(ctx, teamId);
  const entry = await persist(ctx, {
    kind: "CHALLENGE",
    status: "OPEN",
    operatingDate: input.operatingDate,
    teamId,
    subject: `${volume}`,
    details: {
      volume,
      note: required(input.note, "Evidence or rationale"),
      planVersion: await planVersion(ctx),
      author: ctx.actor,
    },
  });
  return entry.id;
}

/** Intraday coverage transfer, rechecked against donor coverage when saved. */
async function approveTransfer(ctx: Context, input: Input) {
  let approved: {
    snapshot: string;
    workerId: string;
    donorId: string;
    recipientId: string;
    from: string;
    through: string;
    minimumCoverage: number;
  };
  try {
    approved = z
      .object({
        snapshot: z.string().regex(/^[a-f0-9]{64}$/),
        workerId: id,
        donorId: id,
        recipientId: id,
        from: z.string(),
        through: z.string(),
        minimumCoverage: z.number().int().min(0).max(10),
      })
      .parse(JSON.parse(required(input.payload, "Preview")));
  } catch {
    badRequest(
      "Generate and review a current transfer preview before approval.",
    );
  }
  if (
    approved.from !== input.from ||
    approved.through !== input.through ||
    approved.minimumCoverage !== (input.minimumCoverage ?? 1)
  )
    conflict(
      "The transfer parameters changed. Refresh the preview and confirm it again.",
    );
  const board = await readRecoveryBoard(
    ctx.actor,
    {
      ...ctx.account,
      operatingDate: input.operatingDate,
      donorId: approved.donorId,
      recipientId: approved.recipientId,
    },
    ctx.tx,
  );
  if (!board) badRequest("No connected shift is available for a transfer.");
  if (board.snapshot !== approved.snapshot)
    conflict(
      "The staffing, leave, assignments or queue evidence changed. Refresh the preview and confirm it again.",
    );
  const moveWindow = sameDay(input.operatingDate, ctx, input, false, true);
  const anchorMs = Date.parse(board.anchorStart);
  const from = Math.round((+moveWindow.start - anchorMs) / 60_000);
  const to = Math.round((+moveWindow.end - anchorMs) / 60_000);
  const preview = previewCoverage(board, {
    from,
    to,
    minimumCoverage: input.minimumCoverage ?? 1,
  });
  if (!preview?.selected)
    conflict(
      "No feasible move. Adjust the interval or donor coverage requirement.",
    );
  if (preview.selected !== approved.workerId)
    conflict(
      "The recommended person changed. Refresh the preview and confirm it again.",
    );
  const block = board.shifts.find(
    (shift) =>
      shift.workerId === preview.selected &&
      shift.queueId === board.donor.id &&
      shift.from <= from &&
      shift.to >= to &&
      shift.entryId,
  );
  if (!block?.entryId)
    conflict(
      "The selected person has no published donor block for this interval.",
    );
  const entry = await findEntry(ctx, block.entryId);
  if (entry.kind !== "SHIFT" || entry.status !== "PUBLISHED")
    conflict("This shift changed. Refresh and retry.");
  await reallocate(ctx, { ...input, workTypeId: board.recipient.id }, entry);
  const changed = await ctx.tx.pulseFrontlineEntry.updateMany({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      id: entry.id,
      revision: entry.revision,
    },
    data: {
      status: "REPLACED",
      details: json({
        ...detailsOf(entry),
        transfer: true,
        minimumCoverage: input.minimumCoverage ?? 1,
        snapshot: JSON.stringify({
          ...approved,
          from: input.from,
          through: input.through,
          minimumCoverage: input.minimumCoverage ?? 1,
          expected: preview.uncovered,
          donorName: board.donor.name,
          recipientName: board.recipient.name,
          workerName: board.people.find(
            (person) => person.id === approved.workerId,
          )?.name,
          approvedAt: new Date().toISOString(),
          approvedBy: ctx.actor,
          operatingDate: input.operatingDate,
          sourceBlockId: entry.id,
        }),
      }),
      revision: { increment: 1 },
    },
  });
  if (changed.count !== 1) conflict("This shift changed. Refresh and retry.");
  return entry.id;
}

/** Enterprise batch audit: reviewer effort and findings, not native QA coverage. */
async function recordAudit(ctx: Context, input: Input) {
  const worker = await validWorker(
    ctx,
    required(input.workerId, "Practitioner"),
  );
  if (ctx.access.grant.workerId === worker.id) forbidden();
  const workTypeId = required(input.workTypeId, "Work queue");
  const queue = await ctx.tx.pulseWorkType.findFirst({
    where: { ...ctx.account, id: workTypeId },
    select: { id: true },
  });
  if (!queue) forbidden();
  const window = sameDay(input.operatingDate, ctx, input, false, true);
  const passed = input.outcome === "PASS";
  const entry = await persist(ctx, {
    kind: "AUDIT",
    status: passed ? "PASSED" : "FAILED",
    operatingDate: input.operatingDate,
    teamId: worker.teamId,
    workerId: worker.id,
    workTypeId,
    subject: required(input.subject, "Work or external batch reference"),
    startsAt: window.start,
    endsAt: window.end,
    details: {
      cases: input.units,
      failedCases: input.failedCases ?? 0,
      rubric: required(input.rubric, "Rubric or SOP version"),
      ...(passed ? {} : { defect: input.defect, severity: input.severity }),
      reviewer: ctx.actor,
    },
  });
  return entry.id;
}

/** Draft one lesson per queue, rubric, finding and learner from failed reviews. */
async function draftLessons(ctx: Context, input: Input) {
  const findings = await ctx.tx.pulseFrontlineEntry.findMany({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: { in: ["QA", "AUDIT"] },
      status: "FAILED",
      workerId: { not: null },
      operatingDate: { lte: input.operatingDate },
    },
    orderBy: { createdAt: "asc" },
  });
  const lessons = await ctx.tx.pulseFrontlineEntry.findMany({
    where: { ...ctx.account, demoRun: ctx.run, kind: "LESSON" },
    select: { details: true },
  });
  const drafted = new Set(
    lessons.flatMap(({ details }) =>
      String((details as Details).sources ?? "").split(","),
    ),
  );
  const groups = new Map<string, typeof findings>();
  for (const finding of findings) {
    const detail = detailsOf(finding);
    if (
      drafted.has(finding.id) ||
      !entryInScope(finding, ctx.access.grant) ||
      typeof detail.rubric !== "string" ||
      typeof detail.defect !== "string"
    )
      continue;
    const key = JSON.stringify([
      finding.workTypeId,
      detail.rubric,
      detail.defect,
      finding.workerId,
    ]);
    groups.set(key, [...(groups.get(key) ?? []), finding]);
  }
  if (!groups.size) badRequest("No new failed reviews are ready for a lesson.");
  let first = "";
  for (const sources of groups.values()) {
    const source = sources[0]!;
    const { rubric, defect } = detailsOf(source) as {
      rubric: string;
      defect: string;
    };
    const queue = source.workTypeId
      ? await ctx.tx.pulseWorkType.findFirst({
          where: { ...ctx.account, id: source.workTypeId },
          select: { name: true },
        })
      : null;
    const queueName = queue?.name ?? "work queue";
    const entry = await persist(ctx, {
      kind: "LESSON",
      status: "DRAFT",
      sourceId: source.id,
      operatingDate: input.operatingDate,
      teamId: source.teamId,
      workerId: source.workerId,
      workTypeId: source.workTypeId,
      subject: defect,
      details: {
        rubric,
        defect,
        author: ctx.actor,
        sources: sources.map(({ id }) => id).join(","),
        lesson: `Review the recorded finding “${defect}”. Locate the corresponding check in ${rubric} and explain how it applies before releasing work.`,
        jobAid: `At the ${queueName} review step, open ${rubric}, perform the check related to “${defect}” and record the supporting evidence.`,
        question: `What evidence would show that the ${rubric} check for “${defect}” was completed on the next item?`,
      },
    });
    first ||= entry.id;
  }
  return first;
}

const candidateSchema = z.object({
  name: id,
  teamId: id,
  workTypeId: id,
  targetDate: z.iso.date(),
  cohort: id.optional(),
  prerequisites: z.string().max(4_000).optional(),
  stage: z
    .enum([
      "Background Verification",
      "Classroom Training",
      "Supervised Nesting",
    ])
    .optional(),
});
type Candidate = z.infer<typeof candidateSchema>;
async function storeCandidate(ctx: Context, candidate: Candidate) {
  await validQueue(ctx, candidate.workTypeId, candidate.teamId);
  const prior = await ctx.tx.pulseFrontlineEntry.findFirst({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      kind: "CANDIDATE",
      workTypeId: candidate.workTypeId,
      operatingDate: candidate.targetDate,
      subject: { equals: candidate.name, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (prior)
    conflict("A matching candidate is already in this queue and start date.");
  const stage = candidate.stage ?? "Background Verification";
  return persist(ctx, {
    kind: "CANDIDATE",
    status: stage === "Background Verification" ? "SCREENING" : "TRAINING",
    operatingDate: candidate.targetDate,
    teamId: candidate.teamId,
    workTypeId: candidate.workTypeId,
    subject: candidate.name,
    details: {
      cohort: candidate.cohort,
      note: candidate.prerequisites,
      originalStage: stage,
    },
  });
}
async function createCandidate(ctx: Context, input: Input) {
  const result = candidateSchema.safeParse({
    name: input.subject,
    teamId: input.teamId,
    workTypeId: input.workTypeId,
    targetDate: input.operatingDate,
    cohort: input.cohort,
    prerequisites: input.note,
    stage: input.stage === "Live Certified" ? undefined : input.stage,
  });
  if (!result.success)
    badRequest("Provide a name, team, queue and target start date.");
  return (await storeCandidate(ctx, result.data)).id;
}
async function importCandidates(ctx: Context, input: Input) {
  let rows: ReturnType<typeof parseCsv>;
  try {
    rows = parseCsv(required(input.csv, "CSV file"));
  } catch (err) {
    badRequest(err instanceof Error ? err.message : "Invalid candidate CSV.");
  }
  if (rows.length < 1 || rows.length > 100)
    badRequest("Upload between 1 and 100 candidate rows.");
  const candidates = rows.map((row, index) => {
    const parsed = candidateSchema.safeParse(row);
    if (!parsed.success)
      badRequest(
        `Check the name, team ID, queue ID and target date on row ${index + 2}.`,
      );
    return parsed.data;
  });
  const ids: string[] = [];
  for (const candidate of candidates)
    ids.push((await storeCandidate(ctx, candidate)).id);
  return ids[0]!;
}

async function assignment(
  ctx: Context,
  input: Input,
  entry: PulseFrontlineEntry,
) {
  const worker = await validWorker(
    ctx,
    required(input.workerId, "Worker"),
  );
  const queue = await validQueue(
    ctx,
    required(entry.workTypeId ?? undefined, "Queue"),
    entry.teamId,
  );
  const window = sameDay(input.operatingDate, ctx, input, false, true);
  const scope = { ...ctx.account, workerId: worker.id };
  const [shifts, observed, certifications] = await Promise.all([
    ctx.tx.pulseFrontlineEntry.findMany({
      where: {
        ...scope,
        demoRun: ctx.run,
        kind: "SHIFT",
        status: "PUBLISHED",
        operatingDate: input.operatingDate,
      },
      select: { startsAt: true, endsAt: true, workTypeId: true, workerId: true,
        kind: true, status: true, sourceId: true, teamId: true, operatingDate: true },
    }),
    ctx.tx.pulseRecord.findMany({
      where: {
        ...scope,
        ...currentRunSource(ctx.run),
        kind: "SHIFT",
        occurredAt: {
          lte: window.end,
          gte: new Date(+window.start - 86_400_000),
        },
      },
      select: {
        kind: true,
        payload: true,
        id: true,
        occurredAt: true,
        teamId: true,
        workerId: true,
      },
    }),
    queue.requiredSkill
      ? ctx.tx.pulseRecord.findMany({
          where: {
            ...scope,
            kind: "CERTIFICATION",
            occurredAt: { lte: window.start },
          },
          select: {
            kind: true,
            payload: true,
            id: true,
            occurredAt: true,
            teamId: true,
            workerId: true,
          },
        })
      : [],
  ]);
  if (
    queue.requiredSkill &&
    !certifications.some((record) => {
      const evidence = data(record);
      return (
        evidence.skill === queue.requiredSkill &&
        new Date(String(evidence.validUntil)) >= window.end
      );
    })
  )
    badRequest("The worker has no current certification for this queue.");
  await ensureNoOverlap(ctx, worker.id, window, "LEAVE", ["APPROVED"]);
  await ensureNoOverlap(
    ctx,
    worker.id,
    window,
    "WORK",
    ["ASSIGNED", "IN_PROGRESS"],
    entry.id,
  );
  // validWorker and validQueue separately enforce the lead's scope on both teams.
  const segment = shifts.find((shift) =>
    shift.sourceId && shift.teamId === worker.teamId && shift.workTypeId === queue.id &&
    shift.startsAt && shift.endsAt && shift.startsAt <= window.start && shift.endsAt >= window.end,
  );
  const parent = segment?.sourceId ? await ctx.tx.pulseFrontlineEntry.findFirst({
    where: { ...scope, demoRun: ctx.run, id: segment.sourceId },
  }) : null;
  const transferId = segment && isTransferredBlock(segment, parent) ? segment.sourceId : null;
  if (worker.teamId !== entry.teamId && !transferId) forbidden();
  const planned = [
    ...shifts,
    ...(await fixtureEntries(ctx, "SHIFT", worker.id)),
  ];
  const explicitCover = planned.some(
    (s) =>
      s.workTypeId === queue.id &&
      s.startsAt &&
      s.endsAt &&
      s.startsAt <= window.start &&
      s.endsAt >= window.end,
  );
  const observedCover =
    !planned.length &&
    observed.some((shift) => {
      const evidence = data(shift);
      return (
        evidence.status !== "REPLACED" &&
        (!evidence.workTypeId || evidence.workTypeId === queue.id) &&
        new Date(String(evidence.start)) <= window.start &&
        new Date(String(evidence.end)) >= window.end
      );
    });
  if (!explicitCover && !observedCover)
    badRequest("Publish a matching shift allocation before assigning work.");
  return {
    transferId,
    workerId: worker.id,
    startsAt: window.start,
    endsAt: window.end,
    operatingDate: input.operatingDate,
  };
}

async function reallocate(
  ctx: Context,
  input: Input,
  entry: PulseFrontlineEntry,
) {
  const workTypeId = required(input.workTypeId, "New queue");
  const queue = isOperationalLead(ctx.access.grant.role)
    ? await ctx.tx.pulseWorkType.findFirst({
        where: { ...ctx.account, id: workTypeId },
      })
    : await validQueue(ctx, workTypeId, entry.teamId);
  if (!queue) forbidden();
  if (!entry.startsAt || !entry.endsAt)
    badRequest("The published shift has no interval.");
  const window = allocationWindow(
    { start: entry.startsAt, end: entry.endsAt },
    entry.operatingDate,
    required(input.from, "Start time"),
    required(input.through, "End time"),
    ctx.access.bpo.timezone,
  );
  if (!window)
    badRequest("The new interval must fit inside the published shift.");
  if (!entry.workerId) forbidden();
  await ensureNoOverlap(ctx, entry.workerId, window, "LEAVE", ["APPROVED"]);
  await ensureNoOverlap(ctx, entry.workerId, window, "WORK", [
    "ASSIGNED",
    "IN_PROGRESS",
  ]);
  const intervals = [
    {
      startsAt: entry.startsAt,
      endsAt: window.start,
      workTypeId: entry.workTypeId,
      subject: entry.subject,
    },
    {
      startsAt: window.start,
      endsAt: window.end,
      workTypeId: queue.id,
      subject: queue.name,
    },
    {
      startsAt: window.end,
      endsAt: entry.endsAt,
      workTypeId: entry.workTypeId,
      subject: entry.subject,
    },
  ].filter(({ startsAt, endsAt }) => startsAt < endsAt);
  for (const segment of intervals) {
    const replacement = await persist(ctx, {
      ...segment,
      kind: "SHIFT",
      status: "PUBLISHED",
      operatingDate: entry.operatingDate,
      workerId: entry.workerId,
      teamId: entry.teamId,
      sourceId: entry.id,
      details: { ...detailsOf(entry), reallocated: true },
    });
    await writeShiftEvidence(ctx, replacement);
  }
  await writeShiftEvidence(ctx, entry, "REPLACED");
}

async function writeShiftEvidence(
  ctx: Context,
  entry: Pick<
    PulseFrontlineEntry,
    "id" | "teamId" | "workerId" | "workTypeId" | "startsAt" | "endsAt"
  >,
  status: "PUBLISHED" | "REPLACED" = "PUBLISHED",
) {
  if (!entry.startsAt || !entry.endsAt) return;
  await writeFrontlineEvidence(
    ctx.tx,
    ctx.account,
    ctx.run,
    ctx.actor,
    "SHIFT",
    entry.id,
    entry.startsAt,
    entry.teamId,
    entry.workerId,
    {
      start: entry.startsAt.toISOString(),
      end: entry.endsAt.toISOString(),
      hours:
        status === "REPLACED"
          ? 0
          : (+entry.endsAt - +entry.startsAt) / 3_600_000,
      workTypeId: entry.workTypeId ?? undefined,
      status,
    },
  );
}

async function changeEntry(ctx: Context, input: Input) {
  const entry = await findEntry(ctx, required(input.entryId, "Record"));
  if (input.revision !== entry.revision)
    conflict("This record changed. Refresh and retry.");
  let status = entryTransition(entry, input.action, ctx.access.grant);
  if (!status) forbidden();
  const old = detailsOf(entry);
  const extra: Details = { ...old };
  let fields: {
    workerId?: string | null;
    startsAt?: Date;
    endsAt?: Date;
    operatingDate?: string;
  } = {};
  let event: Parameters<typeof workEvidence>[2];
  if (entry.kind === "LESSON") {
    if (input.action === "approveLesson") {
      if (old.author === ctx.actor)
        badRequest("Another designated trainer must approve this lesson.");
      if (input.rubric !== old.rubric)
        badRequest(
          "Enter the current SOP reference after checking the procedure.",
        );
      extra.approvedBy = ctx.actor;
    } else if (input.action === "completeLesson") {
      extra.completion = required(input.note, "Completion evidence");
      extra.completedAt = ctx.eventAt.toISOString();
    } else {
      extra.withdrawal = required(input.note, "Withdrawal reason");
    }
  } else if (input.action === "assign") {
    const { transferId, ...allocation } = await assignment(ctx, input, entry);
    fields = allocation;
    if (transferId) extra.transferId = transferId;
    else delete extra.transferId;
    event = "ASSIGNED";
  } else if (input.action === "start") {
    extra.startedBy = ctx.actor;
    event = "STARTED";
  } else if (input.action === "complete") {
    if (input.operatingDate < entry.operatingDate)
      badRequest("The completion date cannot precede the assigned day.");
    extra.completedAt = ctx.eventAt.toISOString();
    extra.completedBy = ctx.actor;
    extra.output = required(input.note, "Completion evidence");
    event = "COMPLETED";
  } else if (input.action === "escalate") {
    extra.blocker = required(input.note, "Escalation reason");
  } else if (input.action === "requeue") {
    extra.resolution = required(input.note, "Resolution");
    fields = { workerId: null };
  } else if (input.action === "fail" || input.action === "pass") {
    if (
      old.completedBy === ctx.actor ||
      ctx.access.grant.workerId === entry.workerId
    )
      forbidden();
    extra.latestReview = input.action === "pass" ? "PASSED" : "FAILED";
    if (input.action === "fail") {
      extra.reworked = true;
      delete extra.completedAt;
      event = "REOPENED";
    }
  } else if (entry.kind === "INTAKE") {
    if (input.operatingDate !== entry.operatingDate)
      badRequest("Use the receipt operating date.");
    if (
      old.requestedBy === ctx.actor ||
      ctx.access.grant.workerId === entry.workerId
    )
      forbidden();
    if (!entry.workTypeId) badRequest("Choose an assigned queue.");
    if (await activeQueueClose(ctx, entry.workTypeId, entry.operatingDate))
      conflict("This queue is already closed for the selected operating day.");
    extra.reviewNote =
      input.action === "returnIntake"
        ? required(input.note, "Return reason")
        : (input.note ?? "");
    extra.reviewedBy = ctx.actor;
    extra.reviewedAt = ctx.eventAt.toISOString();
  } else if (input.action === "approve" || input.action === "reject") {
    if (old.requestedBy === ctx.actor)
      badRequest("Another authorized lead must review a request you recorded.");
    extra.reviewNote = input.note ?? "";
    if (
      input.action === "approve" &&
      entry.workerId &&
      entry.startsAt &&
      entry.endsAt
    )
      await ensureNoOverlap(
        ctx,
        entry.workerId,
        { start: entry.startsAt, end: entry.endsAt },
        "LEAVE",
        ["APPROVED"],
        entry.id,
      );
  } else if (input.action === "publish") {
    if (!entry.workerId || !entry.startsAt || !entry.endsAt)
      badRequest("Complete the allocation details before publishing.");
    const window = { start: entry.startsAt, end: entry.endsAt };
    await ensureNoOverlap(
      ctx,
      entry.workerId,
      window,
      "SHIFT",
      ["PUBLISHED"],
      entry.id,
    );
    await ensureNoOverlap(ctx, entry.workerId, window, "LEAVE", ["APPROVED"]);
  } else if (input.action === "reallocate") {
    await reallocate(ctx, input, entry);
  } else if (input.action === "recordSession") {
    extra.session = required(input.note, "Session evidence");
    extra.sessionAt = new Date().toISOString();
    const window = sameDay(input.operatingDate, ctx, input, false, true);
    fields = { startsAt: window.start, endsAt: window.end };
  } else if (input.action === "resolveCoaching") {
    const review = await findEntry(
      ctx,
      required(input.sourceId, "Follow-up QA review"),
    );
    if (
      review.id === entry.sourceId ||
      review.kind !== "QA" ||
      review.status !== "PASSED" ||
      review.workerId !== entry.workerId ||
      review.workTypeId !== entry.workTypeId ||
      detailsOf(review).rubric !== old.rubric ||
      review.createdAt <= new Date(String(old.sessionAt))
    )
      badRequest(
        "Choose a passing audit recorded after coaching for the same worker, queue and rubric.",
      );
    extra.followUp = review.id;
  } else if (input.action === "acceptChallenge") {
    const version = (await planVersion(ctx)) + 1;
    await persist(ctx, {
      kind: "PLAN",
      status: "PUBLISHED",
      operatingDate: input.operatingDate,
      teamId: entry.teamId,
      subject: `v${version}`,
      sourceId: entry.id,
      details: {
        version,
        volume: Number(old.volume),
        rate: 10,
        author: ctx.actor,
        challenge: entry.id,
      },
    });
    await ctx.tx.pulseFrontlineEntry.updateMany({
      where: {
        ...ctx.account,
        demoRun: ctx.run,
        kind: "CHALLENGE",
        status: "OPEN",
        id: { not: entry.id },
      },
      data: { status: "SUPERSEDED", revision: { increment: 1 } },
    });
    extra.publishedVersion = version;
  } else if (input.action === "rejectChallenge") {
    extra.rejection = required(input.note, "Rejection reason");
  } else if (input.action === "updateCandidate") {
    // Prototype lifecycle: four stages mapped onto the candidate states.
    const stage = required(input.stage, "Lifecycle stage");
    const blocker = (input.note ?? "").trim();
    const cleared = !blocker || /^(none|cleared|n\/a)\b/i.test(blocker);
    if (stage === "Live Certified") {
      if (!cleared || !input.prerequisitesVerified)
        badRequest(
          "Live Certified requires cleared prerequisites and a confirmed assessment.",
        );
      extra.assessedAt = input.operatingDate;
      extra.assessedBy = ctx.actor;
    }
    extra.originalStage = stage;
    extra.note = blocker || "None · Cleared";
    status =
      stage === "Live Certified"
        ? "CLEARED"
        : stage === "Background Verification"
          ? "SCREENING"
          : "TRAINING";
  } else if (input.action === "clear") {
    if (!input.prerequisitesVerified)
      badRequest(
        "Confirm clearance and assessment before clearing the candidate.",
      );
    extra.clearance = required(input.note, "Clearance evidence");
  } else if (input.action === "activate") {
    const worker = await validWorker(
      ctx,
      required(input.workerId, "Roster worker"),
      entry.teamId,
    );
    fields = { workerId: worker.id, operatingDate: input.operatingDate };
    await createShift(ctx, {
      ...input,
      workTypeId: entry.workTypeId ?? undefined,
    });
  }

  if (entry.kind === "WORK")
    Object.assign(extra, batchProgress(status, old, input.action === "fail"));

  const changed = await ctx.tx.pulseFrontlineEntry.updateMany({
    where: {
      ...ctx.account,
      demoRun: ctx.run,
      id: entry.id,
      revision: entry.revision,
    },
    data: {
      ...fields,
      status,
      details: json(extra),
      revision: { increment: 1 },
    },
  });
  if (changed.count !== 1) conflict("This record changed. Refresh and retry.");
  const updated = await ctx.tx.pulseFrontlineEntry.findUniqueOrThrow({
    where: { id: entry.id },
  });
  if (entry.kind === "WORK") {
    const rawId = await workEvidence(ctx, updated, event);
    if (input.action === "pass" || input.action === "fail") {
      const passed = input.action === "pass";
      const defect = passed ? undefined : required(input.defect, "Defect");
      const rubric = input.rubric ?? "1";
      const review = await persist(ctx, {
        kind: "QA",
        status: passed ? "PASSED" : "FAILED",
        operatingDate: input.operatingDate,
        teamId: entry.teamId,
        workerId: entry.workerId,
        workTypeId: entry.workTypeId,
        sourceId: entry.id,
        subject: entry.subject,
        details: {
          defect,
          severity: passed ? undefined : (input.severity ?? "MINOR"),
          rubric,
          note: input.note,
          reviewedBy: ctx.actor,
        },
      });
      await writeFrontlineEvidence(
        ctx.tx,
        ctx.account,
        ctx.run,
        ctx.actor,
        "QA",
        review.id,
        ctx.eventAt,
        entry.teamId,
        entry.workerId,
        { workItemId: rawId, passed, defect, sopVersion: rubric },
      );
    }
  }
  if (input.action === "publish") await writeShiftEvidence(ctx, entry);
  if (input.action === "acknowledge") {
    await writeFrontlineEvidence(
      ctx.tx,
      ctx.account,
      ctx.run,
      ctx.actor,
      "HANDOVER",
      entry.id,
      entry.createdAt,
      entry.teamId,
      null,
      {
        note: old.note,
        ownerId: old.ownerId,
        status: "ACKNOWLEDGED",
      },
    );
  }
  if (input.action === "recordSession" || input.action === "resolveCoaching") {
    const hours =
      updated.startsAt && updated.endsAt
        ? (+updated.endsAt - +updated.startsAt) / 3_600_000
        : 0;
    await writeFrontlineEvidence(
      ctx.tx,
      ctx.account,
      ctx.run,
      ctx.actor,
      "COACHING",
      entry.id,
      entry.createdAt,
      entry.teamId,
      entry.workerId,
      {
        note: old.note,
        ownerId: old.ownerId,
        hours,
        status: status === "COMPLETED" ? "COMPLETED" : "PLANNED",
      },
    );
  }
  return entry.id;
}

export function changeFrontline(actor: string, input: Input) {
  return serial(async (tx) => {
    const scope = await frontlineScope(
      actor,
      input,
      tx,
      false,
      input.action === "recordSimulation",
    );
    const ctx = {
      ...scope,
      tx,
      actor,
      eventAt: timestampOnBoard(input.operatingDate, scope.access.bpo.timezone),
    };
    const receiptId = createHash("sha256")
      .update(JSON.stringify([ctx.account, ctx.run, actor, input.requestId]))
      .digest("hex");
    const prior = await tx.pulseAuditEvent.findUnique({
      where: { id: receiptId },
      select: { entityId: true, detail: true },
    });
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");
    if (prior) {
      if ((prior.detail as Details).fingerprint !== fingerprint)
        conflict("This request ID was already used.");
      return { id: prior.entityId, duplicate: true };
    }
    const creators: Partial<
      Record<
        Input["action"],
        (context: Context, input: Input) => Promise<string>
      >
    > = {
      createWork,
      createShift,
      createHandover,
      createCoaching,
      createCandidate,
      importCandidates,
      draftLessons,
      recordAudit,
      approveTransfer,
      submitChallenge,
      saveCommitment,
    };
    if (input.action === "recordSimulation") {
      const entityId = await recordSimulation(ctx, input);
      await tx.pulseAuditEvent.create({
        data: {
          ...ctx.account,
          actorId: actor,
          id: receiptId,
          action: "FRONTLINE_recordSimulation",
          entityId,
          detail: json({
            fingerprint,
            operatingDate: input.operatingDate,
            demoRun: ctx.run,
          }),
        },
      });
      return { id: entityId, duplicate: false };
    }
    const creator = creators[input.action];
    if (creator && !managesTeam(ctx.access.grant.role)) forbidden();
    const entityId = creator
      ? await creator(ctx, input)
      : input.action === "requestLeave"
        ? await requestLeave(ctx, input)
        : input.action === "recordIntake" || input.action === "saveIntakeDraft"
          ? await recordIntake(ctx, input)
          : input.action === "closeQueue" ||
              input.action === "attestZero" ||
              input.action === "amendQueueClose"
            ? await closeQueue(ctx, input)
            : await changeEntry(ctx, input);
    await tx.pulseAuditEvent.create({
      data: {
        ...ctx.account,
        actorId: actor,
        id: receiptId,
        action: `FRONTLINE_${input.action}`,
        entityId,
        detail: json({
          fingerprint,
          operatingDate: input.operatingDate,
          demoRun: ctx.run,
        }),
      },
    });
    return { id: entityId, duplicate: false };
  });
}
