import {
  evaluateLab,
  type LabApprovals,
  type LabBase,
  type LabParams,
} from "@/lib/pulse/decision-lab";

export const operatingWeek = {
  demand: 1200,
  regularCapacity: 1000,
  bookedRevenue: 12000,
  baseCost: 8400,
  ruleEligibleUnits: 80,
  ruleExecutionCost: 160,
} as const;

const params: LabParams = {
  headcount: 6,
  hours: 12,
  shrink: 0,
  rate: 20,
  volume: operatingWeek.demand,
  backlog: 0,
  unitCost: 30,
  donorPool: 4,
  pto: 0,
  referencePto: 0,
};

const base: LabBase = {
  capacity: operatingWeek.regularCapacity,
  demand: operatingWeek.demand,
  reworkUnits: 0,
  totalCost: operatingWeek.baseCost,
  revenue: operatingWeek.bookedRevenue,
};

const approvals: LabApprovals = {
  staff: 0,
  overtime: 0,
  capacityUnits: 0,
  directCost: 0,
  reworkUnits: 0,
  qualityCost: 0,
};

export const planningOptions = [
  {
    id: "current",
    label: "Keep the current plan",
    staff: 0,
    rules: false,
    note: "The existing team handles the work. The commitment still exceeds qualified capacity.",
  },
  {
    id: "reallocate",
    label: "Reallocate qualified staff",
    staff: 2,
    rules: false,
    note: "Two qualified people move for 12 hours each. The source team keeps enough capacity for its own work.",
  },
  {
    id: "combined",
    label: "Combine people and rules",
    staff: 2,
    rules: true,
    note: "Qualified staff cover 120 more items. Approved rules can cover 80 routine items while people review exceptions.",
  },
] as const;

export type PlanningOption = (typeof planningOptions)[number]["id"];

export function evaluatePlanningOption(id: PlanningOption) {
  const option =
    planningOptions.find((candidate) => candidate.id === id) ??
    planningOptions[0];
  const evaluated = evaluateLab(params, base, approvals, {
    donor: "eligible",
    staff: option.staff,
    overtime: 0,
  });
  const reassigned = evaluated.eligible
    ? evaluated.result.capacity - evaluated.baseline.capacity
    : 0;
  const rules =
    option.rules && evaluated.eligible ? operatingWeek.ruleEligibleUnits : 0;
  const capacity = evaluated.baseline.capacity + reassigned + rules;
  const additionalCost =
    (evaluated.eligible ? evaluated.incrementalCost : 0) +
    (rules ? operatingWeek.ruleExecutionCost : 0);

  return {
    option,
    capacity,
    reassigned,
    rules,
    gap: Math.max(0, operatingWeek.demand - capacity),
    donorCapacity: evaluated.donor.remainingCapacity,
    donorFloor: evaluated.donor.protectedDemand,
    additionalCost,
    margin: (1 - (base.totalCost + additionalCost) / base.revenue) * 100,
  };
}

export function previewLeaveResponse(response: "reassign" | "overtime") {
  const shortfall = 240;
  const unitsPerHour = params.rate / 4;
  const coverage =
    response === "reassign" ? 48 * unitsPerHour : 6 * 6 * unitsPerHour;
  return { shortfall, coverage, gap: shortfall - coverage };
}
