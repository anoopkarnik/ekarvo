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
  type PolicyQueue,
} from "./operating-policy";
import {
  batchPolicy,
  defaultPolicy,
  readPolicyVersions,
} from "./operating-policy-store";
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
    const [versions, batches] = selectedQueue
      ? await Promise.all([
          readPolicyVersions(tx, scopeOf(access), selectedQueue),
          readBatches(tx, access, selectedQueue),
        ])
      : [[], []];
    const resolved = selectedQueue
      ? resolveDefaultPolicy(selectedQueue, versions, new Date())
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
    const versions = await readPolicyVersions(tx, scopeOf(access), queue);
    const scopeKey =
      input.scope === "queue"
        ? queue.id
        : input.scope === "archetype"
          ? queue.archetype!
          : "";
    if (
      versions.some(
        (row) => row.scope === input.scope && +row.effectiveAt === +effectiveAt,
      )
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "A policy for this scope already starts at that time.",
      });
    }
    const previous = resolveDefaultPolicy(queue, versions, effectiveAt);
    const saved = await tx.pulseOperatingPolicyVersion.create({
      data: {
        ...scopeOf(access),
        scope: input.scope,
        scopeKey,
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
