import { createHash } from "node:crypto";
import { z } from "zod";
import { accountAccess, serial } from "./access";
import {
  calculateQualifiedCapacity,
  type CapacityAssignment,
  type CapacityQualification,
  type CapacityUnavailable,
} from "./operating-capacity";
import { additionalProtection } from "./operating-protection";
import { parseOperatingInstant } from "./operating-deadlines";
import { reconcileOperatingDemand } from "./operating-demand";
import {
  operatingReadInput,
  readBatches,
  requireModelAccess,
  resolveQueueOperatingContext,
  scopeOf,
} from "./operating-model";
import { readPolicyVersions } from "./operating-policy-store";
import { requirePlanningQueue } from "./planning-scope";
import { currentRunSource } from "./frontline/scope";
import { id } from "./schemas";

const instant = z.iso.datetime({ offset: true });
const inputFields = operatingReadInput.extend({
  queueId: id,
  from: instant,
  through: instant,
});
function supportedHorizon({ from, through }: z.infer<typeof inputFields>) {
  const duration = Date.parse(through) - Date.parse(from);
  return duration > 0 && duration <= 14 * 24 * 60 * 60 * 1000;
}
const rangeMessage =
  "Choose a positive preview window of at most fourteen days.";
export const operatingPreviewInput = inputFields.refine(
  supportedHorizon,
  rangeMessage,
);
export const validateOperatingPreviewInput = inputFields
  .extend({ token: z.string().regex(/^[0-9a-f]{64}$/) })
  .refine(supportedHorizon, rangeMessage);

const certification = z.object({
  skill: id,
  validUntil: instant,
  proficiency: z.number().optional(),
});
const timeEntry = z.object({
  start: instant,
  end: instant,
  category: z.string(),
});
const reservedCategories = new Set([
  "LEAVE",
  "BREAK",
  "TRAINING",
  "DOWNTIME",
  "PROTECTED_QA",
  "COACHING",
]);

export function previewOperatingCapacity(
  actor: string,
  input: z.infer<typeof operatingPreviewInput>,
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
    const queue = await requirePlanningQueue(access, input.queueId, tx);
    const from = new Date(input.from);
    const through = new Date(input.through);
    const [versions, batches, context, intervals, workers, evidence] =
      await Promise.all([
        readPolicyVersions(tx, scopeOf(access), queue, through),
        readBatches(tx, access, queue),
        resolveQueueOperatingContext(
          tx,
          scopeOf(access),
          queue,
          access.bpo.timezone,
          through,
          false,
        ),
        tx.pulseFrontlineEntry.findMany({
          where: {
            ...access.where,
            demoRun: access.bpo.demoRun,
            startsAt: { lt: through },
            endsAt: { gt: from },
            workerId: { not: null },
            OR: [
              { kind: "SHIFT", status: "PUBLISHED", workTypeId: { not: null } },
              { kind: "LEAVE", status: "APPROVED" },
              { kind: "QA", status: { not: "CANCELLED" } },
              { kind: "COACHING", status: { in: ["PLANNED", "IN_PROGRESS"] } },
              { kind: "WORK", status: { in: ["ASSIGNED", "IN_PROGRESS"] } },
            ],
          },
          orderBy: { id: "asc" },
          select: {
            id: true,
            revision: true,
            kind: true,
            startsAt: true,
            endsAt: true,
            workerId: true,
            workTypeId: true,
          },
        }),
        tx.pulseWorker.findMany({
          where: {
            ...scopeOf(access),
            active: true,
            ...(access.grant.teamIds.length
              ? { teamId: { in: access.grant.teamIds } }
              : {}),
          },
          orderBy: { id: "asc" },
          select: { id: true, name: true },
        }),
        tx.pulseRecord.findMany({
          where: {
            ...access.where,
            ...currentRunSource(access.bpo.demoRun),
            workerId: { not: null },
            kind: { in: ["CERTIFICATION", "TIME_ENTRY"] },
            occurredAt: { lt: through },
          },
          orderBy: { id: "asc" },
          select: {
            id: true,
            revision: true,
            kind: true,
            occurredAt: true,
            workerId: true,
            payload: true,
          },
        }),
      ]);
    const workforce = new Set(workers.map(({ id }) => id));
    const shifts: CapacityAssignment[] = [];
    const unavailable: CapacityUnavailable[] = [];
    const training = new Set<CapacityUnavailable>();
    const qualifications: CapacityQualification[] = [];
    const evidenceVersions: Array<{ id: string; revision: number }> = [];
    const openBatchIds = new Set(
      batches.filter((batch) => batch.remainingUnits > 0).map(({ id }) => id),
    );
    for (const row of intervals) {
      if (
        !row.workerId ||
        !workforce.has(row.workerId) ||
        !row.startsAt ||
        !row.endsAt ||
        row.startsAt >= row.endsAt
      )
        continue;
      const window = {
        workerId: row.workerId,
        start: row.startsAt.toISOString(),
        end: row.endsAt.toISOString(),
      };
      if (row.kind === "SHIFT" && row.workTypeId) {
        shifts.push({ ...window, queueId: row.workTypeId });
      } else if (row.kind === "LEAVE" || !openBatchIds.has(row.id)) {
        unavailable.push({
          ...window,
          kind:
            row.kind === "LEAVE"
              ? "leave"
              : row.kind === "QA"
                ? "protected-qa"
                : "other",
        });
      }
    }
    for (const row of evidence) {
      if (!row.workerId || !workforce.has(row.workerId)) continue;
      if (row.kind === "CERTIFICATION") {
        const parsed = certification.safeParse(row.payload);
        if (
          parsed.success &&
          Date.parse(parsed.data.validUntil) > Math.max(+row.occurredAt, +from)
        ) {
          qualifications.push({
            workerId: row.workerId,
            skill: parsed.data.skill,
            start: row.occurredAt.toISOString(),
            end: parsed.data.validUntil,
            ...(parsed.data.proficiency !== undefined
              ? { proficiency: parsed.data.proficiency }
              : {}),
          });
          evidenceVersions.push(row);
        }
      } else {
        const parsed = timeEntry.safeParse(row.payload);
        if (!parsed.success || !reservedCategories.has(parsed.data.category))
          continue;
        const { start, end, category } = parsed.data;
        if (
          Date.parse(start) >= +through ||
          Date.parse(end) <= +from ||
          Date.parse(start) >= Date.parse(end)
        )
          continue;
        const kind =
          category === "LEAVE"
            ? "leave"
            : category === "BREAK"
              ? "break"
              : category === "PROTECTED_QA"
                ? "protected-qa"
                : "other";
        const entry: CapacityUnavailable = {
          workerId: row.workerId,
          start,
          end,
          kind,
        };
        unavailable.push(entry);
        if (category === "TRAINING") training.add(entry);
        evidenceVersions.push(row);
      }
    }

    const relevantWorkers = new Set(
      shifts
        .filter((shift) => shift.queueId === queue.id)
        .map(({ workerId }) => workerId),
    );
    const projectedShifts = shifts.filter(({ workerId }) =>
      relevantWorkers.has(workerId),
    );
    const projectedUnavailable = unavailable.filter(({ workerId }) =>
      relevantWorkers.has(workerId),
    );
    const projectedQualifications = qualifications.filter(({ workerId }) =>
      relevantWorkers.has(workerId),
    );
    const prod = context.productivityStandard;
    const minutes = (row: CapacityAssignment | CapacityUnavailable) => ({
      workerId: row.workerId,
      from: Date.parse(row.start) / 60_000,
      to: Date.parse(row.end) / 60_000,
    });
    const reserves = additionalProtection(
      projectedShifts.filter((row) => row.queueId === queue.id).map(minutes),
      [
        ...projectedUnavailable.map((row) => ({
          ...minutes(row),
          kind:
            row.kind === "protected-qa"
              ? ("qa" as const)
              : training.has(row)
                ? ("training" as const)
                : undefined,
        })),
        ...projectedShifts
          .filter((row) => row.queueId !== queue.id)
          .map(minutes),
      ],
      prod,
    );
    for (const row of reserves) {
      if (row.from * 60_000 >= +through || row.to * 60_000 <= +from) continue;
      projectedUnavailable.push({
        workerId: row.workerId,
        start: new Date(Math.round(row.from * 60_000)).toISOString(),
        end: new Date(Math.round(row.to * 60_000)).toISOString(),
        kind: row.kind === "qa" ? "protected-qa" : "other",
      });
    }
    const workUnit = prod.workUnit;
    const reconciled = reconcileOperatingDemand({
      batches: batches
        .filter(
          (batch) =>
            (parseOperatingInstant(batch.arrivedAt) ??
              Number.POSITIVE_INFINITY) < +through,
        )
        .map((batch) => ({
          ...batch,
          queueId: queue.id,
          completedUnits: batch.units - batch.remainingUnits,
          workUnit,
          minimumProficiency:
            batch.requiredSkill || (!batch.policyVersion && queue.requiredSkill)
              ? prod.minimumProficiency
              : undefined,
          requiredSkill: batch.policyVersion
            ? (batch.requiredSkill ?? undefined)
            : (batch.requiredSkill ?? queue.requiredSkill ?? undefined),
        })),
    });
    const rates = [
      ...(prod.unitsPerHour && prod.unitsPerHour > 0
        ? [
            {
              queueId: queue.id,
              workUnit,
              unitsPerHour: prod.unitsPerHour,
              source: (prod.version ? "planned" : "standard") as
                | "planned"
                | "standard",
            },
          ]
        : []),
      ...(prod.workerTargets ?? [])
        .filter((target) => workforce.has(target.workerId))
        .map((target) => ({
          queueId: queue.id,
          workerId: target.workerId,
          workUnit,
          unitsPerHour: target.unitsPerHour,
          source: "planned" as const,
        })),
    ];
    const result = calculateQualifiedCapacity({
      from: from.toISOString(),
      through: through.toISOString(),
      demand: reconciled.demand,
      shifts: projectedShifts,
      unavailable: projectedUnavailable,
      qualifications: projectedQualifications,
      rates,
    });
    const token = createHash("sha256")
      .update(
        JSON.stringify({
          actor,
          scope: access.where,
          role: access.grant.role,
          run: access.bpo.demoRun,
          from: from.toISOString(),
          through: through.toISOString(),
          queue,
          version: result.version,
          policies: versions.map(({ id }) => id),
          productivityVersion: context.productivityStandard.version,
          calendarVersion: context.serviceCalendar.version,
          batches,
          workforce: workers.map(({ id }) => id),
          intervals,
          evidence: evidenceVersions.map(({ id, revision }) => [id, revision]),
        }),
      )
      .digest("hex");
    return {
      token,
      result: {
        ...result,
        workerTime: result.workerTime.map((worker) => ({
          ...worker,
          name:
            workers.find(({ id }) => worker.workerId === id)?.name ??
            worker.workerId,
        })),
      },
      coverage: {
        publishedAssignments: projectedShifts.filter(
          ({ queueId }) => queueId === queue.id,
        ).length,
        unavailableIntervals: projectedUnavailable.length,
        approvedLeaveIntervals: projectedUnavailable.filter(
          ({ kind }) => kind === "leave",
        ).length,
        protectedQaIntervals: projectedUnavailable.filter(
          ({ kind }) => kind === "protected-qa",
        ).length,
      },
      demandIssues: reconciled.issues,
      scope: "registered-batches" as const,
    };
  });
}
