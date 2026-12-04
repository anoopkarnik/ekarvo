import db from "@workspace/database/client";
import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { pulsePrototypeViews } from "@workspace/database/pulse-prototype-views";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import { accountAccess, audit, serial, type Tx } from "./access";
import {
  addPlanningDays,
  approvedLaunchUnits,
  planningMonday,
  planningWeekdays,
} from "./planning-model";
import {
  launchOffer,
  launchScenario,
  type LaunchBasis,
} from "./launch-scenario";
import { demoFrontlineEntries } from "./frontline/demo";
import { cohortWeeks } from "./launch-register";
import { modeledLaunches, referenceAccount } from "./planning-reference";
import type {
  decideDemoLaunchInput,
  launchesInput,
  reviewLaunchInput,
  saveLaunchInput,
} from "./planning-schemas";
import {
  capacityScope,
  requirePlanningEditor,
  requirePlanningQueue,
  visiblePlanningAccounts,
  visiblePlanningQueues,
  type PlanningAccess,
} from "./planning-scope";

async function launchScenarioSource(access: PlanningAccess, client: Tx = db) {
  const reference = referenceAccount(access);
  if (!reference) return null;
  const key = reference.id as keyof typeof pulsePrototype.launchBooks;
  const book = pulsePrototype.launchBooks[key];
  const input = pulsePrototype.launchBasis[key];
  if (!book || !input) return null;
  const queueKey = key === "meridian" ? "q2" : reference.queues[0]?.id;
  const queue = (await visiblePlanningQueues(access, client)).find(
    (row) => row.externalId === queueKey,
  );
  if (!queue) return null;
  const basis: LaunchBasis = {
    ...input,
    book,
    closures: pulsePrototype.launchClosures,
  };
  const signed = launchOffer(book, "signed");
  const recorded = await client.pulseLaunch.findUnique({
    where: {
      organizationId_accountId_runId_reference_queueId: {
        ...capacityScope(access),
        reference: signed.reference,
        queueId: queue.id,
      },
    },
    select: {
      id: true,
      startDate: true,
      status: true,
      recurrence: true,
      staffing: true,
      staffingFte: true,
    },
  });
  const carried = modeledLaunches(access).find(
    (row) => row.reference === signed.reference,
  );
  // Account forecast for the reference week (prototype engine baseline).
  const base = (
    pulsePrototypeViews.lab as unknown as Record<
      string,
      {
        base: {
          demand: number;
          capacity: number;
          gap: number;
          revenue: number;
          totalCost: number;
        };
      }
    >
  )[key]?.base;
  return {
    basis,
    queue,
    forecast: base
      ? {
          demand: base.demand,
          capacity: base.capacity,
          gap: base.gap,
          revenue: base.revenue,
          cost: base.totalCost,
        }
      : null,
    recorded: recorded ?? carried ?? null,
    accountId: access.account.id,
    accountName: access.account.name,
  };
}

/** Prototype "Upcoming work and launches": onboarding capacity by week. */
async function launchRegister(
  access: PlanningAccess,
  operatingDate: string,
  queues: { id: string; name: string }[],
) {
  const scope = {
    ...access.bpo,
    organizationId: access.account.organizationId,
    accountId: access.account.id,
  };
  const fixtures = demoFrontlineEntries(scope).filter(
    (entry) => entry.kind === "CANDIDATE",
  );
  const live = await db.pulseFrontlineEntry.findMany({
    where: {
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      demoRun: access.bpo.demoRun,
      kind: "CANDIDATE",
    },
    select: {
      id: true,
      status: true,
      operatingDate: true,
      workTypeId: true,
      details: true,
    },
  });
  const liveIds = new Set(live.map((entry) => entry.id));
  const names = new Map(queues.map((queue) => [queue.id, queue.name]));
  const starters = [
    ...fixtures.filter((entry) => !liveIds.has(entry.id)),
    ...live,
  ].flatMap((entry) => {
    const details = (entry.details ?? {}) as Record<string, unknown>;
    const recorded = String(details.originalStage ?? "");
    const stage =
      (
        [
          "Background Verification",
          "Classroom Training",
          "Supervised Nesting",
          "Live Certified",
        ] as const
      ).find((value) => value === recorded) ??
      (entry.status === "SCREENING"
        ? "Background Verification"
        : entry.status === "TRAINING"
          ? "Classroom Training"
          : "Live Certified");
    return [
      {
        queue: entry.workTypeId ?? "",
        cohort: String(details.cohort ?? ""),
        stage,
        targetStart: entry.operatingDate,
      },
    ];
  });
  const monday = planningMonday(operatingDate);
  const weeks = Array.from({ length: 4 }, (_, index) =>
    addPlanningDays(monday, index * 7),
  );
  return {
    accountName: access.account.name,
    date: operatingDate,
    pursuits: 0,
    contracts: 0,
    calendarRules: 0,
    cohorts: cohortWeeks(starters, weeks, pulsePrototype.launchClosures).map(
      (row) => ({ ...row, queueName: names.get(row.queue) ?? null }),
    ),
  };
}

export async function queryLaunches(
  userId: string,
  input: z.infer<typeof launchesInput>,
) {
  const access = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
  );
  requirePlanningEditor(access);
  const queues = await visiblePlanningQueues(access);
  const names = new Map(queues.map((queue) => [queue.id, queue]));
  const stored = await db.pulseLaunch.findMany({
    where: capacityScope(access),
    orderBy: [{ startDate: "asc" }, { reference: "asc" }],
  });
  const rows = [
    ...stored.map((row) => ({ ...row, modeled: false as const })),
    ...modeledLaunches(access),
  ]
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.reference.localeCompare(b.reference),
    )
    .flatMap((launch) => {
      const queue = names.get(launch.queueId);
      if (!queue) return [];
      const week = planningMonday(launch.startDate);
      const remainingDays = planningWeekdays(week).filter(
        (day) => day >= launch.startDate,
      ).length;
      const requiredHours =
        queue.standardMinutes > 0
          ? (launch.units * queue.standardMinutes) / 60
          : null;
      const modeledHours = launch.staffingFte * remainingDays * 8;
      return [
        {
          ...launch,
          queueName: queue.name,
          requiredHours,
          staffedHours: launch.modeled ? null : modeledHours,
          staffingGap:
            requiredHours === null || launch.modeled
              ? null
              : Math.max(0, requiredHours - modeledHours),
        },
      ];
    });
  const start = planningMonday(input.operatingDate);
  const upcoming = Array.from({ length: 4 }, (_, index) => {
    const week = addPlanningDays(start, index * 7);
    return {
      week,
      approvedUnits: approvedLaunchUnits(rows, week),
      proposedUnits: approvedLaunchUnits(
        rows
          .filter((row) => row.status === "DRAFT")
          .map((row) => ({ ...row, status: "APPROVED" })),
        week,
      ),
    };
  });
  const launchAccounts = input.portfolio
    ? await visiblePlanningAccounts(userId, input)
    : [access];
  const scenarios = (
    await Promise.all(
      launchAccounts.map((scope) => launchScenarioSource(scope)),
    )
  ).filter((scenario) => scenario !== null);
  return {
    role: access.grant.role,
    queues,
    rows,
    upcoming,
    scenarios,
    register: await launchRegister(access, input.operatingDate, queues),
  };
}

export async function decideDemoLaunch(
  userId: string,
  input: z.infer<typeof decideDemoLaunchInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    if (access.grant.role !== "COO_EXECUTIVE")
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Leadership reviews launch proposals.",
      });
    const source = await launchScenarioSource(access, tx);
    if (!source)
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Signed launch evidence is unavailable.",
      });
    const scenario = launchScenario(source.basis, input.operatingDate, {
      stage: "signed",
      path: input.path,
      start: input.startDate,
      seats: input.seats,
    });
    if (
      ["outsideHorizon", "invalidSeats"].includes(scenario.outcome) ||
      (input.status === "APPROVED" && scenario.outcome !== "eligible")
    )
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Choose a feasible start and staffing route.",
      });
    const key = {
      ...capacityScope(access),
      reference: scenario.offer.reference,
      queueId: source.queue.id,
    };
    const staffing = {
      hire: "HIRE",
      crossTrain: "EXISTING",
      redeploy: "TRANSFER",
    } as const;
    const units =
      input.recurrence === "WEEKLY"
        ? scenario.offer.weeklyUnits
        : scenario.demandUnits;
    const existing = await tx.pulseLaunch.findUnique({
      where: { organizationId_accountId_runId_reference_queueId: key },
    });
    if (
      existing?.status === input.status &&
      existing.startDate === input.startDate &&
      existing.recurrence === input.recurrence &&
      existing.staffing === staffing[input.path] &&
      existing.units === units &&
      existing.staffingFte === input.seats
    )
      return { id: existing.id, revision: existing.revision };
    if (source.recorded)
      throw new TRPCError({
        code: "CONFLICT",
        message: "This signed launch already has a recorded decision.",
      });
    const launch = await tx.pulseLaunch.create({
      data: {
        ...key,
        name: scenario.offer.name,
        startDate: input.startDate,
        recurrence: input.recurrence,
        units,
        staffing: staffing[input.path],
        staffingFte: input.seats,
        status: input.status,
        createdBy: userId,
        reviewedBy: userId,
        reviewedAt: new Date(),
      },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      `LAUNCH_${input.status}`,
      launch.id,
      {
        reference: key.reference,
        queueId: key.queueId,
        input,
        hours: scenario.hours,
        demandUnits: scenario.demandUnits,
        capacityUnits: scenario.capacityUnits,
        directCost: scenario.directCost,
        revenue: scenario.revenue,
      },
      input.accountId,
    );
    return { id: launch.id, revision: launch.revision };
  });
}

export async function saveLaunch(
  userId: string,
  input: z.infer<typeof saveLaunchInput>,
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
    const demo = await launchScenarioSource(access, tx);
    if (
      demo &&
      input.queueId === demo.queue.id &&
      input.reference === launchOffer(demo.basis.book, "signed").reference
    )
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Use the signed offer to model and decide this launch.",
      });
    const { organizationId, accountId, reference, queueId, ...details } = input;
    const key = { ...capacityScope(access), reference, queueId };
    const existing = await tx.pulseLaunch.findUnique({
      where: { organizationId_accountId_runId_reference_queueId: key },
    });
    if (existing) {
      if (
        existing.endDate === (details.endDate ?? null) &&
        existing.startDate === details.startDate &&
        existing.name === details.name &&
        existing.units === details.units &&
        existing.recurrence === details.recurrence &&
        existing.staffing === details.staffing &&
        existing.staffingFte === details.staffingFte
      )
        return { id: existing.id, revision: existing.revision };
      throw new TRPCError({
        code: "CONFLICT",
        message:
          "That statement-of-work reference already exists for this queue.",
      });
    }
    const launch = await tx.pulseLaunch.create({
      data: { ...key, ...details, createdBy: userId },
    });
    await audit(
      tx,
      organizationId,
      userId,
      "LAUNCH_PROPOSED",
      launch.id,
      { reference, queueId, ...details },
      accountId,
    );
    return { id: launch.id, revision: launch.revision };
  });
}

export async function reviewLaunch(
  userId: string,
  input: z.infer<typeof reviewLaunchInput>,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    if (access.grant.role !== "COO_EXECUTIVE")
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Leadership reviews launch proposals.",
      });
    const launch = await tx.pulseLaunch.findFirst({
      where: { ...capacityScope(access), id: input.launchId },
    });
    if (!launch)
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Launch unavailable.",
      });
    if (
      launch.revision === input.revision + 1 &&
      launch.status === input.status
    )
      return { id: launch.id, revision: launch.revision };
    if (launch.revision !== input.revision || launch.status !== "DRAFT")
      throw new TRPCError({
        code: "CONFLICT",
        message: "The launch has already changed. Reload before reviewing it.",
      });
    const updated = await tx.pulseLaunch.update({
      where: { id: launch.id },
      data: {
        status: input.status,
        revision: { increment: 1 },
        reviewedBy: userId,
        reviewedAt: new Date(),
      },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      `LAUNCH_${input.status}`,
      updated.id,
      {
        reference: launch.reference,
        queueId: launch.queueId,
        startDate: launch.startDate,
        revision: updated.revision,
      },
      input.accountId,
    );
    return { id: updated.id, revision: updated.revision };
  });
}
