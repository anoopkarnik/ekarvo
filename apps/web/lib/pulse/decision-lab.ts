/**
 * Service-recovery scenario (prototype `evaluateScenario`): redeploy certified
 * donor staff and/or add overtime against the weekly capacity forecast.
 */
export type LabParams = {
  headcount: number;
  hours: number;
  shrink: number;
  rate: number;
  volume: number;
  backlog: number;
  unitCost: number;
  donorPool: number;
  pto: number;
  referencePto: number;
};
export type LabBase = {
  capacity: number;
  demand: number;
  reworkUnits: number;
  totalCost: number;
  revenue: number;
};
/** Approved actions already in the plan (service recovery, quality, programs). */
export type LabApprovals = {
  staff: number;
  overtime: number;
  capacityUnits: number;
  directCost: number;
  reworkUnits: number;
  qualityCost: number;
};
export type LabScenario = {
  donor: "eligible" | "restricted";
  staff: number;
  overtime: number;
};
export type LabReason =
  | "limits"
  | "empty"
  | "restricted"
  | "pool"
  | "protected"
  | null;

const roundCost = (value: number) => Math.round(value);

function state(
  p: LabParams,
  base: LabBase,
  approvals: LabApprovals,
  staff: number,
  overtime: number,
) {
  const unitHours = p.hours * (1 - p.pto / 100) * (1 - p.shrink);
  const rate = p.rate / 4;
  const capacity =
    base.capacity +
    (staff * unitHours + p.headcount * overtime) * rate +
    approvals.capacityUnits;
  const demand = base.demand - base.reworkUnits + approvals.reworkUnits;
  const gap = Math.max(0, demand - capacity);
  const totalCost =
    base.totalCost +
    roundCost(p.headcount * overtime * p.unitCost * 1.5) +
    roundCost(staff * p.hours * p.unitCost) +
    approvals.directCost +
    approvals.qualityCost;
  return {
    capacity,
    demand,
    gap,
    totalCost,
    exposure: Math.min(100, (100 * gap) / demand),
    margin: (100 * (base.revenue - totalCost)) / base.revenue,
  };
}

export function donorTeam(p: LabParams, committed: number, extra: number) {
  const headcount = p.donorPool + 4;
  const unitHours = p.hours * (1 - p.pto / 100) * (1 - p.shrink);
  const rate = p.rate / 4;
  const protectedDemand =
    headcount *
    p.hours *
    (1 - p.referencePto / 100) *
    (1 - p.shrink) *
    rate *
    0.75;
  const remainingCapacity = Math.max(
    0,
    (headcount - committed - extra) * unitHours * rate,
  );
  return {
    headcount,
    protectedDemand,
    remainingCapacity,
    gap: Math.max(0, protectedDemand - remainingCapacity),
  };
}

export function evaluateLab(
  p: LabParams,
  base: LabBase,
  approvals: LabApprovals,
  scenario: LabScenario,
) {
  const { staff, overtime } = scenario;
  let reason: LabReason = null;
  let remaining = 0;
  if (
    !Number.isFinite(staff) ||
    !Number.isFinite(overtime) ||
    !Number.isInteger(staff) ||
    staff < 0 ||
    overtime < 0 ||
    overtime + approvals.overtime > 5
  )
    reason = "limits";
  else if (!staff && !overtime) reason = "empty";
  else if (staff && scenario.donor !== "eligible") reason = "restricted";
  else if (staff + approvals.staff > p.donorPool) {
    reason = "pool";
    remaining = Math.max(0, p.donorPool - approvals.staff);
  }
  const donor = donorTeam(
    p,
    approvals.staff,
    Number.isFinite(staff) ? staff : 0,
  );
  if (!reason && staff && donor.gap > 0) reason = "protected";
  const baseline = state(
    p,
    base,
    approvals,
    approvals.staff,
    approvals.overtime,
  );
  const result = state(
    p,
    base,
    approvals,
    approvals.staff + (Number.isFinite(staff) ? staff : 0),
    approvals.overtime + (Number.isFinite(overtime) ? overtime : 0),
  );
  return {
    eligible: reason === null,
    reason,
    remaining,
    donor,
    baseline,
    result,
    incrementalCost: result.totalCost - baseline.totalCost,
  };
}
