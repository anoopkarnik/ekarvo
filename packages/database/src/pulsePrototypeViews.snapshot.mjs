/**
 * Export view models computed by the local Pulse prototype for its baseline scene.
 * Usage: node src/pulsePrototypeViews.snapshot.mjs <prototype dir> > src/pulsePrototypeViews.json
 * Companion to pulsePrototypeFixture.snapshot.mjs; values are synthetic and versioned with it.
 */
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";

const prototypePath = process.argv[2];
if (!prototypePath)
  throw new Error("Provide the local Pulse prototype directory.");
const fromPrototype = (file) =>
  import(pathToFileURL(join(resolve(prototypePath), "src", file)));
const { DATASET_META, PORTFOLIO_ACCOUNTS_DATA } = await fromPrototype(
  "portfolio-dataset.js",
);

// Scene validation uses the operating clock. Use the close of its original board.
const anchor = Date.parse(`${DATASET_META.asOfDate}T17:30:00+05:30`);
const ActualDate = Date;
globalThis.Date = class FixtureDate extends ActualDate {
  constructor(...args) {
    super(...(args.length ? args : [anchor]));
  }
  static now() {
    return anchor;
  }
};

const [demo, workforce, engine, opsCommand, queueModule] = await Promise.all([
  fromPrototype("demo-scenes.js"),
  fromPrototype("workforce.js"),
  fromPrototype("engine.js"),
  fromPrototype("ops-command.js"),
  fromPrototype("queues.js"),
]);
const baseline = demo.applyDemoScene("reset-baseline");
const studyAccounts = baseline.accounts.map(({ id }) => id);

const round = (value) =>
  typeof value === "number" ? Math.round(value * 1e4) / 1e4 : value;
const clean = (value) =>
  JSON.parse(JSON.stringify(value, (_, entry) => round(entry)));

/** Closed-week cohort study (Performance explorer) for each account, week and team. */
const performance = Object.fromEntries(
  studyAccounts.map((id) => {
    const teams = workforce.getPerformance(baseline, id).teams;
    const views = {};
    for (const observationWeek of ["latest", "prior"])
      for (const teamFilter of ["all", ...teams]) {
        const { records, ...view } = workforce.getPerformance(baseline, id, {
          observationWeek,
          teamFilter,
        });
        views[`${observationWeek}|${teamFilter}`] = {
          ...view,
          people: records.length,
        };
      }
    const account = engine.accountView(baseline, id);
    const plan = engine.calculate(baseline, id);
    return [
      id,
      {
        teams,
        views,
        context: {
          name: account.name,
          queue: account.queue,
          team: account.team,
          unitsPerHour: account.rate / 4,
          basis: {
            volume: account.volume,
            rate: account.rate,
            revenue: account.revenue,
            unitCost: account.unitCost,
          },
          standardMinutes: 60 / (account.rate / 4),
          reworkUnits: plan.reworkUnits,
          reworkHours: plan.reworkUnits / (account.rate / 4),
        },
      },
    ];
  }),
);

/** Synthetic skills roster used by Skills & development. */
const rosters = Object.fromEntries(
  studyAccounts.map((id) => [id, workforce.getRoster(baseline, id)]),
);

/** Cross-training simulations for each eligible learner and supervised-time option. */
const training = Object.fromEntries(
  studyAccounts.map((id) => {
    const base = workforce.modelTraining(baseline, id);
    const options = {};
    for (const candidate of base.candidates)
      for (const trainingHours of [4, 8, 12]) {
        const model = workforce.modelTraining(baseline, id, {
          trainingCandidate: candidate.id,
          trainingHours,
        });
        options[`${candidate.id}|${trainingHours}`] = {
          summary: model.summary,
          eligible: model.eligible,
          reason: model.reason,
          effects: model.effects,
          shiftWait: model.shiftWait,
          shiftPeople: model.shiftPeople,
          releasedHours: model.releasedHours,
          projectedGapReduction: model.projectedGapReduction,
        };
      }
    return [
      id,
      {
        label: base.label,
        target: base.target,
        defaultCandidate: base.candidate?.id ?? null,
        candidates: base.candidates.map(
          ({ id: personId, name, team, shift }) => ({
            id: personId,
            name,
            team,
            shift,
          }),
        ),
        options,
      },
    ];
  }),
);

/** Operations command model for the deep-execution account, per planning week. */
const opsWeeks = ["2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"];
const operations = Object.fromEntries(
  opsWeeks.map((week) => {
    const intel = opsCommand.buildOpsIntelligence(baseline, { week });
    return [
      week,
      {
        week,
        ptoPct: intel.ptoPct,
        leads: intel.leads,
        queues: intel.queues.map(
          ({ operators, latestPlan, rosterSupply, harness, ...queue }) => queue,
        ),
        pods: intel.pods.map(({ queues, ...pod }) => ({
          ...pod,
          queueIds: queues.map(({ id }) => id),
        })),
        archetypes: intel.archetypes,
        summary: {
          ...intel.summary,
          meridianDecisions: intel.summary.meridianDecisions.length,
        },
      },
    ];
  }),
);
const effectiveRoster = opsCommand.effectiveMeridianRoster(baseline);

/** Opening queue snapshot batches used for shift handoffs. */
const queueBatches = Object.fromEntries(
  studyAccounts.map((id) => [id, queueModule.queueBatches(baseline, id)]),
);

/** Account gap health (prototype `unifiedAccountMetrics`) for the baseline assumptions. */
const accountMetrics = Object.fromEntries(
  PORTFOLIO_ACCOUNTS_DATA.map((ds) => {
    const p = baseline.assumptions[ds.id] ?? baseline.assumptions.meridian;
    const shrinkage = 1 - (ds.prodFactor || 0.81);
    const availHours =
      ds.baseHeadcount * 40 * (1 - p.pto / 100) * (1 - shrinkage);
    const capacity = availHours * ds.standardRate;
    const reworkUnits = ds.weeklyVolume * (p.defectRate / 100) * 0.5;
    const demand = ds.weeklyVolume + ds.backlog + reworkUnits;
    const gap = Math.max(0, demand - capacity);
    return [
      ds.id,
      {
        name: ds.name,
        primaryQueue: ds.queues?.[0]?.name ?? null,
        queuesCount: ds.queues?.length ?? 1,
        backlog: ds.backlog,
        gap,
        exposure: demand ? Math.min(100, (100 * gap) / demand) : 0,
      },
    ];
  }),
);

/** Quality intelligence model for every combination of approved quality actions. */
const qualityActions = ["coaching", "sop", "audits"];
const pick = (calc) => ({
  projectedDefectRate: calc.projectedDefectRate,
  reworkUnits: calc.reworkUnits,
  reworkCost: calc.reworkCost,
  qualityCost: calc.qualityCost,
  gap: calc.gap,
  totalCost: calc.totalCost,
});
const quality = Object.fromEntries(
  studyAccounts.map((id) => {
    const account = engine.accountView(baseline, id);
    const subsets = {};
    for (let mask = 0; mask < 8; mask++) {
      const approved = qualityActions.filter((_, bit) => mask & (1 << bit));
      let state = baseline;
      for (const action of approved)
        state = engine.decideQuality(state, id, { action, owner: "Snapshot" }, "approved");
      const without = engine.calculate(
        { ...state, assumptions: { ...state.assumptions, [id]: { ...state.assumptions[id], defectRate: 0 } } },
        id,
      );
      subsets[approved.join(",")] = {
        current: pick(engine.calculate(state, id)),
        withoutReworkGap: without.gap,
        options: Object.fromEntries(
          qualityActions.map((action) => {
            const q = engine.evaluateQualityScenario(state, id, { action, owner: "Snapshot" });
            return [action, { option: q.option, eligible: q.eligible, result: pick(q.result), incrementalCost: q.incrementalCost }];
          }),
        ),
      };
    }
    return [
      id,
      {
        audited: account.audited,
        defects: account.defects,
        headcount: account.headcount,
        defectRate: baseline.assumptions[id].defectRate,
        subsets,
      },
    ];
  }),
);

/** Decision lab: engine parameters and the no-approval baseline per account. */
const lab = Object.fromEntries(
  studyAccounts.map((id) => {
    const a = engine.accountView(baseline, id);
    const base = engine.calculate(baseline, id);
    const presets = Object.fromEntries(
      [
        ["redeploy", { donor: "eligible", staff: 2, overtime: 0 }],
        ["overtime", { donor: "eligible", staff: 0, overtime: 2 }],
        ["combined", { donor: "eligible", staff: 2, overtime: 1 }],
      ].map(([key, scenario]) => {
        const q = engine.evaluateScenario(baseline, id, scenario);
        return [key, { gap: q.result.gap, cost: q.incrementalCost, eligible: q.eligible }];
      }),
    );
    return [
      id,
      {
        params: {
          name: a.name,
          process: a.process,
          queue: a.queue,
          headcount: a.headcount,
          hours: a.hours,
          shrink: a.shrink,
          rate: a.rate,
          volume: a.volume,
          backlog: a.backlog,
          unitCost: a.unitCost,
          donorPool: a.donorPool,
          pto: baseline.assumptions[id].pto,
          referencePto: id === "meridian" ? 12 : 7,
        },
        base: {
          capacity: base.capacity,
          demand: base.demand,
          gap: base.gap,
          reworkUnits: base.reworkUnits,
          totalCost: base.totalCost,
          revenue: base.revenue,
        },
        presets,
      },
    ];
  }),
);

/** Leadership command center (prototype `buildLeadershipIntelligence`), trimmed per filter. */
const leadershipEngine = await fromPrototype("leadership-engine.js");
const build = (filters) =>
  leadershipEngine.buildLeadershipIntelligence(baseline, filters);
const pickAccount = (a) => ({
  id: a.id,
  name: a.name,
  region: a.region,
  practice: a.practice,
  billingModel: a.billingModel,
  slaTarget: a.slaTarget,
  priority: a.priority,
  completeness: a.fixtureCompleteness || a.dataConfidence,
  measurementConfidence: a.measurementConfidence || "Modeled Fixture",
  redeployable: !!a.redeployableSurplusEligible,
  redeployConstraint: a.redeployConstraint || null,
  baseHeadcount: a.baseHeadcount,
  weeklyVolume: a.weeklyVolume,
  shrink: a.shrink ?? 0.18,
  prodFactor: a.prodFactor ?? 0.815,
  queueCount: a.queues?.length || 0,
  queues: (a.queues || []).slice(0, 6).map((q) => ({
    id: q.id,
    name: q.name,
    archetype: q.archetype,
    assignedHeadcount: q.assignedHeadcount,
    rate: q.rate,
    skillTag: q.skillTag,
    inflow: q.inflow,
  })),
});
const pickPoint = (p) => ({
  weekLabel: p.weekLabel,
  weekStart: p.weekStart,
  weekEnd: p.weekEnd,
  weekCount: p.weekCount,
  eligibleDays: p.eligibleDays,
  childWeekIndex: p.childWeekIndices?.[0] ?? p.weekIndex,
  requiredFte: p.requiredFte,
  effectiveSupplyFte: p.effectiveSupplyFte,
  gapFte: p.gapFte,
  netGapFte: p.netGapFte ?? p.gapFte,
  grossUncoveredFte: p.grossUncoveredFte ?? p.gapFte,
  reassignmentOpportunityFte: p.reassignmentOpportunityFte || 0,
  lockedSurplusFte: p.lockedSurplusFte,
  marginPct: p.marginPct,
  contributors: p.contributors.map((c) => ({
    account: c.account,
    accountName: c.accountName,
    region: c.region,
    practice: c.practice,
    requiredFte: c.requiredFte,
    supplyFte: c.supplyFte,
    gapFte: c.gapFte,
    surplusFte: c.surplusFte,
    locked: !!c.locked,
    signedPipelineUnits: c.signedPipelineUnits || 0,
    queues: (c.queues || []).slice(0, 3).map((q) => ({ name: q.name, skillTag: q.skillTag })),
    queueCount: (c.queues || []).length,
  })),
});
const pickCell = (c) => ({
  weekLabel: c.weekLabel,
  weekStart: c.weekStart,
  childWeekIndex: c.childWeekIndices?.[0] ?? c.weekIndex,
  gapFte: c.gapFte,
  gapPct: c.gapPct,
  score: c.score,
  level: c.level,
  revenueAtRisk: c.revenueAtRisk,
  totalDemandUnits: c.totalDemandUnits,
  grossIncoming: c.grossIncoming,
  reworkUnits: c.reworkUnits,
  effectiveSupplyFte: c.effectiveSupplyFte,
  requiredFte: c.requiredFte,
  ptoPct: c.ptoPct,
});
const historyWindows = ["CTD", "YTD", "FYTD", "QTD", "MTD", "R13W", "R12M"];
const leadership = Object.fromEntries(
  ["all", ...build({}).accounts.map(({ id }) => id)].map((scope) => {
    const base = build({ account: scope });
    const history = {};
    for (const historyWindow of historyWindows)
      for (const compareTo of ["plan", "prior"]) {
        const m = build({ account: scope, historyWindow, compareTo });
        const k = m.kpis;
        history[`${historyWindow}|${compareTo}`] = {
          histFrom: m.filters.histFrom,
          histTo: m.filters.histTo,
          kpis: {
            histRev: k.histRev,
            histContrib: k.histContrib,
            histMargin: k.histMargin,
            compareStatus: k.compareStatus,
            priorWeeks: k.priorWeeks,
            currentWeeks: k.currentWeeks,
            marginDeltaPts: k.marginDeltaPts,
            recoverableOpp: k.recoverableOpp,
            histDefectRate: k.histDefectRate,
          },
          economics: m.economics,
        };
      }
    const forward = {};
    for (const horizonWeeks of [4, 8, 16, 26, 52])
      for (const gran of ["week", "month"]) {
        // The prototype engine throws for some monthly horizons (months past
        // its 16-week matrix); those combinations are recorded as unavailable.
        let m;
        try {
          m = build({ account: scope, horizonWeeks, gran });
        } catch {
          forward[`${horizonWeeks}|${gran}`] = null;
          continue;
        }
        const k = m.kpis;
        const matrix = {};
        for (const severity of ["gapFte", "gapPct", "slaRisk", "financialRisk"]) {
          const sm = build({ account: scope, horizonWeeks, gran, matrixSeverity: severity });
          matrix[severity] = sm.matrix.rows.map((r) => ({
            account: r.account.id,
            peakGapFte: r.peakGapFte,
            earliestBreachIdx: r.earliestBreachIdx,
            earliestBreachLabel: r.earliestBreachLabel,
            cumulativeExposure: r.cumulativeExposure,
            revenueAtRisk: r.revenueAtRisk,
            priorityRank: r.priorityRank,
            confidenceRank: r.confidenceRank,
            cells: r.cells.map(pickCell),
          }));
        }
        forward[`${horizonWeeks}|${gran}`] = {
          range: [m.trajectory[0]?.weekStart, m.trajectory.at(-1)?.weekEnd],
          kpis: {
            peakGapFte: k.peakGapFte,
            peakWeekLabel: k.peakWeekLabel,
            peakWeekStart: k.peakWeekStart,
            cumulativeGapFteWeeks: k.cumulativeGapFteWeeks,
            slaAtRiskCount: k.slaAtRiskCount,
            earliestJeopardyName: k.earliestJeopardyName,
            earliestJeopardyWeek: k.earliestJeopardyWeek,
            totalRevRisk: k.totalRevRisk,
          },
          trajectory: m.trajectory.map(pickPoint),
          matrix,
        };
      }
    // Exact studio results for each decision's illustrative presets.
    const studies = Object.fromEntries(
      base.inbox.map((decision) => [
        decision.id,
        decision.recommended.map((preset) => {
          const r = leadershipEngine.simulateExecutiveIntervention(
            baseline,
            decision.account,
            {
              ...preset,
              datasetPreset: base.datasetPreset,
              replaceDecisionId: decision.id,
            },
          );
          const week = r.scenario.startWeekIndex;
          const queue = r.scenario.targetQueue;
          const before = r.baseline[week]?.queueRows?.find((q) => q.queueId === queue);
          const after = r.simulated[week]?.queueRows?.find((q) => q.queueId === queue);
          const pickEcon = ({ account, name, baseline: b, scenario: c, incrementalContribution }) => ({
            account, name, baseline: b, scenario: c, incrementalContribution,
          });
          return {
            key: preset.key,
            scenario: r.scenario,
            eligible: r.eligible,
            eligibilityReason: r.eligibilityReason,
            donorPoolNames: r.donorPoolNames,
            nonOvertimeWeeklyCost: r.nonOvertimeWeeklyCost,
            overtimeWeeklyCost: r.overtimeWeeklyCost,
            donorImpact: r.donorImpact,
            baselinePeakGap: r.baselinePeakGap,
            simulatedPeakGap: r.simulatedPeakGap,
            fteWeeksRecovered: r.fteWeeksRecovered,
            remainingGapFteWeeks: r.remainingGapFteWeeks,
            baseMarginPct: r.baseMarginPct,
            simMarginPct: r.simMarginPct,
            incremental16WkCost: r.incremental16WkCost,
            timeToBenefit: r.timeToBenefit,
            bridge:
              before && after
                ? {
                    queueName: before.queueName,
                    weekStart: r.baseline[week].weekStart,
                    supplyBasis: before.supplyBasis,
                    formulaBefore: before.formulaProof,
                    formulaAfter: after.formulaProof,
                    rows: [
                      ["incoming", before.baseIncoming + before.signedIntakeUnits + before.signedPipelineUnits, after.baseIncoming + after.signedIntakeUnits + after.signedPipelineUnits],
                      ["inventory", before.openingInventory + before.reworkUnits, after.openingInventory + after.reworkUnits],
                      ["workload", before.totalDemandUnits, after.totalDemandUnits],
                      ["rate", before.effectiveRate, after.effectiveRate],
                      ["required", before.requiredHours, after.requiredHours],
                      ["available", before.supplyHours, after.supplyHours],
                      ["uncovered", before.gapUnits, after.gapUnits],
                    ],
                  }
                : null,
            economics: {
              accounts: r.economicBridge.accounts.map(pickEcon),
              portfolio: r.economicBridge.portfolio,
            },
          };
        }),
      ]),
    );
    return [
      scope,
      {
        studies,
        accountCount: base.accountCount,
        partialCount: base.kpis.partialCount,
        dataset: { label: base.datasetMeta.label, id: base.datasetMeta.datasetId, version: base.datasetMeta.datasetVersion },
        accounts: base.accounts.map(pickAccount),
        inbox: base.inbox,
        briefing: base.briefing,
        history52: base.historicalTrajectory.map((p) => ({
          weekStart: p.weekStart,
          headcount: p.headcount,
          productionFte: p.productionFte,
          requiredFte: p.requiredFte,
        })),
        waves: base.workforceWaves,
        history,
        forward,
      },
    ];
  }),
);

process.stdout.write(
  `${JSON.stringify(clean({ meta: { datasetVersion: DATASET_META.datasetVersion, scene: "reset-baseline" }, performance, rosters, training, operations, effectiveRoster, queueBatches, accountMetrics, quality, lab, planningInputs: baseline.assumptions, leadership }))}\n`,
);
