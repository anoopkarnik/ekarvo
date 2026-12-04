import db from "@workspace/database/client";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import { accountAccess, audit, serial, type Tx } from "./access";
import { capacityReference } from "./capacity-docket";
import { approvedLaunchUnits, type PlanningAmounts } from "./planning-model";
import {
  modeledLaunches,
  referenceAccount,
  sceneCapacityPlans,
} from "./planning-reference";
import { capacityAttendance } from "./planning-leave";
import type {
  capacityInput,
  publishCapacityInput,
  reviewCapacityInput,
  saveCapacityInput,
} from "./planning-schemas";
import {
  capacityScope,
  requirePlanningEditor,
  requirePlanningQueue,
  visiblePlanningQueues,
} from "./planning-scope";

export async function queryCapacity(
  userId: string,
  input: z.infer<typeof capacityInput>,
) {
  const access = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
  );
  const allowed = await visiblePlanningQueues(access);
  const queueIds = allowed.map((queue) => queue.id);
  const scope = capacityScope(access);
  const [plans, launches, attendance] = await Promise.all([
    db.pulseCapacityPlan.findMany({
      where: { ...scope, week: input.week, queueId: { in: queueIds } },
      include: {
        reviews: {
          select: {
            status: true,
            evidence: true,
            proposedArrivals: true,
            id: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { version: "desc" },
    }),
    db.pulseLaunch.findMany({
      where: { ...scope, queueId: { in: queueIds }, status: "APPROVED" },
    }),
    capacityAttendance(access, queueIds, input.week),
  ]);
  const reference = referenceAccount(access);
  const fixtures = sceneCapacityPlans(access)
    .filter(
      (plan) => plan.week === input.week && queueIds.includes(plan.queueId),
    )
    .sort((a, b) => b.version - a.version);
  const approved = [...launches, ...modeledLaunches(access)];
  return {
    role: access.grant.role,
    preferredQueueId:
      allowed.find((queue) => queue.externalId === "q1")?.id ?? null,
    queues: allowed.map((queue) => {
      const modeledQueue = reference?.queues.find(
        (row) => row.id === queue.externalId,
      );
      const launchUnits = approvedLaunchUnits(
        approved.filter((row) => row.queueId === queue.id),
        input.week,
      );
      const { approvedHours, scheduledHours } = attendance(
        queue.id,
        input.week,
      );
      return {
        id: queue.id,
        name: queue.name,
        externalId: queue.externalId,
        archetype: queue.requiredSkill ?? null,
        referenceBacklog: modeledQueue?.backlog ?? null,
        launchUnits,
        defaults: capacityReference({
          modeled: modeledQueue,
          launchUnits,
          scheduledHours,
          approvedHours,
          standardMinutes: queue.standardMinutes,
        }),
      };
    }),
    plans: plans.map((plan) => ({ ...plan, modeled: false as const })),
    fixtures: fixtures.map((plan) => ({
      ...plan,
      modeled: true as const,
      reviews: [],
    })),
  };
}

export async function saveCapacity(
  userId: string,
  input: z.infer<typeof saveCapacityInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    requirePlanningEditor(access);
    await requirePlanningQueue(access, input.queueId, tx);
    const where = {
      ...capacityScope(access),
      queueId: input.queueId,
      week: input.week,
    };
    const [
      { expectedVersion, organizationId, accountId, queueId, week, ...amounts },
      latest,
      launches,
    ] = await Promise.all([
      input,
      tx.pulseCapacityPlan.findFirst({ where, orderBy: { version: "desc" } }),
      tx.pulseLaunch.findMany({
        where: {
          ...capacityScope(access),
          queueId: input.queueId,
          status: "APPROVED",
        },
      }),
    ]);
    if (
      latest?.version === expectedVersion + 1 &&
      Object.entries(amounts).every(
        ([key, value]) =>
          latest[key as keyof (PlanningAmounts & { source: string })] === value,
      )
    ) {
      return { id: latest.id, version: latest.version };
    }
    if ((latest?.version ?? 0) !== expectedVersion)
      throw new TRPCError({
        code: "CONFLICT",
        message: "This plan changed. Reload the latest version before saving.",
      });
    const signed = [
      ...launches,
      ...modeledLaunches(access).filter((row) => row.queueId === input.queueId),
    ];
    const launchUnitsAtSave = approvedLaunchUnits(signed, week);
    if (amounts.arrivals < launchUnitsAtSave)
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          "Forecast arrivals must include the approved intake already shown.",
      });
    const plan = await tx.pulseCapacityPlan.create({
      data: {
        ...where,
        ...amounts,
        version: expectedVersion + 1,
        launchUnitsAtSave,
        createdBy: userId,
      },
    });
    await audit(
      tx,
      organizationId,
      userId,
      "CAPACITY_PLAN_DRAFTED",
      plan.id,
      { queueId, week, version: plan.version },
      accountId,
    );
    return { id: plan.id, version: plan.version };
  });
}

async function accessPlan(
  tx: Tx,
  userId: string,
  input: z.infer<typeof publishCapacityInput>,
) {
  const access = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
    undefined,
    tx,
  );
  const scope = capacityScope(access);
  const plan = await tx.pulseCapacityPlan.findFirst({
    where: { ...scope, id: input.planId },
    include: { reviews: true },
  });
  if (!plan)
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Plan version unavailable.",
    });
  await requirePlanningQueue(access, plan.queueId, tx);
  const latest = await tx.pulseCapacityPlan.findFirst({
    where: { ...scope, queueId: plan.queueId, week: plan.week },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  if (latest?.id !== plan.id)
    throw new TRPCError({
      code: "CONFLICT",
      message: "Open the latest plan version before making changes.",
    });
  return { access, scope, plan };
}

export async function reviewCapacity(
  userId: string,
  input: z.infer<typeof reviewCapacityInput>,
) {
  return serial(async (tx) => {
    const { access, scope, plan } = await accessPlan(tx, userId, input);
    if (access.grant.role !== "TEAM_LEAD")
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only a Senior Operator can review this plan.",
      });
    if (plan.status !== "DRAFT")
      throw new TRPCError({
        code: "CONFLICT",
        message: "This plan has already been published.",
      });
    const previous = plan.reviews.find(
      (review) => review.reviewedBy === userId,
    );
    const proposedArrivals =
      input.status === "CHALLENGED" ? (input.proposedArrivals ?? null) : null;
    if (
      previous?.status === input.status &&
      previous.evidence === input.evidence &&
      previous.proposedArrivals === proposedArrivals
    ) {
      return { id: previous.id };
    }
    const details = {
      status: input.status,
      evidence: input.evidence,
      proposedArrivals,
    };
    const result = await tx.pulseCapacityReview.upsert({
      where: { planId_reviewedBy: { planId: plan.id, reviewedBy: userId } },
      create: {
        ...scope,
        ...details,
        queueId: plan.queueId,
        planId: plan.id,
        reviewedBy: userId,
      },
      update: details,
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "CAPACITY_PLAN_REVIEWED",
      result.id,
      { planId: plan.id, ...details },
      input.accountId,
    );
    return { id: result.id };
  });
}

export async function publishCapacity(
  userId: string,
  input: z.infer<typeof publishCapacityInput>,
) {
  return serial(async (tx) => {
    const { access, plan } = await accessPlan(tx, userId, input);
    requirePlanningEditor(access);
    if (plan.status === "PUBLISHED") return { id: plan.id };
    if (plan.reviews.some((review) => review.status === "CHALLENGED"))
      throw new TRPCError({
        code: "CONFLICT",
        message: "Address the challenge in a new draft before publishing.",
      });
    await tx.pulseCapacityPlan.update({
      where: { id: plan.id },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        publishedBy: userId,
      },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "CAPACITY_PLAN_PUBLISHED",
      plan.id,
      { queueId: plan.queueId, week: plan.week, version: plan.version },
      input.accountId,
    );
    return { id: plan.id };
  });
}
