/** Export versioned synthetic reference data from the local Pulse prototype. */
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";

const prototypePath = process.argv[2];
if (!prototypePath)
  throw new Error("Provide the local Pulse prototype directory.");
const fromPrototype = (file) =>
  import(pathToFileURL(join(resolve(prototypePath), "src", file)));
const {
  DATASET_META,
  DEMO_PRESETS,
  MERIDIAN_COHORT_WAVES,
  PORTFOLIO_ACCOUNTS_DATA,
} = await fromPrototype("portfolio-dataset.js");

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

const [
  roster,
  demo,
  operations,
  coverage,
  workforce,
  leadership,
  launch,
  quality,
  foundation,
  staffing,
] = await Promise.all([
  fromPrototype("meridian-enterprise.js"),
  fromPrototype("demo-scenes.js"),
  fromPrototype("operations.js"),
  fromPrototype("coverage.js"),
  fromPrototype("enterprise-workflows.js"),
  fromPrototype("leadership-ledger.js"),
  fromPrototype("launch-model.js"),
  fromPrototype("quality-evidence.js"),
  fromPrototype("foundation.js"),
  fromPrototype("staffing-evidence.js"),
]);

const baseline = demo.applyDemoScene("reset-baseline");
const { calculate } = await fromPrototype("engine.js");
const baselineFoundation = foundation.buildFoundation(baseline);
const referenceFoundation = {
  version: baselineFoundation.version,
  people: baselineFoundation.people.map(({ id, name }) => ({ id, name })),
  time: baselineFoundation.time.map(({ id, person, account, period, activity, minutes, granularity }) => ({
    id, person, account, period, activity, minutes, granularity,
  })),
  invoices: baselineFoundation.invoices.map(({ account, engagement, period, sourceId, amount, entitlement, quantityUnit }) => ({
    account, engagement, period, sourceId, amount, entitlement, quantityUnit,
  })),
  costs: baselineFoundation.costs.map(({ account, period, amount }) => ({ account, period, amount })),
  gaps: baselineFoundation.gaps,
};
const referenceObservations = new Map();
for (const entry of baselineFoundation.time) {
  if (entry.granularity !== "period-total" && entry.sourceSystem !== "shared-ledger") continue;
  const source = entry.granularity === "period-total" ? "CLOSED_WEEK" : "CONNECTED_SHIFT";
  const [from, through = from] = entry.period.split("/");
  const key = [entry.account, source, from, through].join(":");
  if (!referenceObservations.has(key))
    referenceObservations.set(key, {
      account: entry.account, source, from, through,
      contributors: new Set(), workedHours: 0, productionHours: 0, supportHours: 0,
    });
  const row = referenceObservations.get(key);
  if (!["leave", "break"].includes(entry.activity))
    row.workedHours += entry.minutes / 60;
  if (entry.activity === "production") {
    row.productionHours += entry.minutes / 60;
    row.contributors.add(entry.person);
  }
  if (["qa", "support", "coaching", "training"].includes(entry.activity))
    row.supportHours += entry.minutes / 60;
}
const history = Object.fromEntries(
  PORTFOLIO_ACCOUNTS_DATA.map((account) => [
    account.id,
    leadership
      .generateAccountHistory(baseline, account)
      .map(({ wfDetail, ...week }) => ({
        ...week,
        provenance: "modeled-fixture",
      })),
  ]),
);
const forward = Object.fromEntries(
  PORTFOLIO_ACCOUNTS_DATA.map((account) => [
    account.id,
    leadership
      .generateAccountForward(baseline, account, 52)
      .map(
        ({
          weekStart,
          weekEnd,
          headcount,
          effectiveHeadcount,
          totalDemandUnits,
          requiredHours,
          availableProdHours,
          requiredFte,
          effectiveSupplyFte,
          approvedPlanFte,
          gapFte,
          acceptedCompletions,
          closingInventory,
          slaProjected,
          forecastRevenue,
          totalCost,
          marginPct,
          revenueAtRisk,
          queueRows,
        }) => ({
          weekStart,
          weekEnd,
          headcount,
          effectiveHeadcount,
          totalDemandUnits,
          requiredHours,
          availableProdHours,
          requiredFte,
          effectiveSupplyFte,
          approvedPlanFte,
          gapFte,
          acceptedCompletions,
          closingInventory,
          slaProjected,
          forecastRevenue,
          totalCost,
          marginPct,
          revenueAtRisk,
          provenance: "modeled-forecast",
          queueRows: queueRows.map(
            ({
              queueId,
              queueName,
              baseIncoming,
              openingInventory,
              reworkUnits,
              totalDemandUnits,
              supplyHours,
              effectiveRate,
              requiredHours,
              requiredFte,
              supplyFte,
              gapFte,
              gapUnits,
              capacityUnits,
              closingInventory,
              signedIntakeUnits,
              signedPipelineUnits,
            }) => ({
              queueId,
              queueName,
              baseIncoming,
              openingInventory,
              reworkUnits,
              totalDemandUnits,
              supplyHours,
              effectiveRate,
              requiredHours,
              requiredFte,
              supplyFte,
              gapFte,
              gapUnits,
              capacityUnits,
              closingInventory,
              signedIntakeUnits,
              signedPipelineUnits,
            }),
          ),
        }),
      ),
  ]),
);
const auditSamples = Object.fromEntries(
  Object.keys(launch.launchBooks).map((account) => [
    account,
    {
      current: quality.sampledAudits(baseline, account, "current"),
      prior: quality.sampledAudits(baseline, account, "prior"),
      provenance: "modeled-fixture",
    },
  ]),
);
const sceneForecast = (scene) => {
  const affected = new Set([
    scene.demandShock?.account,
    ...(scene.commandDecisions ?? []).flatMap((decision) => [
      decision.account,
      decision.donorAccount,
    ]),
    ...(scene.crossAccountTransfers ?? []).flatMap((transfer) => [
      transfer.fromAccount,
      transfer.toAccount,
    ]),
    ...(scene.queuePlanHistory ?? []).map((plan) => plan.account),
    ...(scene.intakeDemandAllocations ?? []).map((intake) => intake.account),
  ]);
  return Object.fromEntries(
    PORTFOLIO_ACCOUNTS_DATA.filter((account) => affected.has(account.id)).map(
      (account) => {
        const keys = [
          "baseIncoming",
          "openingInventory",
          "reworkUnits",
          "supplyHours",
          "effectiveRate",
          "requiredHours",
          "totalDemandUnits",
          "closingInventory",
          "gapUnits",
          "signedIntakeUnits",
          "signedPipelineUnits",
        ];
        const changes = leadership
          .generateAccountForward(scene, account, 52)
          .flatMap(({ weekStart, queueRows }, index) => {
            const base = new Map(
              forward[account.id][index].queueRows.map((row) => [
                row.queueId,
                row,
              ]),
            );
            const changed = queueRows.flatMap((row) => {
              const previous = base.get(row.queueId);
              const delta = Object.fromEntries(
                keys
                  .filter((key) => previous?.[key] !== row[key])
                  .map((key) => [key, row[key]]),
              );
              return Object.keys(delta).length
                ? [{ queueId: row.queueId, ...delta }]
                : [];
            });
            return changed.length ? [{ weekStart, queueRows: changed }] : [];
          });
        return [account.id, changes];
      },
    ),
  );
};
const scenes = Object.fromEntries(
  demo.DEMO_SCENES.map(({ id, label, summary }) => {
    const scene = demo.applyDemoScene(id);
    const ops = operations.operationsState(scene);
    const board = coverage.coverageState(ops);
    const staffingDates = new Set([
      board.date,
      ...(ops.coverageHistory ?? []).map((row) => row.date),
      ...(scene.namedSchedules ?? []).flatMap((row) => row.entries.map((entry) => entry.date)),
      ...(scene.crossAccountBoards ?? []).map((row) => row.date),
      ...(scene.crossAccountTransfers ?? []).map((row) => row.date),
    ]);
    return [
      id,
      {
        label,
        summary,
        provenance: "synthetic-scenario",
        board,
        forecastStaffing: [...staffingDates].flatMap((date) =>
          staffing.staffingEvidenceForDay(scene, date).people.flatMap(
            ({ person, intervals }) => intervals.map((interval) => ({ date, person, ...interval })),
          ),
        ),
        time: ops.time,
        assignments: ops.assignments,
        actuals: ops.actuals,
        audits: ops.audits,
        leaveRequests: ops.leaveRequests ?? [],
        workItems: scene.workActions?.workItems ?? [],
        coaching: scene.workActions?.coaching ?? [],
        workEvents: scene.workActions?.events ?? [],
        plans: scene.queuePlanHistory ?? [],
        intake: scene.intakeDemandAllocations ?? [],
        decisions: scene.commandDecisions ?? [],
        economicOptions: scene.economicOptions ?? [],
        periodLedger: scene.periodLedger ?? null,
        crossAccountTransfers: scene.crossAccountTransfers ?? [],
        forecastDeltas: sceneForecast(scene),
      },
    ];
  }),
);

const fixture = {
  meta: {
    ...DATASET_META,
    sourceBasis: "Versioned synthetic prototype fixtures",
  },
  presets: DEMO_PRESETS,
  accounts: PORTFOLIO_ACCOUNTS_DATA,
  meridian: {
    archetypes: roster.meridianArchetypes,
    queues: roster.meridianQueues,
    seniorOperators: roster.meridianSeniorOperators.map(
      ({ email, ...person }) => person,
    ),
    operationsLeads: roster.meridianOperationsLeads.map(
      ({ email, ...person }) => person,
    ),
    operators: roster.meridianOperators,
    cohortWaves: MERIDIAN_COHORT_WAVES,
  },
  history,
  referenceFoundation,
  referenceObservations: Array.from(
    referenceObservations.values(),
    (row) => ({ ...row, contributors: [...row.contributors] }),
  ),
  forward,
  quality: auditSamples,
  scenes,
  onboarding: workforce.onboardingRoster(baseline),
  launchBooks: launch.launchBooks,
  launchBasis: Object.fromEntries(
    baseline.accounts
      .filter(({ id }) => Object.hasOwn(launch.launchBooks, id))
      .map(({ id, hours, rate, shrink, unitCost, donorPool }) => [
        id,
        { hours, rate, shrink, unitCost, donorPool, pto: baseline.assumptions[id].pto },
      ]),
  ),
  launchClosures: [{ date: "2026-11-11", from: 0, to: 240 }],
  weeklyCommercialBasis: Object.fromEntries(
    PORTFOLIO_ACCOUNTS_DATA.map((account) => {
      if (baseline.accounts.some(({ id }) => id === account.id)) {
        const { revenue, totalCost } = calculate(baseline, account.id);
        return [account.id, { revenue, cost: totalCost }];
      }
      const cost = Math.round(
        account.baseHeadcount * 40 * account.laborRatePerHr +
        account.weeklyOverhead + account.weeklySupportCost + account.weeklyInvestment,
      );
      return [account.id, { revenue: account.weeklyRevenue, cost }];
    }),
  ),
};

// Keep primitive rows on individual lines while retaining line breaks for series and groups.
function formatFixture(value, depth = 0) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const entries = Object.entries(value);
  if (
    !entries.length ||
    (depth > 2 &&
      entries.every(([, entry]) => entry === null || typeof entry !== "object"))
  )
    return JSON.stringify(value);
  const array = Array.isArray(value);
  const childIndent = "  ".repeat(depth + 1);
  const lines = entries.map(
    ([key, entry]) =>
      `${childIndent}${array ? "" : `${JSON.stringify(key)}: `}${formatFixture(entry, depth + 1)}`,
  );
  return `${array ? "[" : "{"}\n${lines.join(",\n")}\n${"  ".repeat(depth)}${array ? "]" : "}"}`;
}

process.stdout.write(`${formatFixture(fixture)}\n`);
