import { z } from "zod";
import type { Tx } from "./access";
import type { PolicyQueue } from "./operating-policy";

export const relativePolicy = z
  .object({
    kind: z.literal("relative"),
    amount: z.number().positive().max(10_000),
    unit: z.enum(["minutes", "hours", "days"]),
    clock: z.enum(["elapsed", "business"]),
  })
  .strict();
export const elapsedPolicy = relativePolicy;
export const recurringPolicy = z
  .object({
    kind: z.literal("recurring"),
    cadence: z.enum(["daily", "weekly"]),
    weekday: z.number().int().min(0).max(6).optional(),
    cutoffTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    timezone: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .refine(
    (value) => value.cadence !== "weekly" || value.weekday !== undefined,
    "Weekly recurring cutoffs require a weekday.",
  );
export const noDeadlinePolicy = z.object({ kind: z.literal("none") }).strict();
export const inheritPolicy = z.object({ kind: z.literal("inherit") }).strict();

export const defaultPolicy = z.discriminatedUnion("kind", [
  relativePolicy,
  recurringPolicy,
  noDeadlinePolicy,
  inheritPolicy,
]);
export const batchPolicy = z.discriminatedUnion("kind", [
  relativePolicy,
  recurringPolicy,
  z
    .object({
      kind: z.literal("absolute"),
      dueAt: z.iso.datetime({ offset: true }),
    })
    .strict(),
]);

export const serviceCalendarPolicy = z.union([
  inheritPolicy,
  z
    .object({
      timezone: z.string().trim().min(1).max(120),
      weeklyWindows: z
        .array(
          z.object({
            weekday: z.number().int().min(0).max(6),
            start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
            end: z.string().regex(/^(?:([01]\d|2[0-3]):[0-5]\d|24:00)$/),
          }),
        )
        .min(1)
        .max(28),
      closures: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(366).optional(),
      businessDayMinutes: z.number().int().min(1).max(1440),
    })
    .strict(),
]);

export const productivityPolicy = z.union([
  inheritPolicy,
  z
    .object({
      workUnit: z.string().trim().min(1).max(60),
      unitsPerHour: z.number().positive().max(10_000),
      minimumProficiency: z.number().min(0).max(10).optional(),
      protectedQaMinutesPerShift: z.number().min(0).max(480).optional(),
      protectedTrainingMinutesPerShift: z.number().min(0).max(480).optional(),
      workerTargets: z
        .array(
          z.object({
            workerId: z.string().trim().min(1),
            unitsPerHour: z.number().positive().max(10_000),
          }),
        )
        .max(500)
        .optional(),
    })
    .strict(),
]);

export const commercialPolicy = z.union([
  inheritPolicy,
  z
    .object({
      billingUnit: z.string().trim().min(1).max(60),
      rateBasis: z.enum(["volume-fte", "seat", "unit", "hourly", "flat"]),
      unitRate: z.number().nonnegative().max(1_000_000),
      slaPenaltyPerUnit: z.number().nonnegative().max(1_000_000).optional(),
      overtimeMultiplier: z.number().min(1).max(5).optional(),
    })
    .strict(),
]);

export const POLICY_KINDS = [
  "deadline",
  "service_calendar",
  "productivity",
  "commercial",
] as const;
export type PolicyKind = (typeof POLICY_KINDS)[number];

type PolicyAccount = { organizationId: string; accountId: string };
function scopeWhere(account: PolicyAccount, queue: PolicyQueue) {
  return {
    organizationId: account.organizationId,
    OR: [
      { scope: "enterprise" as const, scopeKey: "", accountId: null },
      { scope: "account" as const, scopeKey: account.accountId, accountId: account.accountId },
      { scope: "account" as const, scopeKey: "", accountId: account.accountId },
      { scope: "queue" as const, scopeKey: queue.id, accountId: account.accountId },
      ...(queue.archetype
        ? [
            {
              scope: "archetype" as const,
              scopeKey: queue.archetype,
              accountId: account.accountId,
            },
          ]
        : []),
    ],
  };
}

export async function readPolicyVersions(
  tx: Tx,
  account: PolicyAccount,
  queue: PolicyQueue,
  through?: Date,
) {
  const rows = await tx.pulseOperatingPolicyVersion.findMany({
    where: {
      ...scopeWhere(account, queue),
      policyKind: "deadline",
      ...(through ? { effectiveAt: { lte: through } } : {}),
    },
    orderBy: [{ effectiveAt: "desc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    policy: defaultPolicy.parse(row.policy),
  }));
}

export async function readAttributeVersions<T>(
  tx: Tx,
  account: PolicyAccount,
  queue: PolicyQueue,
  policyKind: Exclude<PolicyKind, "deadline">,
  schema: z.ZodType<T>,
  through?: Date,
) {
  const rows = await tx.pulseOperatingPolicyVersion.findMany({
    where: {
      ...scopeWhere(account, queue),
      policyKind,
      ...(through ? { effectiveAt: { lte: through } } : {}),
    },
    orderBy: [{ effectiveAt: "desc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    ...row,
    policy: schema.parse(row.policy),
  }));
}
