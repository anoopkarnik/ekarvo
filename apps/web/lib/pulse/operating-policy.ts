import { TRPCError } from "@trpc/server";
import {
  resolveDeadline,
  type DeadlinePolicy,
  type ServiceCalendar,
} from "./operating-deadlines";

export const policyLevels = [
  "queue",
  "archetype",
  "account",
  "enterprise",
] as const;
export type PolicyLevel = (typeof policyLevels)[number];
export type PolicyOverride<T = DeadlinePolicy> = T | { kind: "inherit" };

export type PolicyVersion<T = PolicyOverride<DeadlinePolicy>> = {
  id: string;
  scope: PolicyLevel;
  scopeKey: string;
  effectiveAt: Date;
  policy: T;
};
export type PolicyQueue = {
  id: string;
  archetype: string | null;
  slaHours: number;
  requiredSkill: string | null;
};

export function policyScopes(
  role: string,
  teamIds: string[],
  queue: PolicyQueue,
) {
  if (role !== "COO_EXECUTIVE" || teamIds.length) return [];
  return policyLevels.filter(
    (scope) => scope !== "archetype" || Boolean(queue.archetype),
  );
}

function isInherit(value: unknown): value is { kind: "inherit" } {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    (value as { kind?: unknown }).kind === "inherit"
  );
}

/**
 * Resolves the effective attribute value across queue -> archetype -> account ->
 * enterprise, respecting explicit `{ kind: "inherit" }` child resets.
 */
export function resolveScopedAttribute<T>(
  queue: Pick<PolicyQueue, "id" | "archetype">,
  versions: PolicyVersion<PolicyOverride<T>>[],
  at: Date,
  accountId?: string,
) {
  for (const scope of policyLevels) {
    const matchesScopeKey = (row: PolicyVersion<PolicyOverride<T>>) => {
      if (row.scope !== scope) return false;
      if (scope === "queue") return row.scopeKey === queue.id;
      if (scope === "archetype") return row.scopeKey === queue.archetype;
      if (scope === "account") {
        return row.scopeKey === "" || (accountId !== undefined && row.scopeKey === accountId);
      }
      return row.scopeKey === "";
    };
    const applicable = versions.filter(
      (row) => matchesScopeKey(row) && row.effectiveAt <= at,
    );
    const selected = applicable.reduce<
      PolicyVersion<PolicyOverride<T>> | undefined
    >(
      (latest, row) =>
        !latest || row.effectiveAt > latest.effectiveAt ? row : latest,
      undefined,
    );
    if (selected && !isInherit(selected.policy)) {
      return {
        value: selected.policy as T,
        source: scope,
        version: selected.id,
        effectiveAt: selected.effectiveAt.toISOString(),
      };
    }
  }
  return null;
}

export function resolveDefaultPolicy(
  queue: PolicyQueue,
  versions: PolicyVersion<PolicyOverride<DeadlinePolicy>>[],
  at: Date,
  accountId?: string,
) {
  const selected = resolveScopedAttribute(queue, versions, at, accountId);
  if (selected) {
    return {
      policy: selected.value,
      source: selected.source,
      version: selected.version,
      effectiveAt: selected.effectiveAt,
      requiredSkill: queue.requiredSkill,
    };
  }

  // Legacy WORK uses the queue's persisted slaHours as elapsed time since arrival.
  const legacy: DeadlinePolicy | null =
    Number.isFinite(queue.slaHours) && queue.slaHours > 0
      ? {
          kind: "relative",
          clock: "elapsed",
          unit: "hours",
          amount: queue.slaHours,
        }
      : null;
  return {
    policy: legacy,
    source: legacy ? ("legacy" as const) : ("unresolved" as const),
    version: null,
    effectiveAt: null,
    requiredSkill: queue.requiredSkill,
  };
}

export function resolveWorkCommitment(
  inherited: ReturnType<typeof resolveDefaultPolicy>,
  arrival: Date,
  exception?: DeadlinePolicy,
  calendar?: ServiceCalendar,
) {
  const arrivedAt = arrival.toISOString();
  const defaultDeadline = resolveDeadline(
    inherited.policy ?? undefined,
    arrivedAt,
    calendar,
  );
  const deadline = exception
    ? resolveDeadline(exception, arrivedAt, calendar)
    : defaultDeadline;
  if (
    exception &&
    defaultDeadline.kind === "known" &&
    (deadline.kind !== "known" ||
      Date.parse(deadline.dueAt) > Date.parse(defaultDeadline.dueAt))
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "A batch exception cannot extend or remove an inherited deadline.",
    });
  }
  if (
    exception &&
    (deadline.kind === "unresolved" ||
      (deadline.kind === "known" && Date.parse(deadline.dueAt) < +arrival))
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Enter a deadline that resolves on or after arrival.",
    });
  }
  return {
    deadline,
    policy: exception ?? inherited.policy,
    policySource: inherited.source,
    policyVersion: inherited.version,
    policyEffectiveAt: inherited.effectiveAt,
    requiredSkill: inherited.requiredSkill,
    overridden: Boolean(exception),
  };
}
