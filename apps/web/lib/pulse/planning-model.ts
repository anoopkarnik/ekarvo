const DAY_MS = 86_400_000;
const WORKDAY_HOURS = 8;

export function addPlanningDays(day: string, offset: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function isPlanningDate(day: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(`${day}T00:00:00Z`)) &&
    addPlanningDays(day, 0) === day
  );
}

export function planningMonday(day: string) {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addPlanningDays(day, -((weekday + 6) % 7));
}

export const planningWeekdays = (week: string) =>
  Array.from({ length: 5 }, (_, index) => addPlanningDays(week, index));

export type LaunchDemand = {
  status: string;
  startDate: string;
  endDate: string | null;
  recurrence: "ONE_OFF" | "WEEKLY";
  units: number;
};

export function approvedLaunchUnits(
  launches: readonly LaunchDemand[],
  week: string,
) {
  const days = planningWeekdays(week);
  return launches.reduce((sum, launch) => {
    if (launch.status !== "APPROVED") return sum;
    if (launch.recurrence === "ONE_OFF")
      return sum + (days.includes(launch.startDate) ? launch.units : 0);
    const active = days.filter(
      (day) =>
        day >= launch.startDate && (!launch.endDate || day <= launch.endDate),
    );
    return sum + (launch.units * active.length) / days.length;
  }, 0);
}

export type PlanningAmounts = {
  arrivals: number;
  openingBacklog: number;
  rework: number;
  unitsPerHour: number;
  grossHours: number;
  leaveHours: number;
  supportHours: number;
};

export type ForecastSource =
  | "PUBLISHED"
  | "DRAFT"
  | "DEMO_MODEL"
  | "DEMO_REFERENCE"
  | "OBSERVED_BASELINE"
  | "INSUFFICIENT";

export function forecastWeek(input: {
  baselineArrivals: number | null;
  baselineHours: number | null;
  unitsPerHour: number;
  backlog: number | null;
  baselineRework?: number;
  approvedUnits: number;
  source: Exclude<ForecastSource, "PUBLISHED" | "DRAFT">;
  plan:
    | (PlanningAmounts & {
        launchUnitsAtSave: number;
        status?: "PUBLISHED" | "DRAFT";
      })
    | null;
}) {
  const { plan, approvedUnits } = input;
  const intakeIncrease = approvedUnits - (plan?.launchUnitsAtSave ?? 0);
  const startingArrivals = plan?.arrivals ?? input.baselineArrivals;
  const arrivals =
    startingArrivals === null
      ? null
      : Math.max(0, startingArrivals + intakeIncrease);
  const openingBacklog = plan?.openingBacklog ?? input.backlog;
  const rework = plan?.rework ?? input.baselineRework ?? 0;
  const rate = plan?.unitsPerHour ?? input.unitsPerHour;
  const demand =
    arrivals === null || openingBacklog === null
      ? null
      : arrivals + openingBacklog + rework;
  const requiredHours = demand === null || rate <= 0 ? null : demand / rate;
  const plannedHours = plan
    ? plan.grossHours - plan.leaveHours - plan.supportHours
    : input.baselineHours;
  const gapHours =
    requiredHours === null || plannedHours === null
      ? null
      : Math.max(0, requiredHours - plannedHours);
  const weekHours = WORKDAY_HOURS * 5;
  return {
    arrivals,
    openingBacklog,
    rework,
    demand,
    requiredHours,
    requiredFte: requiredHours === null ? null : requiredHours / weekHours,
    plannedHours,
    plannedFte: plannedHours === null ? null : plannedHours / weekHours,
    gapHours,
    gapFte: gapHours === null ? null : gapHours / weekHours,
    gapUnits: gapHours === null ? null : gapHours * rate,
    approvedUnits,
    source: (plan
      ? (plan.status ?? "PUBLISHED")
      : input.source) as ForecastSource,
  };
}

export type QueueForecastWeek = ReturnType<typeof forecastWeek>;
type ForecastTotals = Pick<
  QueueForecastWeek,
  | "arrivals"
  | "openingBacklog"
  | "rework"
  | "demand"
  | "requiredHours"
  | "plannedHours"
  | "gapHours"
  | "gapUnits"
  | "approvedUnits"
>;

export function summarizeForecast(
  rows: readonly ForecastTotals[],
  workdays: number,
) {
  const total = (key: keyof ForecastTotals) =>
    rows.length && rows.every((row) => row[key] !== null)
      ? rows.reduce((value, row) => value + (row[key] ?? 0), 0)
      : null;
  const fte = (hours: number | null) =>
    hours === null || workdays === 0
      ? null
      : hours / (workdays * WORKDAY_HOURS);
  const requiredHours = total("requiredHours");
  const plannedHours = total("plannedHours");
  const gapHours = total("gapHours");
  const knownPlannedHours = rows.reduce(
    (value, row) => value + (row.plannedHours ?? 0),
    0,
  );
  const knownGapHours = rows.reduce(
    (value, row) => value + (row.gapHours ?? 0),
    0,
  );
  const knownGapUnits = rows.reduce(
    (value, row) => value + (row.gapUnits ?? 0),
    0,
  );
  return {
    arrivals: total("arrivals"),
    openingInventory: total("openingBacklog"),
    rework: total("rework"),
    demand: total("demand"),
    requiredHours,
    requiredFte: fte(requiredHours),
    plannedHours,
    plannedFte: fte(plannedHours),
    gapUnits: total("gapUnits"),
    gapFte: fte(gapHours),
    knownSupplyDays: rows.filter((row) => row.plannedHours !== null).length,
    totalQueueDays: rows.length,
    knownPlannedFte: fte(knownPlannedHours) ?? 0,
    knownGapUnits,
    grossUncoveredFte: fte(knownGapHours) ?? 0,
    netGapFte:
      requiredHours === null || plannedHours === null
        ? null
        : fte(Math.max(0, requiredHours - plannedHours)),
    approvedUnits: total("approvedUnits"),
  };
}

const cents = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export function comparePricing(input: {
  basisRevenue: number;
  basisCost: number;
  discountPct: number;
  marginFloor: number;
  downsideCost: number;
  savings: number;
  gainsharePct: number;
}) {
  const {
    basisRevenue,
    basisCost,
    discountPct,
    marginFloor,
    downsideCost,
    savings,
    gainsharePct,
  } = input;
  const discountedRevenue = cents(basisRevenue * (1 - discountPct / 100));
  const savingsApplied = Math.min(savings, basisCost + downsideCost);
  const scenarioCost = cents(basisCost + downsideCost - savingsApplied);
  const contribution = cents(discountedRevenue - scenarioCost);
  const marginPct =
    discountedRevenue > 0 ? (contribution / discountedRevenue) * 100 : null;
  const clientGainshare = cents((savingsApplied * gainsharePct) / 100);
  const retainedSavings = cents(savingsApplied - clientGainshare);
  const gainshareRevenue = cents(basisRevenue - clientGainshare);
  return {
    baseContribution: cents(basisRevenue - basisCost),
    discountedRevenue,
    scenarioCost,
    contribution,
    marginPct,
    meetsFloor: marginPct === null ? null : marginPct >= marginFloor,
    maxDiscountDollars: cents(
      Math.max(0, basisRevenue - scenarioCost / (1 - marginFloor / 100)),
    ),
    clientGainshare,
    retainedSavings,
    gainshareRevenue,
    gainshareContribution: cents(gainshareRevenue - scenarioCost),
    gainshareMarginPct:
      gainshareRevenue > 0
        ? ((gainshareRevenue - scenarioCost) / gainshareRevenue) * 100
        : null,
  };
}

export type InvoiceBasis = "volume-fte" | "seat" | "unit" | "hourly" | "flat";
export type InvoiceInputs = {
  basis: string;
  rate: number;
  units?: number;
  target?: number;
  days?: number;
  seats?: number;
  minutes?: number;
};

export function modelInvoiceLine(line: InvoiceInputs) {
  const quantity = (() => {
    switch (line.basis as InvoiceBasis) {
      case "volume-fte":
        return line.target && line.days && line.units !== undefined
          ? line.units / (line.target * line.days)
          : null;
      case "seat":
        return line.seats ?? null;
      case "unit":
        return line.units ?? null;
      case "hourly":
        return line.minutes === undefined ? null : line.minutes / 60;
      case "flat":
        return 1;
      default:
        return null;
    }
  })();
  return {
    quantity,
    entitlement: quantity === null ? null : cents(quantity * line.rate),
  };
}
