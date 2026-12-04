import db from "@workspace/database/client";
import { prototypeAccountId } from "@workspace/database/pulse-prototype";
import { pulsePrototypeViews } from "@workspace/database/pulse-prototype-views";
import { accountAccess } from "./access";
import { forbidden } from "./frontline/scope";
import { demoKey } from "./prototype-views";

export const historyWindows = [
  "CTD",
  "YTD",
  "FYTD",
  "QTD",
  "MTD",
  "R13W",
  "R12M",
] as const;
export const horizons = [4, 8, 16, 26, 52] as const;
export const severities = [
  "gapFte",
  "gapPct",
  "slaRisk",
  "financialRisk",
] as const;

type Cell = {
  weekLabel: string;
  weekStart: string;
  childWeekIndex: number;
  gapFte: number;
  gapPct: number;
  score: number;
  level: "healthy" | "watch" | "risk" | "critical";
  revenueAtRisk: number;
  totalDemandUnits: number;
  grossIncoming: number;
  reworkUnits: number;
  effectiveSupplyFte: number;
  requiredFte: number;
  ptoPct: number;
};
export type LeadershipRow = {
  account: string;
  peakGapFte: number;
  earliestBreachIdx: number;
  earliestBreachLabel: string;
  cumulativeExposure: number;
  revenueAtRisk: number;
  priorityRank: number;
  confidenceRank: number;
  cells: Cell[];
};
type Point = {
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  weekCount?: number;
  eligibleDays?: number;
  childWeekIndex: number;
  requiredFte: number;
  effectiveSupplyFte: number;
  gapFte: number;
  netGapFte: number;
  grossUncoveredFte: number;
  reassignmentOpportunityFte: number;
  lockedSurplusFte: number;
  marginPct: number;
  contributors: {
    account: string;
    accountName: string;
    region: string;
    practice: string;
    requiredFte: number;
    supplyFte: number;
    gapFte: number;
    surplusFte: number;
    locked: boolean;
    signedPipelineUnits: number;
    queues: { name: string; skillTag: string }[];
    queueCount: number;
  }[];
};
type Forward = {
  range: [string, string];
  kpis: {
    peakGapFte: number;
    peakWeekLabel: string;
    peakWeekStart: string;
    cumulativeGapFteWeeks: number;
    slaAtRiskCount: number;
    earliestJeopardyName: string | null;
    earliestJeopardyWeek: string | null;
    totalRevRisk: number;
  };
  trajectory: Point[];
  matrix: Record<(typeof severities)[number], LeadershipRow[]>;
};
type History = {
  histFrom: string;
  histTo: string;
  kpis: {
    histRev: number;
    histContrib: number;
    histMargin: number | null;
    compareStatus: string;
    priorWeeks: number;
    currentWeeks: number;
    marginDeltaPts: number | null;
    recoverableOpp: number;
    histDefectRate: number | null;
  };
  economics: {
    histBridge: {
      recognizedRevenue: number;
      invoicedRevenue: number;
      accruedUnbilled: number;
      directLaborCost: number;
      supportCost: number;
      sharedOverhead: number;
      reworkCost: number;
      investmentCost: number;
      contribution: number;
      marginPct: number | null;
    };
    billingMix: {
      model: string;
      accounts: number;
      revenue: number;
      cost: number;
      marginPct: number;
    }[];
  };
};
export type InboxDecision = {
  id: string;
  account: string;
  accountName: string;
  queues: string;
  severity: string;
  urgency: string;
  issue: string;
  rootCause: string;
  owner: string;
  dueDate: string;
  status?: string;
  recommended: {
    rank: number;
    key: string;
    label: string;
    strategy: string;
    weeklyCost?: number;
  }[];
};
type Scope = {
  studies: Record<string, ExecutiveStudy[]>;
  accountCount: number;
  partialCount: number;
  dataset: { label: string; id: string; version: string };
  accounts: {
    id: string;
    name: string;
    region: string;
    practice: string;
    billingModel: string;
    slaTarget: number;
    priority: string;
    completeness: string;
    measurementConfidence: string;
    redeployable: boolean;
    redeployConstraint: string | null;
    baseHeadcount: number;
    weeklyVolume: number;
    shrink: number;
    prodFactor: number;
    queueCount: number;
    queues: {
      id: string;
      name: string;
      archetype: string;
      assignedHeadcount: number;
      rate: number;
      skillTag: string;
      inflow: number;
    }[];
  }[];
  inbox: InboxDecision[];
  briefing: {
    tag: string;
    tone: string;
    headline: string;
    detail: string;
    route?: string;
    focus?: string;
    decisionId?: string;
  }[];
  history52: {
    weekStart: string;
    headcount: number;
    productionFte: number;
    requiredFte: number;
  }[];
  waves: {
    waveId: string;
    source: string;
    label: string;
    count: number;
    personIds: string[];
    activeFrom: string;
    activeTo: string | null;
    reason: string;
    status: string;
  }[];
  history: Record<string, History>;
  forward: Record<string, Forward | null>;
};

/** Portfolio command center for the demo scope, one filter combination. */
export async function readLeadership(
  actor: string,
  input: {
    organizationId: string;
    accountId: string;
    portfolio: boolean;
    historyWindow: (typeof historyWindows)[number];
    compareTo: "plan" | "prior";
    horizonWeeks: (typeof horizons)[number];
    gran: "week" | "month";
    severity: (typeof severities)[number];
  },
) {
  const access = await accountAccess(
    actor,
    input.organizationId,
    input.accountId,
  );
  if (access.grant.role !== "COO_EXECUTIVE") forbidden();
  const key = demoKey(
    input.organizationId,
    input.accountId,
    access.bpo.demoDataVersion,
  );
  if (!key) return null;
  const scopes = (
    pulsePrototypeViews as unknown as { leadership: Record<string, Scope> }
  ).leadership;
  const scope = scopes[input.portfolio ? "all" : key];
  if (!scope) return null;
  const forward = scope.forward[`${input.horizonWeeks}|${input.gran}`] ?? null;
  const { history, studies, ...withForward } = scope;
  const { forward: _forward, ...rest } = withForward;
  void _forward;
  const accountIds = new Map(
    rest.accounts.map((row) => [
      row.id,
      prototypeAccountId(input.organizationId, row.id),
    ]),
  );
  // Recorded executive decisions (approved, deferred or rejected) per decision.
  const recorded = await db.pulseFrontlineEntry.findMany({
    where: {
      organizationId: input.organizationId,
      accountId: { in: [...accountIds.values()] },
      demoRun: access.bpo.demoRun,
      kind: "SIMULATION",
      details: { path: ["program"], equals: "executive" },
    },
    orderBy: { createdAt: "desc" },
    select: { status: true, details: true, createdAt: true },
  });
  // Planning decisions approved elsewhere (training, pilots, quality, service).
  const policyActions = await db.pulseFrontlineEntry.count({
    where: {
      organizationId: input.organizationId,
      accountId: { in: [...accountIds.values()] },
      demoRun: access.bpo.demoRun,
      kind: "SIMULATION",
      status: "APPROVED",
      NOT: { details: { path: ["program"], equals: "executive" } },
    },
  });
  const latest = new Map<string, { status: string; preset: string }>();
  for (const row of recorded) {
    const details = row.details as { candidate?: string; preset?: string };
    if (details.candidate && !latest.has(details.candidate))
      latest.set(details.candidate, {
        status: row.status,
        preset: details.preset ?? "",
      });
  }
  const statusName: Record<string, string> = {
    APPROVED: "approved",
    SAVED: "deferred",
    REJECTED: "rejected",
  };
  return {
    ...rest,
    actions: { policy: policyActions, directives: recorded.length },
    accounts: rest.accounts.map((row) => ({
      ...row,
      dbId: accountIds.get(row.id)!,
    })),
    inbox: rest.inbox.map((decision) => {
      const decided = latest.get(decision.id);
      return {
        ...decision,
        status: decided ? (statusName[decided.status] ?? "open") : "open",
        selectedPreset: decided?.preset ?? null,
        studies: studies[decision.id] ?? [],
      };
    }),
    scope: input.portfolio ? "all" : key,
    filters: input,
    history: history[`${input.historyWindow}|${input.compareTo}`]!,
    forward: forward
      ? {
          range: forward.range,
          kpis: forward.kpis,
          trajectory: forward.trajectory,
          matrix: forward.matrix[input.severity],
        }
      : null,
  };
}

export type ExecutiveStudy = {
  key: string;
  scenario: {
    account: string;
    donorAccount: string | null;
    donorQueue: string | null;
    targetQueue: string | null;
    redeployFte: number;
    hireFte: number;
    overtimeHoursPerPerson: number;
    automationGainPct: number;
    startWeekIndex: number;
    endWeekIndex: number;
    weeklyCost: number;
    label: string;
    transferCostBasis: string;
  };
  eligible: boolean;
  eligibilityReason: string;
  donorPoolNames: string[];
  nonOvertimeWeeklyCost: number;
  overtimeWeeklyCost: number;
  donorImpact: {
    accountName: string;
    queueName: string;
    window: string;
    returnWeek: string;
    supplyBeforeStart: number;
    supplyDuringStart: number;
    supplyAtReturn: number;
    peakGapBefore: number;
    peakGapAfter: number;
    marginBeforePct: number;
    marginAfterPct: number;
  } | null;
  baselinePeakGap: number;
  simulatedPeakGap: number;
  fteWeeksRecovered: number;
  remainingGapFteWeeks: number;
  baseMarginPct: number;
  simMarginPct: number;
  incremental16WkCost: number;
  timeToBenefit: string;
  bridge: {
    queueName: string;
    weekStart: string;
    supplyBasis: string;
    formulaBefore: string;
    formulaAfter: string;
    rows: [string, number, number][];
  } | null;
  economics: {
    accounts: {
      account: string;
      name: string;
      baseline: Record<string, number | null>;
      scenario: Record<string, number | null>;
      incrementalContribution: number;
    }[];
    portfolio: {
      baseline: Record<string, number | null>;
      scenario: Record<string, number | null>;
      incrementalContribution: number;
    };
  };
};

/** Exact studio result for one decision preset (portfolio snapshot). */
export function executivePreset(decisionId: string, presetKey: string) {
  const all = (
    pulsePrototypeViews as unknown as {
      leadership: Record<string, { studies: Record<string, ExecutiveStudy[]> }>;
    }
  ).leadership.all;
  return all?.studies[decisionId]?.find((row) => row.key === presetKey) ?? null;
}
