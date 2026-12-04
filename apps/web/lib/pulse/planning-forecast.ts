import db from "@workspace/database/client";
import { TRPCError } from "@trpc/server";
import type { z } from "zod";
import { currentRunSource } from "./frontline/scope";
import { data, periodBounds } from "./metrics";
import {
  addPlanningDays,
  approvedLaunchUnits,
  forecastWeek,
  planningMonday,
  planningWeekdays,
  summarizeForecast,
  type ForecastSource,
  type QueueForecastWeek,
} from "./planning-model";
import {
  modeledForward,
  modeledLaunches,
  referenceAccount,
  sceneCapacityPlans,
} from "./planning-reference";
import type { forecastInput } from "./planning-schemas";
import { forecastObserved, summarizeObserved } from "./planning-observed";
import { forecastStaffing } from "./planning-staffing";
import { capacityAttendance } from "./planning-leave";
import {
  capacityScope,
  planningRun,
  visiblePlanningAccounts,
  visiblePlanningQueues,
  requirePlanningEditor,
  type PlanningAccess,
} from "./planning-scope";

type Input = z.infer<typeof forecastInput>;
type Scope = {
  accountId: string;
  accountName: string;
  queueId: string;
  queueName: string;
};
type ForecastDay = QueueForecastWeek &
  Scope & {
    date: string;
    forecastRate: number;
  };
type ForecastSummary = ReturnType<typeof summarizeForecast>;
type PeriodSummary = ForecastSummary & {
  period: string;
  eligibleDays: number;
  closingInventory: number | null;
  source: ForecastSource | "MIXED";
};
type WeekLookup = { queueId: string; week: string };

function key(queueId: string, week: string) {
  return `${queueId}:week:${week}`;
}

function newest<T extends WeekLookup>(rows: T[]) {
  const result = new Map<string, T>();
  for (const row of rows) {
    const index = key(row.queueId, row.week);
    if (!result.has(index)) result.set(index, row);
  }
  return result;
}

function observedArrivals(
  all: { arrivedAt: number; completedAt: number }[],
  cutoff: number,
  historyStart: number,
) {
  const sufficient = all.some((row) => row.arrivedAt <= historyStart);
  const arrivals = sufficient
    ? all.filter(
        (row) => row.arrivedAt >= historyStart && row.arrivedAt < cutoff,
      ).length / 4
    : null;
  const backlog = all.length
    ? all.filter((row) => row.arrivedAt < cutoff && !(row.completedAt < cutoff))
        .length
    : null;
  return { arrivals, backlog };
}

function scaleWeekToDay(row: QueueForecastWeek, approvedForDay: number) {
  const divide = (n: number | null) => (n === null ? null : n / 5);
  const delta = approvedForDay - row.approvedUnits / 5;
  const arrivals = row.arrivals === null ? null : row.arrivals / 5 + delta;
  const demand = row.demand === null ? null : row.demand / 5 + delta;
  return {
    ...row,
    arrivals,
    demand,
    openingBacklog: divide(row.openingBacklog),
    rework: row.rework / 5,
    requiredHours:
      row.requiredHours === null || row.demand === null
        ? null
        : row.demand > 0 && demand !== null
          ? (row.requiredHours * demand) / row.demand
          : divide(row.requiredHours),
    plannedHours: divide(row.plannedHours),
    gapHours: divide(row.gapHours),
    gapUnits: divide(row.gapUnits),
    approvedUnits: approvedForDay,
  };
}

type ModelWeek = ReturnType<typeof modeledForward>[number]["queueRows"][number];

function fromReference(
  row: ModelWeek,
  intakeChange: number,
  carryChange: number,
  leaveHours: number,
): QueueForecastWeek {
  const approvedUnits =
    row.signedIntakeUnits + row.signedPipelineUnits + intakeChange;
  const openingBacklog = Math.max(0, row.openingInventory + carryChange);
  const units = Math.max(
    0,
    row.totalDemandUnits + intakeChange + openingBacklog - row.openingInventory,
  );
  // The exported rates are rounded and may include an occupancy adjustment.
  // Retain the reference's effective workload-to-hours conversion.
  const rate =
    row.totalDemandUnits > 0 && row.requiredHours > 0
      ? row.totalDemandUnits / row.requiredHours
      : row.effectiveRate;
  const requiredHours = rate > 0 ? units / rate : null;
  const plannedHours = Math.max(0, row.supplyHours - leaveHours);
  const gapHours =
    requiredHours === null ? null : Math.max(0, requiredHours - plannedHours);
  const gapUnits =
    units === row.totalDemandUnits && !leaveHours
      ? row.gapUnits
      : Math.max(0, units - Math.round(plannedHours * rate));
  return {
    arrivals: row.baseIncoming + approvedUnits,
    openingBacklog,
    rework: row.reworkUnits,
    demand: units,
    requiredHours,
    requiredFte: requiredHours === null ? null : requiredHours / 40,
    plannedHours,
    plannedFte: plannedHours / 40,
    gapHours,
    gapFte: gapHours === null ? null : gapHours / 40,
    gapUnits,
    approvedUnits,
    source: "DEMO_MODEL",
  };
}

async function accountForecast(
  access: PlanningAccess,
  input: Input,
  through: string,
) {
  const lastWeek = planningMonday(through);
  const firstWeek = planningMonday(input.start);
  const availableQueues = await visiblePlanningQueues(access);
  const queues = availableQueues.filter(
    (queue) => !input.queueId || queue.id === input.queueId,
  );
  if (input.queueId && !queues.length)
    throw new TRPCError({ code: "FORBIDDEN", message: "Queue access denied." });
  const scope = capacityScope(access);
  const queueIds = queues.map((queue) => queue.id);
  const timezone = access.bpo.timezone;
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const basis = [
    input.start,
    planningMonday(input.operatingDate),
    planningMonday(today),
  ].sort()[0]!;
  const cutoff = periodBounds(basis, basis, timezone).start;
  const historyStart = periodBounds(
    addPlanningDays(basis, -28),
    basis,
    timezone,
  ).start;
  const [plans, launches, workItems, attendance, staffing] = await Promise.all([
    db.pulseCapacityPlan.findMany({
      where: {
        ...scope,
        queueId: { in: queueIds },
        week: { gte: firstWeek, lte: lastWeek },
        ...(input.version === "working" ? {} : { status: "PUBLISHED" }),
      },
      orderBy: { version: "desc" },
    }),
    db.pulseLaunch.findMany({
      where: { ...scope, queueId: { in: queueIds }, status: "APPROVED" },
    }),
    db.pulseRecord.findMany({
      where: {
        ...access.where,
        ...currentRunSource(planningRun(access)),
        kind: "WORK_ITEM",
        occurredAt: { lt: cutoff },
      },
      select: {
        id: true,
        kind: true,
        workerId: true,
        teamId: true,
        occurredAt: true,
        payload: true,
      },
    }),
    capacityAttendance(access, queueIds, firstWeek, lastWeek),
    forecastStaffing(access, queues, input.start, through),
  ]);
  const latest = newest(plans);
  const demoPlans = newest(
    sceneCapacityPlans(access)
      .filter(
        (row) => input.version === "working" || row.status === "PUBLISHED",
      )
      .sort((a, b) => b.version - a.version),
  );
  const reference = referenceAccount(access);
  const explicit = input.version === "explicit";
  const forward = new Map(
    (explicit ? [] : modeledForward(access)).flatMap((week) =>
      week.queueRows.map(
        (row) => [key(row.queueId, week.weekStart), row] as const,
      ),
    ),
  );
  const demoLaunches = modeledLaunches(access);
  const workByQueue = new Map<
    string,
    { arrivedAt: number; completedAt: number }[]
  >();
  for (const record of workItems) {
    const payload = data(record);
    if (typeof payload.workTypeId !== "string") continue;
    const rows = workByQueue.get(payload.workTypeId) ?? [];
    rows.push({
      arrivedAt: Date.parse(String(payload.arrivedAt)),
      completedAt: Date.parse(String(payload.completedAt)),
    });
    workByQueue.set(payload.workTypeId, rows);
  }
  const days: ForecastDay[] = [];
  for (const queue of queues) {
    const queueModel = reference?.queues.find(
      (row) => row.id === queue.externalId,
    );
    const siblings = workByQueue.get(queue.id) ?? [];
    const actual = observedArrivals(siblings, +cutoff, +historyStart);
    const activeLaunches = launches.filter((row) => row.queueId === queue.id);
    const fixtureLaunches = demoLaunches.filter(
      (row) => row.queueId === queue.id && row.status === "APPROVED",
    );
    const queueScope = {
      accountId: access.account.id,
      accountName: access.account.name,
      queueId: queue.id,
      queueName: queue.name,
    };
    let backlog = queueModel
      ? explicit
        ? 0
        : (forward.get(key(queue.externalId, firstWeek))?.openingInventory ??
          queueModel.backlog ??
          0)
      : actual.backlog;
    let carryChange = 0;
    for (
      let week = firstWeek;
      week <= lastWeek;
      week = addPlanningDays(week, 7)
    ) {
      const planKey = key(queue.id, week);
      const livePlan = latest.get(planKey);
      const savedPlan = livePlan ?? demoPlans.get(planKey);
      const { approvedHours, scheduledHours } = attendance(queue.id, week);
      const plan = savedPlan
        ? {
            ...savedPlan,
            leaveHours: Math.min(
              savedPlan.grossHours - savedPlan.supportHours,
              Math.max(approvedHours, savedPlan.leaveHours),
            ),
          }
        : null;
      const projectedWeek = forward.get(key(queue.externalId, week));
      const activeReference =
        queueModel &&
        reference &&
        week >= planningMonday(reference.contractStartDate) &&
        week <= reference.contractEndDate;
      const modelArrivals = activeReference ? queueModel.inflow : null;
      const baselineArrivals = queueModel ? modelArrivals : actual.arrivals;
      const unitsPerHour =
        plan?.unitsPerHour ??
        projectedWeek?.effectiveRate ??
        queueModel?.rate ??
        (queue.standardMinutes > 0 ? 60 / queue.standardMinutes : 0);
      const baselineHours = explicit
        ? null
        : activeReference
          ? (projectedWeek?.supplyHours ??
            queueModel.assignedHeadcount * (reference?.prodFactor ?? 0) * 40)
          : scheduledHours;
      const useProjection =
        projectedWeek &&
        !livePlan &&
        !(input.version === "working" && savedPlan?.status === "DRAFT");
      const effectiveLaunches = useProjection
        ? activeLaunches
        : [
            ...activeLaunches,
            ...fixtureLaunches.filter(
              (row) =>
                !explicit || livePlan || !row.reference.startsWith("profile-"),
            ),
          ];
      const weeklyIntake = approvedLaunchUnits(effectiveLaunches, week);
      const estimate = useProjection
        ? fromReference(projectedWeek, weeklyIntake, carryChange, approvedHours)
        : forecastWeek({
            plan,
            baselineArrivals,
            baselineHours:
              baselineHours === null
                ? null
                : Math.max(0, baselineHours - approvedHours),
            unitsPerHour,
            backlog,
            baselineRework:
              activeReference && !explicit
                ? (projectedWeek?.reworkUnits ??
                  Math.round(
                    queueModel.inflow *
                      (reference?.historyProfile?.baseDefectRate ??
                        (reference?.forwardProfile?.defaultDefectRate ?? 6.2) /
                          100) *
                      0.5,
                  ))
                : 0,
            approvedUnits: weeklyIntake,
            source: activeReference
              ? explicit
                ? "DEMO_REFERENCE"
                : "DEMO_MODEL"
              : actual.arrivals === null
                ? "INSUFFICIENT"
                : "OBSERVED_BASELINE",
          });
      backlog =
        explicit && queueModel && estimate.gapUnits === null
          ? 0
          : estimate.gapUnits;
      carryChange =
        projectedWeek && backlog !== null
          ? backlog - projectedWeek.closingInventory
          : 0;
      for (const day of planningWeekdays(week)) {
        if (day < input.start || day > through) continue;
        const approvedByDay = effectiveLaunches.reduce(
          (sum, launch) =>
            sum +
            (launch.recurrence === "ONE_OFF"
              ? day === launch.startDate
                ? launch.units
                : 0
              : day >= launch.startDate &&
                  (!launch.endDate || day <= launch.endDate)
                ? launch.units / 5
                : 0),
          useProjection ? (estimate.approvedUnits - weeklyIntake) / 5 : 0,
        );
        days.push({
          ...queueScope,
          ...scaleWeekToDay(estimate, approvedByDay),
          date: day,
          forecastRate: unitsPerHour,
        });
      }
    }
  }
  return {
    days,
    staffing,
    queues: availableQueues.map(({ id, name }) => ({ id, name })),
  };
}

function summarizePeriod(period: string, rows: ForecastDay[]): PeriodSummary {
  const sources = new Set(rows.map((row) => row.source));
  const eligibleDays = new Set(rows.map((row) => row.date)).size;
  const summary = summarizeForecast(rows, eligibleDays);
  return {
    period,
    ...summary,
    eligibleDays,
    closingInventory: summary.gapUnits,
    source:
      sources.size === 1
        ? rows[0]!.source
        : sources.size
          ? "MIXED"
          : "INSUFFICIENT",
  };
}

function group<T>(rows: T[], keyFor: (row: T) => string) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyFor(row);
    const bucket = groups.get(key) ?? [];
    bucket.push(row);
    groups.set(key, bucket);
  }
  return groups;
}

export async function queryForecast(userId: string, input: Input) {
  const scopes = await visiblePlanningAccounts(userId, input);
  if (input.version === "working") scopes.forEach(requirePlanningEditor);
  const through = addPlanningDays(input.start, input.horizon * 7 - 1);
  const products = await Promise.all(
    scopes.map(async (scope) => {
      const [forecast, observed] = await Promise.all([
        accountForecast(scope, input, through),
        forecastObserved(scope, input.operatingDate),
      ]);
      return { ...forecast, observed };
    }),
  );
  const data = products.flatMap((product) => product.days);
  const periodFor = (row: ForecastDay) =>
    input.grain === "WEEK"
      ? addPlanningDays(
          input.start,
          Math.floor(
            (Date.parse(row.date) - Date.parse(input.start)) / 604_800_000,
          ) * 7,
        )
      : row.date.slice(0, 7);
  const totals: PeriodSummary[] = [];
  const accounts: (PeriodSummary & Pick<Scope, "accountId" | "accountName">)[] =
    [];
  const rows: (PeriodSummary & Scope)[] = [];
  for (const [period, periodRows] of [...group(data, periodFor)].sort(
    ([a], [b]) => a.localeCompare(b),
  )) {
    totals.push(summarizePeriod(period, periodRows));
    for (const [accountId, accountRows] of group(
      periodRows,
      (row) => row.accountId,
    )) {
      const { accountName } = accountRows[0]!;
      accounts.push({
        accountId,
        accountName,
        ...summarizePeriod(period, accountRows),
      });
      for (const [queueId, queueRows] of group(
        accountRows,
        (row) => row.queueId,
      ))
        rows.push({
          accountId,
          accountName,
          queueId,
          queueName: queueRows[0]!.queueName,
          ...summarizePeriod(period, queueRows),
        });
    }
  }
  return {
    rows,
    totals,
    accounts,
    currentWeek: summarizePeriod(
      input.start,
      data.filter((row) => row.date < addPlanningDays(input.start, 7)),
    ),
    horizonSummary: summarizePeriod(input.start, data),
    accountSummaries: [...group(data, (row) => row.accountId)].map(
      ([accountId, accountRows]) => ({
        accountId,
        accountName: accountRows[0]!.accountName,
        ...summarizePeriod(input.start, accountRows),
      }),
    ),
    queueSummaries: [...group(data, (row) => row.queueId)].map(
      ([queueId, queueRows]) => ({
        queueId,
        queueName: queueRows[0]!.queueName,
        accountName: queueRows[0]!.accountName,
        forecastRate: queueRows[0]!.forecastRate,
        ...summarizePeriod(input.start, queueRows),
      }),
    ),
    observed: summarizeObserved(
      products.flatMap((product) => product.observed),
      input.grain,
    ),
    staffing: {
      timezone: scopes[0]?.bpo.timezone ?? "UTC",
      hours: products.reduce((sum, product) => sum + product.staffing.hours, 0),
      intervals: products.flatMap((product) => product.staffing.intervals),
    },
    queues: products.flatMap((product) => product.queues),
    operatingDate: input.operatingDate,
    start: input.start,
    through,
  };
}
