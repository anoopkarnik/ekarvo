import { ratio } from "./metrics";
import { hasFinancials, overtimeLimit } from "./policy";

/** Closed-loop decision journey shown in the Decision Lab. */
export const decisionStages = [
  "detect",
  "diagnose",
  "simulate",
  "decide",
  "act",
  "verify",
] as const;
export type DecisionStage = (typeof decisionStages)[number];
export const selectedStage = (value: string | null): DecisionStage =>
  decisionStages.includes(value as DecisionStage)
    ? (value as DecisionStage)
    : "detect";

export const recoveryWorkflows = [
  "SERVICE_RECOVERY",
  "QUALITY_RECOVERY",
  "MARGIN_RECOVERY",
] as const;
export type RecoveryWorkflow = (typeof recoveryWorkflows)[number];
/** Workflows a role may open. Margin recovery needs financial access. */
export const workflowsFor = (role: string): RecoveryWorkflow[] =>
  recoveryWorkflows.filter(
    (w) => w !== "MARGIN_RECOVERY" || hasFinancials(role),
  );
export const selectedWorkflow = (
  value: string | null,
  role: string,
): RecoveryWorkflow => {
  const allowed = workflowsFor(role);
  return allowed.includes(value as RecoveryWorkflow)
    ? (value as RecoveryWorkflow)
    : allowed[0]!;
};

/** Where an intervention currently sits in the journey. Scenarios without one await a decision. */
export function stageForStatus(status?: string | null): DecisionStage {
  if (status === "APPROVED" || status === "IN_PROGRESS") return "act";
  if (["COMPLETED", "VERIFIED", "RETURNED", "INSUFFICIENT_EVIDENCE"].includes(status ?? "")) return "verify";
  return "decide";
}

export const coveragePct = (m: {
  capacityHours: number;
  demandHours: number;
}) => ratio(m.capacityHours, m.demandHours);

/** Effective weekly overtime authorization for a role on this client. */
export const roleOvertimeLimit = (
  role: string,
  limits: Partial<Record<string, number>>,
) => Math.min(overtimeLimit(role), limits[role] ?? overtimeLimit(role));

export type BridgeStep = {
  key: "revenue" | "labor" | "overhead" | "contribution";
  value: number;
  start: number;
  end: number;
};
/** Revenue → labor → overhead → contribution, as cumulative waterfall segments. */
export function marginBridge(finance: {
  revenue: number;
  labor: number;
  overhead: number;
}): BridgeStep[] {
  const afterLabor = finance.revenue - finance.labor,
    contribution = afterLabor - finance.overhead;
  return [
    { key: "revenue", value: finance.revenue, start: 0, end: finance.revenue },
    {
      key: "labor",
      value: -finance.labor,
      start: afterLabor,
      end: finance.revenue,
    },
    {
      key: "overhead",
      value: -finance.overhead,
      start: contribution,
      end: afterLabor,
    },
    {
      key: "contribution",
      value: contribution,
      start: Math.min(0, contribution),
      end: Math.max(0, contribution),
    },
  ];
}

/** Lever values that differ from their neutral defaults, for side-by-side comparison. */
export function changedLevers(parameters: Record<string, unknown>) {
  return Object.entries(parameters).filter(
    ([, v]) => v !== undefined && v !== 0 && v !== false && v !== "",
  );
}
