import { createHash } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { PulseFrontlineEntry } from "@workspace/database/prisma";
import { z } from "zod";
import { accountAccess, audit, json, serial, type Tx } from "./access";
import { createOperatingBatch } from "./frontline/commands";
import { frontlineScope } from "./frontline/scope";
import {
  policyLevels,
  policyScopes,
  resolveDefaultPolicy,
  resolveScopedAttribute,
  type PolicyQueue,
} from "./operating-policy";
import {
  batchPolicy,
  commercialPolicy,
  defaultPolicy,
  POLICY_KINDS,
  productivityPolicy,
  readAttributeVersions,
  readPolicyVersions,
  serviceCalendarPolicy,
} from "./operating-policy-store";
import type { ServiceCalendar } from "./operating-deadlines";
import {
  requirePlanningQueue,
  visiblePlanningQueues,
  type PlanningAccess,
} from "./planning-scope";
import { scopeSchema, id } from "./schemas";

const reason = z.string().trim().min(1).max(1_000);
const instant = z.iso.datetime({ offset: true });
export const operatingReadInput = scopeSchema.extend({
  queueId: id.optional(),
});
export const operatingPolicyInput = scopeSchema.extend({
  queueId: id,
  scope: z.enum(policyLevels),
  effectiveAt: instant.optional(),
  policy: defaultPolicy,
  reason,
});
export const operatingAttributeInput = scopeSchema.extend({
  queueId: id,
  scope: z.enum(policyLevels),
  policyKind: z.enum(["service_calendar", "productivity", "commercial"]),
  effectiveAt: instant.optional(),
  policy: z.union([serviceCalendarPolicy, productivityPolicy, commercialPolicy]),
  reason,
});
export const operatingBatchInput = scopeSchema.extend({
  queueId: id,
  teamId: id.optional(),
  requestId: z.uuid(),
  subject: id,
  arrivedAt: instant.optional(),
  units: z.number().int().min(1).max(100_000),
  priority: z.number().int().min(0).max(100),
  policy: batchPolicy.optional(),
  reason,
});

export const scopeOf = (access: PlanningAccess) => ({
  organizationId: access.organizationId,
  accountId: access.account.id,
});
const canRegister = (access: PlanningAccess) =>
  access.grant.role === "OPS_MANAGER";

export function requireModelAccess(access: PlanningAccess) {
  if (!canRegister(access) && access.grant.role !== "COO_EXECUTIVE") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        "Operating model access requires account leadership or an Operations Lead.",
    });
  }
}

function dateInZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (field: string) =>
    parts.find((part) => part.type === field)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

async function queueTeams(tx: Tx, access: PlanningAccess) {
  const scope = scopeOf(access);
  const [teams, links] = await Promise.all([
    tx.pulseTeam.findMany({
      where: {
        ...scope,
        ...(access.grant.teamIds.length
          ? { id: { in: access.grant.teamIds } }
          : {}),
      },
      select: { id: true, name: true, processId: true },
      orderBy: { name: "asc" },
    }),
    tx.pulseQueueTeam.findMany({
      where: scope,
      select: { teamId: true, workTypeId: true },
    }),
  ]);
  return (queue: { id: string; processId: string }) => {
    const owners = links
      .filter((link) => link.workTypeId === queue.id)
      .map((link) => link.teamId);
    return teams
      .filter((team) =>
        owners.length
          ? owners.includes(team.id)
          : team.processId === queue.processId,
      )
      .map(({ id, name }) => ({ id, name }));
  };
}

const sources = z.enum([
  "queue",
  "archetype",
  "account",
  "legacy",
  "unresolved",
  "batch",
]);
const batchDetails = z.object({
  arrivedAt: instant,
  units: z.number().int().positive(),
  remaining: z.number().int().nonnegative().optional(),
  operatingPriority: z.number().int().optional(),
  priority: z.string().optional(),
  operatingCommitment: z
    .object({
      deadline: z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("known"), dueAt: instant }),
        z.object({ kind: z.literal("none") }),
        z.object({ kind: z.literal("unresolved"), reason: z.string() }),
      ]),
      overridden: z.boolean(),
      policySource: sources,
      policyVersion: z.string().nullable(),
      requiredSkill: z.string().nullable(),
    })
    .optional(),
});

function batchView(row: PulseFrontlineEntry) {
  const parsed = batchDetails.safeParse(row.details);
  if (!parsed.success) return null;
  const details = parsed.data;
  const commitment = details.operatingCommitment;
  const remainingUnits = [
    "AWAITING_QA",
    "CLOSED",
    "COMPLETED",
    "CANCELLED",
    "WITHDRAWN",
  ].includes(row.status)
    ? 0
    : Math.min(details.units, details.remaining ?? details.units);
  return {
    id: row.id,
    queueId: row.workTypeId,
    subject: row.subject,
    arrivedAt: details.arrivedAt,
    units: details.units,
    remainingUnits,
    deadline:
      commitment?.deadline ??
      (row.dueAt
        ? { kind: "known" as const, dueAt: row.dueAt.toISOString() }
        : {
            kind: "unresolved" as const,
            reason: "No historical commitment is recorded.",
          }),
    commitmentSource: commitment?.overridden
      ? ("batch" as const)
      : (commitment?.policySource ?? ("unresolved" as const)),
    policyVersion: commitment?.policyVersion ?? null,
    requiredSkill: commitment?.requiredSkill ?? null,
    priority:
      details.operatingPriority ??
      (details.priority === "CRITICAL"
        ? 80
        : details.priority === "HIGH"
          ? 60
          : 0),
    revision: row.revision,
  };
}

export async function readBatches(
  tx: Tx,
  access: PlanningAccess,
  queue: PolicyQueue,
) {
  const rows = await tx.pulseFrontlineEntry.findMany({
    where: {
      ...access.where,
      demoRun: access.bpo.demoRun,
      kind: "WORK",
      workTypeId: queue.id,
      details: { path: ["units"], gt: 0 },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
  return rows.flatMap((row) => {
    const batch = batchView(row);
    return batch ? [batch] : [];
  });
}

export async function resolveQueueOperatingContext(
  tx: Tx,
  account: { organizationId: string; accountId: string },
  queue: PolicyQueue & { standardMinutes: number },
  timezone: string,
  at: Date,
  includeCommercial = false,
) {
  const [deadlineVersions, calendarVersions, productivityVersions, commercialVersions] =
    await Promise.all([
      readPolicyVersions(tx, account, queue, at),
      readAttributeVersions(
        tx,
        account,
        queue,
        "service_calendar",
        serviceCalendarPolicy,
        at,
      ),
      readAttributeVersions(
        tx,
        account,
        queue,
        "productivity",
        productivityPolicy,
        at,
      ),
      includeCommercial
        ? readAttributeVersions(
            tx,
            account,
            queue,
            "commercial",
            commercialPolicy,
            at,
          )
        : Promise.resolve([]),
    ]);
  const resolvedDeadline = resolveDefaultPolicy(
    queue,
    deadlineVersions,
    at,
    account.accountId,
  );
  const resolvedCalendar = resolveScopedAttribute<ServiceCalendar>(
    queue,
    calendarVersions as never,
    at,
    account.accountId,
  );
  const resolvedProductivity = resolveScopedAttribute(
    queue,
    productivityVersions as never,
    at,
    account.accountId,
  );
  const resolvedCommercial = includeCommercial
    ? resolveScopedAttribute(
        queue,
        commercialVersions as never,
        at,
        account.accountId,
      )
    : null;
  const fallbackRate =
    Number.isFinite(queue.standardMinutes) && queue.standardMinutes > 0
      ? 60 / queue.standardMinutes
      : null;
  return {
    deadlineVersions,
    resolvedDeadline,
    serviceCalendar: resolvedCalendar
      ? {
          calendar: resolvedCalendar.value,
          source: resolvedCalendar.source,
          version: resolvedCalendar.version,
          effectiveAt: resolvedCalendar.effectiveAt,
        }
      : {
          calendar: null,
          source: "default" as const,
          version: null,
          effectiveAt: null,
          fallbackTimezone: timezone,
        },
    productivityStandard: resolvedProductivity
      ? {
          ...(resolvedProductivity.value as {
            workUnit: string;
            unitsPerHour: number;
            minimumProficiency?: number;
            protectedQaMinutesPerShift?: number;
            protectedTrainingMinutesPerShift?: number;
            workerTargets?: Array<{ workerId: string; unitsPerHour: number }>;
          }),
          source: resolvedProductivity.source,
          version: resolvedProductivity.version,
          effectiveAt: resolvedProductivity.effectiveAt,
        }
      : {
          workUnit: "unit",
          unitsPerHour: fallbackRate,
          minimumProficiency: undefined,
          protectedQaMinutesPerShift: 0,
          protectedTrainingMinutesPerShift: 0,
          workerTargets: [] as Array<{ workerId: string; unitsPerHour: number }>,
          source: fallbackRate ? ("queue-standard" as const) : ("unresolved" as const),
          version: null,
          effectiveAt: null,
        },
    commercialPolicy: resolvedCommercial
      ? {
          ...(resolvedCommercial.value as {
            billingUnit: string;
            rateBasis: "volume-fte" | "seat" | "unit" | "hourly" | "flat";
            unitRate: number;
            slaPenaltyPerUnit?: number;
            overtimeMultiplier?: number;
          }),
          source: resolvedCommercial.source,
          version: resolvedCommercial.version,
          effectiveAt: resolvedCommercial.effectiveAt,
        }
      : null,
  };
}

export function readOperatingModel(
  actor: string,
  input: z.infer<typeof operatingReadInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      actor,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    requireModelAccess(access);
    const [queues, eligibleTeams] = await Promise.all([
      visiblePlanningQueues(access, tx),
      queueTeams(tx, access),
    ]);
    const selectedQueue = input.queueId
      ? queues.find((queue) => queue.id === input.queueId)
      : queues[0];
    if (input.queueId && !selectedQueue) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Queue access denied.",
      });
    }
    const now = new Date();
    const [versions, batches, context] = selectedQueue
      ? await Promise.all([
          readPolicyVersions(tx, scopeOf(access), selectedQueue),
          readBatches(tx, access, selectedQueue),
          resolveQueueOperatingContext(
            tx,
            scopeOf(access),
            selectedQueue,
            access.bpo.timezone,
            now,
            access.financial,
          ),
        ])
      : [[], [], null];
    const resolved = selectedQueue
      ? resolveDefaultPolicy(selectedQueue, versions, now, access.account.id)
      : null;
    const configurationScopes = selectedQueue
      ? policyScopes(access.grant.role, access.grant.teamIds, selectedQueue)
      : [];
    return {
      queues: queues.map((queue) => ({
        id: queue.id,
        name: queue.name,
        archetype: queue.archetype,
        teams: eligibleTeams(queue),
      })),
      selectedQueueId: selectedQueue?.id ?? null,
      timezone: access.bpo.timezone,
      policy: resolved?.policy ?? null,
      source: resolved?.source ?? ("unresolved" as const),
      version: resolved?.version ?? null,
      effectiveAt: resolved?.effectiveAt ?? null,
      serviceCalendar: context?.serviceCalendar ?? null,
      productivityStandard: context?.productivityStandard ?? null,
      commercialPolicy: access.financial ? (context?.commercialPolicy ?? null) : null,
      configurationScopes,
      canConfigure: configurationScopes.length > 0,
      canRegister: canRegister(access),
      history: versions.map(
        ({ id, scope, effectiveAt, createdAt, actorId, reason, policy }) => ({
          id,
          scope,
          actorId,
          reason,
          policy,
          effectiveAt: effectiveAt.toISOString(),
          createdAt: createdAt.toISOString(),
        }),
      ),
      batches,
    };
  });
}

function resolveScopeTarget(
  scope: (typeof policyLevels)[number],
  accountId: string,
  queue: PolicyQueue,
) {
  if (scope === "queue") return { accountId, scopeKey: queue.id };
  if (scope === "archetype") return { accountId, scopeKey: queue.archetype! };
  if (scope === "account") return { accountId, scopeKey: accountId };
  return { accountId: null as string | null, scopeKey: "" };
}

export function saveOperatingPolicy(
  actor: string,
  input: z.infer<typeof operatingPolicyInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      actor,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    const queue = await requirePlanningQueue(access, input.queueId, tx);
    if (
      !policyScopes(access.grant.role, access.grant.teamIds, queue).includes(
        input.scope,
      )
    ) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message:
          "Account leadership is required to configure this policy scope.",
      });
    }
    const now = new Date();
    const effectiveAt = input.effectiveAt ? new Date(input.effectiveAt) : now;
    if (effectiveAt < now) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Schedule a policy for a future time or apply it from now.",
      });
    }
    if (input.policy.kind === "relative" && input.policy.clock === "business") {
      const calendarVersions = await readAttributeVersions(
        tx,
        scopeOf(access),
        queue,
        "service_calendar",
        serviceCalendarPolicy,
        effectiveAt,
      );
      const calendar = resolveScopedAttribute(
        queue,
        calendarVersions as never,
        effectiveAt,
        access.account.id,
      );
      if (!calendar) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Configure a service calendar before publishing a business-time policy.",
        });
      }
    }
    const versions = await readPolicyVersions(tx, scopeOf(access), queue);
    const { accountId, scopeKey } = resolveScopeTarget(
      input.scope,
      access.account.id,
      queue,
    );
    if (
      versions.some(
        (row) =>
          row.scope === input.scope &&
          row.scopeKey === scopeKey &&
          +row.effectiveAt === +effectiveAt,
      )
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "A policy for this scope already starts at that time.",
      });
    }
    const previous = resolveDefaultPolicy(
      queue,
      versions,
      effectiveAt,
      access.account.id,
    );
    const saved = await tx.pulseOperatingPolicyVersion.create({
      data: {
        organizationId: access.organizationId,
        accountId,
        scope: input.scope,
        scopeKey,
        policyKind: "deadline",
        effectiveAt,
        actorId: actor,
        reason: input.reason,
        policy: json(input.policy),
      },
    });
    const current = resolveDefaultPolicy(
      queue,
      [...versions, { ...saved, policy: input.policy }],
      effectiveAt,
      access.account.id,
    );
    await audit(
      tx,
      input.organizationId,
      actor,
      "OPERATING_POLICY_CONFIGURED",
      saved.id,
      json({
        scope: input.scope,
        scopeKey,
        policyKind: "deadline",
        queueId: queue.id,
        effectiveAt,
        reason: input.reason,
        previous,
        current,
        configuredPolicy: input.policy,
        authorizedRole: access.grant.role,
      }),
      input.accountId,
    );
    return { id: saved.id, effectiveAt: effectiveAt.toISOString() };
  });
}

export function saveOperatingAttribute(
  actor: string,
  input: z.infer<typeof operatingAttributeInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      actor,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    const queue = await requirePlanningQueue(access, input.queueId, tx);
    if (
      !policyScopes(access.grant.role, access.grant.teamIds, queue).includes(
        input.scope,
      )
    ) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message:
          "Account leadership is required to configure this policy scope.",
      });
    }
    const schema =
      input.policyKind === "service_calendar"
        ? serviceCalendarPolicy
        : input.policyKind === "productivity"
          ? productivityPolicy
          : commercialPolicy;
    const parsedPolicy = schema.safeParse(input.policy);
    if (!parsedPolicy.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Enter valid configuration values for the selected attribute.",
      });
    }
    const now = new Date();
    const effectiveAt = input.effectiveAt ? new Date(input.effectiveAt) : now;
    if (effectiveAt < now) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Schedule a policy for a future time or apply it from now.",
      });
    }
    const { accountId, scopeKey } = resolveScopeTarget(
      input.scope,
      access.account.id,
      queue,
    );
    const existing = await tx.pulseOperatingPolicyVersion.findFirst({
      where: {
        organizationId: access.organizationId,
        scope: input.scope,
        scopeKey,
        policyKind: input.policyKind,
        effectiveAt,
      },
      select: { id: true },
    });
    if (existing) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "A policy for this scope already starts at that time.",
      });
    }
    const saved = await tx.pulseOperatingPolicyVersion.create({
      data: {
        organizationId: access.organizationId,
        accountId,
        scope: input.scope,
        scopeKey,
        policyKind: input.policyKind,
        effectiveAt,
        actorId: actor,
        reason: input.reason,
        policy: json(parsedPolicy.data),
      },
    });
    await audit(
      tx,
      input.organizationId,
      actor,
      "OPERATING_ATTRIBUTE_CONFIGURED",
      saved.id,
      json({
        scope: input.scope,
        scopeKey,
        policyKind: input.policyKind,
        queueId: queue.id,
        effectiveAt,
        reason: input.reason,
        configuredPolicy: parsedPolicy.data,
        authorizedRole: access.grant.role,
      }),
      input.accountId,
    );
    return {
      id: saved.id,
      effectiveAt: effectiveAt.toISOString(),
      kind: POLICY_KINDS.find((k) => k === input.policyKind) ?? input.policyKind,
    };
  });
}

export function registerOperatingBatch(
  actor: string,
  input: z.infer<typeof operatingBatchInput>,
) {
  return serial(async (tx) => {
    const context = await frontlineScope(actor, input, tx);
    if (!canRegister(context.access)) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "An Operations Lead is required to register batches.",
      });
    }
    const queue = await requirePlanningQueue(context.access, input.queueId, tx);
    const teams = (await queueTeams(tx, context.access))(queue);
    const team = input.teamId
      ? teams.find(({ id }) => input.teamId === id)
      : teams.length === 1
        ? teams[0]
        : undefined;
    if (!team) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Select an eligible team for this queue.",
      });
    }
    const now = new Date();
    const eventAt = input.arrivedAt ? new Date(input.arrivedAt) : now;
    if (eventAt > now) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Enter an actual arrival on or before the current time.",
      });
    }
    const receiptId = createHash("sha256")
      .update(
        JSON.stringify([
          "OPERATING_BATCH",
          context.account,
          context.run,
          actor,
          input.requestId,
        ]),
      )
      .digest("hex");
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");
    const receipt = await tx.pulseAuditEvent.findUnique({
      where: { id: receiptId },
    });
    if (receipt) {
      if (
        (receipt.detail as { fingerprint?: string }).fingerprint !== fingerprint
      ) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This request ID was already used.",
        });
      }
      return { id: receipt.entityId, duplicate: true };
    }

    const operatingDate = dateInZone(eventAt, context.access.bpo.timezone);
    const entityId = await createOperatingBatch(
      { ...context, tx, actor, eventAt },
      {
        ...input,
        teamId: team.id,
        operatingDate,
      },
    );
    await tx.pulseAuditEvent.create({
      data: {
        ...context.account,
        id: receiptId,
        entityId,
        actorId: actor,
        action: "OPERATING_BATCH_REGISTERED",
        detail: json({
          fingerprint,
          demoRun: context.run,
          queueId: queue.id,
          teamId: team.id,
          arrivedAt: eventAt.toISOString(),
          units: input.units,
          priority: input.priority,
          exception: input.policy ?? null,
          reason: input.reason,
        }),
      },
    });
    return { id: entityId, duplicate: false };
  });
}
