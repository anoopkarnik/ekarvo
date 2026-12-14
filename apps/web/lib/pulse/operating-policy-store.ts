import { z } from "zod";
import type { Tx } from "./access";
import type { PolicyQueue } from "./operating-policy";

export const elapsedPolicy = z
  .object({
    kind: z.literal("relative"),
    amount: z.number().positive().max(10_000),
    unit: z.enum(["minutes", "hours", "days"]),
    clock: z.literal("elapsed"),
  })
  .strict();
export const noDeadlinePolicy = z.object({ kind: z.literal("none") }).strict();
export const defaultPolicy = z.discriminatedUnion("kind", [
  elapsedPolicy,
  noDeadlinePolicy,
]);
export const batchPolicy = z.discriminatedUnion("kind", [
  elapsedPolicy,
  z
    .object({
      kind: z.literal("absolute"),
      dueAt: z.iso.datetime({ offset: true }),
    })
    .strict(),
]);

type PolicyAccount = { organizationId: string; accountId: string };
export async function readPolicyVersions(
  tx: Tx,
  account: PolicyAccount,
  queue: PolicyQueue,
  through?: Date,
) {
  const rows = await tx.pulseOperatingPolicyVersion.findMany({
    where: {
      ...account,
      ...(through ? { effectiveAt: { lte: through } } : {}),
      OR: [
        { scope: "account", scopeKey: "" },
        { scope: "queue", scopeKey: queue.id },
        ...(queue.archetype
          ? [{ scope: "archetype" as const, scopeKey: queue.archetype }]
          : []),
      ],
    },
    orderBy: [{ effectiveAt: "desc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    policy: defaultPolicy.parse(row.policy),
  }));
}
