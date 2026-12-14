import { TRPCError } from "@trpc/server";
import { resolveDeadline, type DeadlinePolicy } from "./operating-deadlines";

export const policyLevels = ["queue", "archetype", "account"] as const;
export type PolicyLevel = (typeof policyLevels)[number];
export type PolicyVersion = {
  id: string;
  scope: PolicyLevel;
  scopeKey: string;
  effectiveAt: Date;
  policy: DeadlinePolicy;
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

export function resolveDefaultPolicy(
  queue: PolicyQueue,
  versions: PolicyVersion[],
  at: Date,
) {
  const scopeKeys = {
    queue: queue.id,
    archetype: queue.archetype,
    account: "",
  };
  for (const scope of policyLevels) {
    const applicable = versions.filter(
      (row) =>
        row.scope === scope &&
        row.scopeKey === scopeKeys[scope] &&
        row.effectiveAt <= at,
    );
    const selected = applicable.reduce<PolicyVersion | undefined>(
      (latest, row) =>
        !latest || row.effectiveAt > latest.effectiveAt ? row : latest,
      undefined,
    );
    if (selected) {
      return {
        policy: selected.policy,
        source: scope,
        version: selected.id,
        effectiveAt: selected.effectiveAt.toISOString(),
        requiredSkill: queue.requiredSkill,
      };
    }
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
) {
  const arrivedAt = arrival.toISOString();
  const defaultDeadline = resolveDeadline(
    inherited.policy ?? undefined,
    arrivedAt,
  );
  const deadline = exception
    ? resolveDeadline(exception, arrivedAt)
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
