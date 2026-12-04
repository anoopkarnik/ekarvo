import db from "@workspace/database/client";
import {
  prototypeAccountId,
  prototypeQueueId,
  pulsePrototype,
} from "@workspace/database/pulse-prototype";
import { pulsePrototypeViews } from "@workspace/database/pulse-prototype-views";
import { accountAccess } from "./access";
import { forbidden } from "./frontline/scope";
import { capacityScope } from "./planning-scope";
import {
  evaluateLab,
  type LabApprovals,
  type LabBase,
  type LabParams,
  type LabScenario,
} from "./decision-lab";

export type PerformanceCohort = {
  team: string;
  leads: number;
  reports: number;
  units: number;
  paid: number;
  productive: number;
  leave: number;
  downtime: number;
  training: number;
  support: number;
  idle: number;
  skillWait: number;
  work: number[];
  standardHours: number;
  weightedUnits: number;
  rawRate: number;
  index: number;
  grossUtilization: number;
  netUtilization: number;
};
export type PerformanceView = {
  week: string;
  period: string;
  teams: string[];
  teamFilter: string;
  types: {
    label: string;
    skill: string;
    weight: number;
    standardMinutes: number;
  }[];
  cohorts: PerformanceCohort[];
  total: PerformanceCohort;
  people: number;
};
type Study = {
  teams: string[];
  views: Record<string, PerformanceView>;
  context: {
    name: string;
    queue: string;
    team: string;
    unitsPerHour: number;
    standardMinutes: number;
    reworkUnits: number;
    reworkHours: number;
  };
};

/** Prototype account key for a seeded demo account, when the dataset matches. */
export function demoKey(
  organizationId: string,
  accountId: string,
  demoDataVersion: string | null,
) {
  if (demoDataVersion !== pulsePrototypeViews.meta.datasetVersion) return null;
  return (
    pulsePrototype.accounts.find(
      (row) => prototypeAccountId(organizationId, row.id) === accountId,
    )?.id ?? null
  );
}

/**
 * Performance explorer: the synthetic closed-week cohort study plus, for the
 * deep-execution account, the 100-operator reference roster and its pods.
 */
export async function readPerformance(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const study = key
    ? (pulsePrototypeViews.performance as unknown as Record<string, Study>)[key]
    : undefined;
  if (!key || !study) return null;
  const deep = key === pulsePrototype.meta.deepExecutionAccount;
  return {
    key,
    study,
    operators: deep ? pulsePrototype.meridian.operators : [],
    pods: deep
      ? pulsePrototype.meridian.seniorOperators.map(({ id, name, team }) => ({
          id,
          name,
          team,
        }))
      : [],
  };
}

type OpsQueue = {
  id: string;
  name: string;
  archetype: string;
  standardRate: number;
  backlog: number;
  weeklyInflow: number;
  phase: string;
  refHeadcount: number;
  podIds: string[];
  podShares: Record<string, number>;
  primaryPodName: string;
  podTeam: string;
  planStatus: string;
  dueUnits: number;
  effectiveRate: number;
  requiredHours: number;
  requiredFte: number;
  refGrossHours: number;
  refPtoHours: number;
  refSupportHours: number;
  refNetHours: number;
  refCapacityUnits: number;
  authoredHours: number | null;
  gapUnits: number | null;
  refGapUnits: number;
  refGapHours: number;
  openWorkCount: number;
  flaggedOps: number;
  backlogRatio: number;
  riskLevel: string;
  targetSla?: string;
  leadSupervisor?: string;
};
type OpsPod = {
  id: string;
  name: string;
  team: string;
  operatorCount: number;
  queuesCount: number;
  queueIds: string[];
  totalInflow: number;
  totalBacklog: number;
  requiredHours: number;
  refNetHours: number;
  authoredHours: number;
  authoredQueueCount: number;
  refGapHours: number;
  refGapUnits: number;
  avgSkillScore: number;
  avgAttainmentPct: number;
  qaFlaggedCount: number;
  renewalDueCount: number;
  liveCertifiedCount: number;
};
type OpsWeek = {
  week: string;
  ptoPct: number;
  leads: { id: string; name: string; role: string }[];
  queues: OpsQueue[];
  pods: OpsPod[];
  archetypes: {
    name: string;
    phase: string;
    operatorCount: number;
    queueCount: number;
    weeklyInflow: number;
    qualifiedCount: number;
    guidedCount: number;
    renewalDueCount: number;
    avgSkillScore: number;
  }[];
  summary: Record<string, number>;
};
export type OperationsModel = OpsWeek;

/**
 * Operations command model (45 queues, 4 senior pods) for a planning week, with
 * the repo's live capacity plans and open work overlaid on the baseline snapshot.
 */
export async function readOperations(
  actor: string,
  scope: { organizationId: string; accountId: string; week: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    !["OPS_MANAGER", "COO_EXECUTIVE", "TEAM_LEAD"].includes(access.grant.role)
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  if (key !== pulsePrototype.meta.deepExecutionAccount) return null;
  const weeks = pulsePrototypeViews.operations as unknown as Record<
    string,
    OpsWeek
  >;
  const base = weeks[scope.week] ?? weeks["2026-11-09"]!;
  const queueId = (id: string) =>
    prototypeQueueId(scope.organizationId, key, id);
  const [plans, work] = await Promise.all([
    db.pulseCapacityPlan.findMany({
      where: { ...capacityScope(access), week: base.week },
      orderBy: { version: "desc" },
    }),
    db.pulseFrontlineEntry.findMany({
      where: {
        organizationId: scope.organizationId,
        accountId: scope.accountId,
        kind: "WORK",
        status: { notIn: ["CLOSED", "AWAITING_QA"] },
      },
      select: { workTypeId: true, status: true },
    }),
  ]);
  const queues = base.queues.map((queue) => {
    const plan = plans.find((row) => row.queueId === queueId(queue.id));
    const open = work.filter((row) => row.workTypeId === queueId(queue.id));
    const authoredHours = plan
      ? Math.max(0, plan.grossHours - plan.leaveHours - plan.supportHours)
      : null;
    const demand = plan
      ? plan.arrivals + plan.openingBacklog + plan.rework
      : queue.dueUnits;
    const rate = plan?.unitsPerHour ?? queue.effectiveRate;
    const gapUnits =
      authoredHours === null
        ? null
        : Math.max(0, Math.round(demand - authoredHours * rate));
    // Prototype risk rule: authored gap, roster gap beyond 10% of inflow, or escalations.
    const riskLevel =
      (gapUnits ?? 0) > 0 ||
      queue.refGapUnits > Math.max(80, queue.weeklyInflow * 0.1) ||
      open.some((row) => row.status === "ESCALATED")
        ? "Action needed"
        : queue.backlogRatio >= 0.3 || queue.flaggedOps > 0
          ? "Monitor"
          : "Healthy";
    return {
      ...queue,
      repoId: queueId(queue.id),
      planStatus: plan
        ? plan.status === "PUBLISHED"
          ? "Published"
          : "Draft"
        : queue.planStatus,
      authoredHours,
      gapUnits,
      openWorkCount: open.length,
      riskLevel,
    };
  });
  const pods = base.pods.map((pod) => {
    const podQueues = queues.filter((queue) => queue.podIds.includes(pod.id));
    const authored = podQueues.filter((queue) => queue.authoredHours !== null);
    return {
      ...pod,
      authoredQueueCount: authored.length,
      authoredHours:
        Math.round(
          authored.reduce(
            (sum, queue) =>
              sum + (queue.authoredHours ?? 0) * (queue.podShares[pod.id] ?? 0),
            0,
          ) * 10,
        ) / 10,
    };
  });
  const authoredQueues = queues.filter((queue) => queue.authoredHours !== null);
  const fixtureQueues = new Map(
    pulsePrototype.meridian.queues.map((queue) => [queue.id, queue]),
  );
  return {
    ...base,
    queues: queues.map((queue) => ({
      ...queue,
      targetSla: (
        fixtureQueues.get(queue.id) as { targetSla?: string } | undefined
      )?.targetSla,
      leadSupervisor: (
        fixtureQueues.get(queue.id) as { leadSupervisor?: string } | undefined
      )?.leadSupervisor,
    })),
    pods,
    summary: <Record<string, number>>{
      ...base.summary,
      authoredQueues: authoredQueues.length,
      totalAuthoredHours:
        Math.round(
          authoredQueues.reduce(
            (sum, queue) => sum + (queue.authoredHours ?? 0),
            0,
          ) * 10,
        ) / 10,
      publishedQueues: queues.filter(
        (queue) => queue.planStatus === "Published",
      ).length,
      atRiskQueues: queues.filter(
        (queue) => queue.riskLevel === "Action needed",
      ).length,
    },
    gapHealth: (
      pulsePrototypeViews.accountMetrics as Record<
        string,
        {
          name: string;
          primaryQueue: string | null;
          queuesCount: number;
          backlog: number;
          gap: number;
          exposure: number;
        }
      >
    )[key],
    batches: (pulsePrototypeViews.queueBatches as Record<string, unknown[]>)[
      key
    ] as {
      id: string;
      workType: string;
      requiredSkill: string;
      units: number;
      priority: string;
      due: string;
      ageDays: number;
      owner: string;
      ownerName: string;
      source: string;
    }[],
    leadsRoster: (
      (
        pulsePrototypeViews.rosters as Record<
          string,
          { id: string; name: string; team: string; role: string }[]
        >
      )[key] ?? []
    ).filter((person) => person.role === "Working lead"),
    roster: pulsePrototypeViews.effectiveRoster as unknown as {
      id: string;
      name: string;
      supervisorId: string;
      queueId: string;
      archetype: string;
      shift: string;
      effectiveSkillScore: number;
      effectiveProficiency: string;
      credentialState: string;
      credentialExpires: string;
      effectiveStatus: string;
    }[],
  };
}

type RosterSkill = {
  name: string;
  workType: string;
  proficiency: string;
  expires: string;
  lastPracticed: string;
};
type RosterPerson = {
  id: string;
  name: string;
  team: string;
  role: string;
  shift: string;
  supervisor: string | null;
  credentialExpiry: string;
  lastPracticed: string;
  skills: RosterSkill[];
};
type TrainingModel = {
  label: string;
  target: { label: string; skill: string };
  defaultCandidate: string | null;
  candidates: { id: string; name: string; team: string; shift: string }[];
  options: Record<
    string,
    {
      summary: string;
      eligible: boolean;
      reason: string;
      effects: { capacityUnits: number; directCost: number };
      shiftWait: number;
      releasedHours: number;
      projectedGapReduction: number;
    }
  >;
};

/** Skills & development: synthetic roster, coverage, training simulation, evidence. */
export async function readDevelop(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const study = key
    ? (pulsePrototypeViews.performance as unknown as Record<string, Study>)[key]
    : undefined;
  if (!key || !study) return null;
  const deep = key === pulsePrototype.meta.deepExecutionAccount;
  const sample = (
    pulsePrototype.quality as Record<
      string,
      { current: { category: string | null }[] }
    >
  )[key]?.current;
  const approved = await db.pulseFrontlineEntry.findFirst({
    where: {
      ...scope,
      demoRun: access.bpo.demoRun,
      kind: "SIMULATION",
      status: "APPROVED",
    },
    select: { subject: true, details: true },
  });
  const weeks = pulsePrototypeViews.operations as unknown as Record<
    string,
    OpsWeek
  >;
  return {
    key,
    context: study.context,
    performance: study.views["latest|all"]!,
    roster:
      (
        pulsePrototypeViews.rosters as unknown as Record<string, RosterPerson[]>
      )[key] ?? [],
    training: (
      pulsePrototypeViews.training as unknown as Record<string, TrainingModel>
    )[key],
    audit: sample
      ? {
          audited: sample.length,
          defects: sample.filter((row) => row.category !== null).length,
        }
      : null,
    approved: approved
      ? {
          label: approved.subject,
          details: approved.details as Record<string, unknown>,
        }
      : null,
    archetypes: deep ? pulsePrototype.meridian.archetypes : [],
    operators: deep ? pulsePrototype.meridian.operators : [],
    readiness: deep ? (weeks["2026-11-09"]?.archetypes ?? []) : [],
    watchlist: deep
      ? (
          pulsePrototypeViews.effectiveRoster as unknown as {
            id: string;
            name: string;
            supervisor: string;
            archetype: string;
            effectiveSkillScore: number;
            effectiveProficiency: string;
            credentialState: string;
            credentialExpires: string;
          }[]
        ).filter((operator) => operator.credentialState !== "Current")
      : [],
  };
}

/** Human–AI redesign basis for a demo account and any approved pilot simulation. */
export async function readRedesign(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const study = key
    ? (
        pulsePrototypeViews.performance as unknown as Record<
          string,
          Study & {
            context: {
              basis: {
                volume: number;
                rate: number;
                revenue: number;
                unitCost: number;
              };
            };
          }
        >
      )[key]
    : undefined;
  if (!key || !study) return null;
  const approved = await db.pulseFrontlineEntry.findMany({
    where: {
      ...scope,
      demoRun: access.bpo.demoRun,
      kind: "SIMULATION",
      status: "APPROVED",
    },
    select: { subject: true, details: true },
  });
  return {
    key,
    accountName: study.context.name,
    basis: {
      ...study.context.basis,
      queue: study.context.queue,
      team: study.context.team,
    },
    approvedPilot:
      approved.find(
        (row) => (row.details as { program?: string }).program === "pilot",
      )?.subject ?? null,
  };
}

export type DecisionReceipt = {
  id: string;
  type: "simulation" | "challenge" | "handoff" | "automation";
  label: string;
  status: string;
  detail: string;
  at: string;
};

/**
 * Intervention receipts and decision log: every recorded planning decision in
 * the account (simulations, plan challenges, batch handoffs, automation reviews).
 */
export async function readDecisionLog(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const run = { ...scope, demoRun: access.bpo.demoRun };
  const [entries, studies] = await Promise.all([
    db.pulseFrontlineEntry.findMany({
      where: {
        ...run,
        OR: [
          { kind: "SIMULATION" },
          {
            kind: "CHALLENGE",
            status: { in: ["ACCEPTED", "REJECTED", "SUPERSEDED"] },
          },
          { kind: "HANDOVER", subject: { not: "Shift handoff" } },
        ],
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    }),
    db.pulseAutomationStudy.findMany({
      where: { ...run, status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        name: true,
        taskStep: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);
  const receipts: DecisionReceipt[] = [
    ...entries.map((entry) => {
      const details = (entry.details ?? {}) as Record<string, unknown>;
      const type =
        entry.kind === "SIMULATION"
          ? ("simulation" as const)
          : entry.kind === "CHALLENGE"
            ? ("challenge" as const)
            : ("handoff" as const);
      return {
        id: entry.id,
        type,
        label:
          entry.kind === "CHALLENGE"
            ? `${details.volume ?? entry.subject}`
            : entry.subject,
        status: entry.status,
        detail: String(
          details.summary ?? details.note ?? details.rejection ?? "",
        ),
        at: entry.updatedAt.toISOString(),
      };
    }),
    ...studies.map((study) => ({
      id: study.id,
      type: "automation" as const,
      label: study.name,
      status: study.status,
      detail: study.taskStep,
      at: study.createdAt.toISOString(),
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));
  return { receipts, leadership: access.grant.role === "COO_EXECUTIVE" };
}

type QualityCalc = {
  projectedDefectRate: number;
  reworkUnits: number;
  reworkCost: number;
  qualityCost: number;
  gap: number;
  totalCost: number;
};
type QualityModel = {
  audited: number;
  defects: number;
  headcount: number;
  defectRate: number;
  subsets: Record<
    string,
    {
      current: QualityCalc;
      withoutReworkGap: number;
      options: Record<
        string,
        {
          option: { label: string; reduction: number; cost: number };
          eligible: boolean;
          result: QualityCalc;
          incrementalCost: number;
        }
      >;
    }
  >;
};
export type QualitySample = {
  sourceId: string;
  transactionId: string;
  employeeId: string;
  workType: string;
  cohort: string;
  sopVersion: string;
  category: string | null;
  severity: string | null;
  evidence: string;
};

/** Quality intelligence: audit samples, rework impact and corrective actions. */
export async function readQuality(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const model = key
    ? (pulsePrototypeViews.quality as unknown as Record<string, QualityModel>)[
        key
      ]
    : undefined;
  const samples = key
    ? (
        pulsePrototype.quality as unknown as Record<
          string,
          { current: QualitySample[]; prior: QualitySample[] }
        >
      )[key]
    : undefined;
  const study = key
    ? (pulsePrototypeViews.performance as unknown as Record<string, Study>)[key]
    : undefined;
  if (!key || !model || !samples || !study) return null;
  const decisions = await db.pulseFrontlineEntry.findMany({
    where: {
      ...scope,
      demoRun: access.bpo.demoRun,
      kind: "SIMULATION",
      status: "APPROVED",
    },
    select: { details: true },
  });
  const approved = ["coaching", "sop", "audits"].filter((action) =>
    decisions.some((row) => {
      const details = row.details as { program?: string; candidate?: string };
      return details.program === "quality" && details.candidate === action;
    }),
  );
  const subset = model.subsets[approved.join(",")] ?? model.subsets[""]!;
  return {
    key,
    accountName: study.context.name,
    audited: model.audited,
    defects: model.defects,
    headcount: model.headcount,
    defectRate: model.defectRate,
    approved,
    ...subset,
    samples,
    eligible: {
      current: study.views["latest|all"]!.total.units,
      prior: study.views["prior|all"]!.total.units,
    },
  };
}

type LabSnapshot = {
  params: LabParams & { name: string; process: string; queue: string };
  base: LabBase & { gap: number };
};

/** Decision lab inputs for a demo account: parameters, baseline and approvals. */
export async function readLab(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (
    access.grant.role !== "OPS_MANAGER" &&
    access.grant.role !== "COO_EXECUTIVE"
  )
    forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const lab = key
    ? (pulsePrototypeViews.lab as unknown as Record<string, LabSnapshot>)[key]
    : undefined;
  const quality = key
    ? (pulsePrototypeViews.quality as unknown as Record<string, QualityModel>)[
        key
      ]
    : undefined;
  if (!key || !lab || !quality) return null;
  const rows = await db.pulseFrontlineEntry.findMany({
    where: { ...scope, demoRun: access.bpo.demoRun, kind: "SIMULATION" },
    select: { status: true, details: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  return { key, ...lab, ...labApprovals(rows, lab, quality) };
}

type SimulationRow = { status: string; details: unknown };
/** Planning effects of approved simulations, as the prototype's history applies them. */
export function labApprovals(
  rows: SimulationRow[],
  lab: LabSnapshot,
  quality: QualityModel,
) {
  const details = (row: SimulationRow) =>
    row.details as {
      program?: string;
      candidate?: string;
      staff?: number;
      overtime?: number;
      capacityUnits?: number;
      cost?: number;
      gap?: number;
    };
  const approved = rows.filter((row) => row.status === "APPROVED").map(details);
  const service = approved.filter((row) => row.program === "service");
  const programs = approved.filter(
    (row) => row.program === "training" || row.program === "pilot",
  );
  const actions = ["coaching", "sop", "audits"].filter((action) =>
    approved.some(
      (row) => row.program === "quality" && row.candidate === action,
    ),
  );
  const subset = quality.subsets[actions.join(",")] ?? quality.subsets[""]!;
  const approvals: LabApprovals = {
    staff: service.reduce((sum, row) => sum + (row.staff ?? 0), 0),
    overtime: service.reduce((sum, row) => sum + (row.overtime ?? 0), 0),
    capacityUnits: programs.reduce(
      (sum, row) => sum + (row.capacityUnits ?? 0),
      0,
    ),
    directCost: programs.reduce((sum, row) => sum + (row.cost ?? 0), 0),
    reworkUnits: subset.current.reworkUnits,
    qualityCost: subset.current.totalCost - lab.base.totalCost,
  };
  const saved = rows
    .filter(
      (row) => row.status === "SAVED" && details(row).program === "service",
    )
    .slice(0, 5)
    .map((row) => {
      const d = details(row);
      return {
        staff: d.staff ?? 0,
        overtime: d.overtime ?? 0,
        gap: d.gap ?? 0,
        cost: d.cost ?? 0,
      };
    });
  return { approvals, saved };
}

/** Server-side recheck of a service-recovery scenario before it is approved. */
export async function checkServiceScenario(
  tx: Pick<typeof db, "pulseFrontlineEntry">,
  scope: { organizationId: string; accountId: string; demoRun: number },
  demoDataVersion: string | null,
  scenario: LabScenario,
) {
  const key = demoKey(scope.organizationId, scope.accountId, demoDataVersion);
  const lab = key
    ? (pulsePrototypeViews.lab as unknown as Record<string, LabSnapshot>)[key]
    : undefined;
  const quality = key
    ? (pulsePrototypeViews.quality as unknown as Record<string, QualityModel>)[
        key
      ]
    : undefined;
  if (!lab || !quality)
    return { eligible: false as const, reason: "unavailable" as const };
  const rows = await tx.pulseFrontlineEntry.findMany({
    where: { ...scope, kind: "SIMULATION" },
    select: { status: true, details: true },
  });
  const { approvals } = labApprovals(rows, lab, quality);
  return evaluateLab(lab.params, lab.base, approvals, scenario);
}

/** Workspace settings reference: account profile, planning inputs and scenes. */
export async function readSettingsReference(
  actor: string,
  scope: { organizationId: string; accountId: string },
) {
  const access = await accountAccess(
    actor,
    scope.organizationId,
    scope.accountId,
  );
  if (access.grant.role !== "COO_EXECUTIVE") forbidden();
  const key = demoKey(
    scope.organizationId,
    scope.accountId,
    access.bpo.demoDataVersion,
  );
  const account = key
    ? (pulsePrototype.accounts.find((row) => row.id === key) as unknown as {
        id: string;
        name: string;
        practice: string;
        slaTarget: number;
        standardRate: number;
        baseHeadcount: number;
        weeklyVolume: number;
        queues: unknown[];
      })
    : null;
  const inputs = key
    ? (
        pulsePrototypeViews.planningInputs as Record<
          string,
          { pto: number; defectRate: number }
        >
      )[key]
    : undefined;
  const preset =
    pulsePrototype.presets[
      (access.bpo.demoPreset ??
        "client-demo-3") as keyof typeof pulsePrototype.presets
    ];
  return {
    dataset: {
      id: pulsePrototype.meta.datasetId,
      version: pulsePrototype.meta.datasetVersion,
      asOf: pulsePrototype.meta.asOfDate,
      preset: preset?.label ?? null,
    },
    scenes: Object.entries(pulsePrototype.scenes).map(([id, scene]) => ({
      id,
      summary: scene.summary,
    })),
    account:
      account && inputs
        ? {
            key: account.id,
            name: account.name,
            practice: account.practice,
            slaTarget: account.slaTarget,
            standardRate: account.standardRate,
            headcount: account.baseHeadcount,
            queues: account.queues.length,
            weeklyVolume: account.weeklyVolume,
            pto: inputs.pto,
            defectRate: inputs.defectRate,
          }
        : null,
  };
}
