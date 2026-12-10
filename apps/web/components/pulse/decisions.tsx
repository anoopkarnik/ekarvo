"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { canTransition, hasFinancials } from "@/lib/pulse/policy";
import type { Parameters } from "@/lib/pulse/metrics";
import {
  changedLevers,
  coveragePct,
  decisionStages,
  roleOvertimeLimit,
  selectedStage,
  selectedWorkflow,
  stageForStatus,
  workflowsFor,
  type DecisionStage,
  type RecoveryWorkflow,
} from "@/lib/pulse/presentation";
import type { Dashboard } from "./PulseWorkspace";
import { OutcomeReviewQueue } from "./OutcomeReviewQueue";
import { MarginBridge, useFormat, useOpportunityEvidence } from "./command";
import {
  Button,
  Field,
  Input,
  Metric,
  Notice,
  Panel,
  Table,
  selectClass,
  usePulseText,
} from "./ui";
type InputScope = {
  organizationId: string;
  accountId: string;
  from: string;
  through: string;
  teamIds?: string[];
};
export function scenarioDateDefaults(
  now: Date,
  timezone: string,
  baseline: { from: string; through: string },
) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const day = new Date(
    `${part("year")}-${part("month")}-${part("day")}T00:00:00Z`,
  );
  const offset = (days: number) => {
    const date = new Date(day);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const through = baseline.through < offset(-1) ? baseline.through : offset(-1);
  const from = baseline.from < through ? baseline.from : through;
  return { from, through, start: offset(1), end: offset(7) };
}
const levers = [
  "demandSurgePct",
  "ptoDeltaPct",
  "defectRatePct",
  "overtimeHours",
  "redeployFte",
  "coachingHours",
  "auditPct",
  "reprioritizePct",
  "reworkReductionPct",
  "overtimeReductionPct",
  "scopeResetPct",
  "automationPct",
] as const;
type Lever = (typeof levers)[number];
/** Levers that address each workflow first; the rest stay available under "More levers". */
const primaryLevers: Record<RecoveryWorkflow, Lever[]> = {
  SERVICE_RECOVERY: [
    "overtimeHours",
    "redeployFte",
    "reprioritizePct",
    "demandSurgePct",
    "ptoDeltaPct",
  ],
  QUALITY_RECOVERY: [
    "coachingHours",
    "auditPct",
    "defectRatePct",
    "reworkReductionPct",
  ],
  MARGIN_RECOVERY: [
    "overtimeReductionPct",
    "reworkReductionPct",
    "automationPct",
    "scopeResetPct",
  ],
};
const teamLeadHidden: Lever[] = [
  "scopeResetPct",
  "overtimeReductionPct",
  "automationPct",
];

export function DecisionLab({
  input,
  d,
  userId,
}: {
  input: InputScope;
  d: Dashboard;
  userId: string;
}) {
  const t = usePulseText(),
    params = useSearchParams(),
    router = useRouter();
  const stage = selectedStage(params.get("step")),
    workflow = selectedWorkflow(params.get("workflow"), d.role);
  const go = (values: {
    step?: DecisionStage;
    workflow?: RecoveryWorkflow;
  }) => {
    const next = new URLSearchParams(params.toString());
    next.set("suite", "decision");
    if (values.step) next.set("step", values.step);
    if (values.workflow) next.set("workflow", values.workflow);
    router.push(`/pulse?${next}`, { scroll: false });
  };
  const nextStage = decisionStages[decisionStages.indexOf(stage) + 1];
  return (
    <div className="space-y-5">
      <div
        role="group"
        aria-label={t("workflow")}
        className="grid gap-2 sm:grid-cols-3"
      >
        {workflowsFor(d.role).map((w) => {
          const signal = d.opportunities.some((o) => o.workflow === w);
          return (
            <button
              key={w}
              type="button"
              aria-pressed={w === workflow}
              onClick={() => go({ workflow: w })}
              className={`rounded-lg border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                w === workflow
                  ? "border-teal-700 bg-teal-50 text-teal-950"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                {t(w)}
                {signal && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] uppercase text-amber-900">
                    {t("signal")}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <nav aria-label={t("decisionSteps")}>
        <ol className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1.5">
          {decisionStages.map((s, i) => {
            const active = s === stage,
              done = decisionStages.indexOf(stage) > i;
            return (
              <li key={s} className="flex-1">
                <button
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => go({ step: s })}
                  className={`flex w-full min-w-24 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                    active
                      ? "bg-slate-900 text-white"
                      : done
                        ? "text-teal-800 hover:bg-slate-50"
                        : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {done ? (
                    <Check className="size-3.5" />
                  ) : (
                    <span className="font-mono">{i + 1}</span>
                  )}
                  {t(`step_${s}`)}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      <p className="text-sm text-slate-600">{t(`step_${stage}Desc`)}</p>
      {stage === "detect" && <Detect d={d} workflow={workflow} />}
      {stage === "diagnose" && <Diagnose d={d} workflow={workflow} />}
      {stage === "simulate" && (
        <div className="grid gap-5 xl:grid-cols-[minmax(16rem,1fr)_3fr]">
          <Constraints d={d} />
          <ScenarioForm
            input={input}
            d={d}
            workflow={workflow}
            onSaved={() => go({ step: "decide" })}
          />
        </div>
      )}
      {stage === "decide" && (
        <>
          <ScenarioCompare input={input} d={d} />
          <ActionLedger input={input} d={d} userId={userId} stage="decide" />
        </>
      )}
      {stage === "act" && (
        <ActionLedger input={input} d={d} userId={userId} stage="act" />
      )}
      {stage === "verify" && (
        <OutcomeReviewQueue organizationId={input.organizationId} accountId={input.accountId} userId={userId} />
      )}
      {nextStage && (
        <Button variant="outline" onClick={() => go({ step: nextStage })}>
          {t(`step_${nextStage}`)}
          <ChevronRight className="size-4" />
        </Button>
      )}
    </div>
  );
}

function Detect({ d, workflow }: { d: Dashboard; workflow: RecoveryWorkflow }) {
  const t = usePulseText(),
    f = useFormat(),
    m = d.metrics,
    evidence = useOpportunityEvidence(d),
    signal = d.opportunities.find((o) => o.workflow === workflow);
  const tiles: [string, number | null | undefined, string][] =
    workflow === "SERVICE_RECOVERY"
      ? [
          ["slaPct", m.slaPct, "%"],
          ["due", m.due, ""],
          ["backlog", m.backlog, ""],
          ["coveragePct", coveragePct(m), "%"],
        ]
      : workflow === "QUALITY_RECOVERY"
        ? [
            ["qaDefectPct", m.qaDefectPct, "%"],
            ["firstPassPct", m.firstPassPct, "%"],
            ["transactionCoveragePct", m.transactionCoveragePct, "%"],
            ["reworkHours", m.reworkHours, ""],
          ]
        : [
            ["marginPct", m.finance?.marginPct, "%"],
            ["contribution", m.finance?.contribution, " USD"],
            ["labor", m.finance?.labor, " USD"],
            ["rework", m.finance?.rework, " USD"],
          ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([key, value, suffix]) => (
          <Metric key={key} label={t(key)} value={value} suffix={suffix} />
        ))}
      </div>
      {signal ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h3 className="text-sm font-semibold text-amber-950">
            {`${t("signal")}: ${f.pct(signal.value)} / ${f.pct(signal.target)}`}
          </h3>
          <ul className="mt-2 space-y-1 text-xs text-amber-900">
            {evidence(workflow).map((line) => (
              <li key={line}>{`• ${line}`}</li>
            ))}
          </ul>
        </div>
      ) : (
        <Notice>{t("noActiveSignal")}</Notice>
      )}
    </>
  );
}

function Diagnose({
  d,
  workflow,
}: {
  d: Dashboard;
  workflow: RecoveryWorkflow;
}) {
  const t = usePulseText(),
    f = useFormat();
  if (workflow === "SERVICE_RECOVERY") {
    const teams = [...d.teams].sort(
      (a, b) => (a.slaPct ?? 101) - (b.slaPct ?? 101),
    );
    const queues = d.workTypes
      .map((w) => ({ w, q: d.metrics.queues.find((q) => q.id === w.id) }))
      .filter(({ q }) => q && q.overdue > 0)
      .sort((a, b) => b.q!.overdue - a.q!.overdue)
      .slice(0, 8);
    return (
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title={t("teamsBySla")}>
          <Table
            headers={[
              t("team"),
              t("slaPct"),
              t("backlog"),
              t("coveragePct"),
              t("capacityHours"),
              t("demandHours"),
            ]}
            rows={teams.map((tm) => [
              tm.name,
              f.pct(tm.slaPct),
              tm.backlog,
              f.pct(coveragePct(tm)),
              f.number(tm.capacityHours),
              f.number(tm.demandHours),
            ])}
          />
        </Panel>
        <Panel title={t("overdueQueues")}>
          <Table
            headers={[t("name"), t("backlog"), t("overdue"), t("slaHours")]}
            rows={queues.map(({ w, q }) => [
              w.name,
              q!.backlog,
              q!.overdue,
              w.slaHours,
            ])}
          />
        </Panel>
      </div>
    );
  }
  if (workflow === "QUALITY_RECOVERY") {
    const teams = [...d.teams].sort(
      (a, b) => (b.qaDefectPct ?? -1) - (a.qaDefectPct ?? -1),
    );
    return (
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title={t("qualitySegments")}>
          <Table
            headers={[
              t("sopVersion"),
              t("audited"),
              t("defects"),
              t("qaDefectPct"),
            ]}
            rows={d.metrics.qualitySegments.map((s) => [
              s.sop,
              s.audits,
              s.defects,
              f.pct(s.defectPct),
            ])}
          />
        </Panel>
        <Panel title={t("defects")}>
          <Table
            headers={[t("name"), t("count")]}
            rows={[...d.metrics.defects]
              .sort((a, b) => b.count - a.count)
              .map((v) => [v.label, v.count])}
          />
        </Panel>
        <Panel title={t("teamsByDefect")}>
          <Table
            headers={[
              t("team"),
              t("qaDefectPct"),
              t("firstPassPct"),
              t("audited"),
              t("reworkHours"),
            ]}
            rows={teams.map((tm) => [
              tm.name,
              f.pct(tm.qaDefectPct),
              f.pct(tm.firstPassPct),
              tm.audited,
              f.number(tm.reworkHours),
            ])}
          />
        </Panel>
      </div>
    );
  }
  const teams = [...d.teams].sort(
    (a, b) =>
      b.reworkHours + b.overtimeHours - (a.reworkHours + a.overtimeHours),
  );
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {d.metrics.finance ? (
        <Panel title={t("finance")}>
          <MarginBridge finance={d.metrics.finance} />
        </Panel>
      ) : (
        <Notice>{t("commercialRestricted")}</Notice>
      )}
      <Panel title={t("teamsByCostDrag")}>
        <Table
          headers={[
            t("team"),
            t("overtimeHours"),
            t("reworkHours"),
            t("productivityPct"),
          ]}
          rows={teams.map((tm) => [
            tm.name,
            f.number(tm.overtimeHours),
            f.number(tm.reworkHours),
            f.pct(tm.productivityPct),
          ])}
        />
      </Panel>
    </div>
  );
}

/** The rules the server will enforce at approval, shown before the user builds a scenario. */
function Constraints({ d }: { d: Dashboard }) {
  const t = usePulseText(),
    f = useFormat();
  const rows: [string, string][] = [
    [t("role"), t(d.role)],
    [t("targetSla"), f.pct(d.account.targetSla)],
    ...(d.account.targetMargin !== undefined
      ? ([[t("targetMargin"), f.pct(d.account.targetMargin)]] as [
          string,
          string,
        ][])
      : []),
    [
      t("overtimeCap"),
      `${f.number(roleOvertimeLimit(d.role, d.account.approvalLimits))} ${t("hoursPerWeek")}`,
    ],
    [t("fenced"), d.account.fenced ? t("fencedRule") : t("openRule")],
  ];
  return (
    <Panel title={t("constraints")}>
      <dl className="space-y-3 text-xs">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
        <li>{`• ${t("donorRule")}`}</li>
        <li>{`• ${t("crossClientRule")}`}</li>
        <li>{`• ${t("commercialRule")}`}</li>
        <li>{`• ${t("evidenceRule")}`}</li>
      </ul>
    </Panel>
  );
}

function ScenarioForm({
  input,
  d,
  workflow,
  onSaved,
}: {
  input: InputScope;
  d: Dashboard;
  workflow: RecoveryWorkflow;
  onSaved: () => void;
}) {
  const trpc = useTRPC(),
    cache = useQueryClient(),
    t = usePulseText();
  const [defaults] = useState(() =>
    scenarioDateDefaults(new Date(), d.timezone, input),
  );
  const latestBaseline = new Date(`${defaults.start}T00:00:00Z`);
  latestBaseline.setUTCDate(latestBaseline.getUTCDate() - 2);
  const [name, setName] = useState(""),
    [p, setP] = useState<Parameters>({}),
    [baselineFrom, setBaselineFrom] = useState(defaults.from),
    [baselineThrough, setBaselineThrough] = useState(defaults.through),
    [start, setStart] = useState(defaults.start),
    [end, setEnd] = useState(defaults.end);
  const donors = useQuery(
    trpc.pulse.donors.queryOptions({ organizationId: input.organizationId }),
  );
  const save = useMutation(
    trpc.pulse.saveScenario.mutationOptions({
      onSuccess: async () => {
        await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
        onSaved();
      },
    }),
  );
  const params = {
    demandSurgePct: 0,
    ptoDeltaPct: 0,
    overtimeHours: 0,
    redeployFte: 0,
    coachingHours: 0,
    sopRollout: false,
    auditPct: 0,
    overtimeReductionPct: 0,
    reworkReductionPct: 0,
    scopeResetPct: 0,
    automationPct: 0,
    reprioritizePct: 0,
    ...p,
  };
  const allowed = levers.filter(
    (k) => d.role !== "TEAM_LEAD" || !teamLeadHidden.includes(k),
  );
  const primary = primaryLevers[workflow].filter((k) => allowed.includes(k)),
    secondary = allowed.filter((k) => !primary.includes(k));
  const overtimeCap = roleOvertimeLimit(d.role, d.account.approvalLimits);
  const leverField = (k: Lever) => (
    <Field key={k} label={t(k)}>
      <Input
        type="number"
        step="0.5"
        min={k === "demandSurgePct" ? -50 : k === "ptoDeltaPct" ? -20 : 0}
        max={k === "overtimeHours" ? overtimeCap : 500}
        value={p[k] ?? ""}
        onChange={(e) =>
          setP({
            ...p,
            [k]: e.target.value === "" ? undefined : Number(e.target.value),
          })
        }
      />
    </Field>
  );
  const extras = (
    <>
      {(workflow === "SERVICE_RECOVERY" || p.redeployFte) && (
        <Field label={t("donorTeamId")}>
          <select
            className={selectClass}
            value={p.donorTeamId || ""}
            onChange={(e) =>
              setP({ ...p, donorTeamId: e.target.value || undefined })
            }
          >
            <option value="">—</option>
            {(donors.data || [])
              .filter(
                (team) =>
                  !input.teamIds?.includes(team.id) &&
                  // Mirrors the approval rule; the server still re-checks donor access.
                  (team.accountId === input.accountId ||
                    (hasFinancials(d.role) &&
                      !d.account.fenced &&
                      !team.account.fenced &&
                      team.account.vertical === d.account.vertical)),
              )
              .map((team) => (
                <option key={team.id} value={team.id}>
                  {team.account.name} · {team.name}
                </option>
              ))}
          </select>
        </Field>
      )}
      <Field label={t("sopRollout")}>
        <input
          type="checkbox"
          className="size-5 accent-teal-700"
          checked={!!p.sopRollout}
          onChange={(e) => setP({ ...p, sopRollout: e.target.checked })}
        />
      </Field>
    </>
  );
  return (
    <Panel title={t("scenarioWorkbench")}>
      {workflow === "SERVICE_RECOVERY" && <Notice>{t("receivingHelp")}</Notice>}
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({
            ...input,
            from: baselineFrom,
            through: baselineThrough,
            name,
            workflow,
            parameters: params,
            actionStart: start,
            actionEnd: end,
          });
        }}
      >
        <fieldset className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
          <legend className="px-1 text-sm font-semibold">
            {"Baseline measurement period"}
          </legend>
          <p className="text-xs text-slate-600 sm:col-span-2">
            {
              "Choose a completed period before the intervention. The initial selection excludes the current day and can be changed for this scenario."
            }
          </p>
          <Field label="Baseline from">
            <Input
              type="date"
              required
              value={baselineFrom}
              max={baselineThrough}
              onChange={(e) => setBaselineFrom(e.target.value)}
            />
          </Field>
          <Field label="Baseline through">
            <Input
              type="date"
              required
              value={baselineThrough}
              min={baselineFrom}
              max={latestBaseline.toISOString().slice(0, 10)}
              onChange={(e) => setBaselineThrough(e.target.value)}
            />
          </Field>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t("scenarioName")}>
            <Input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
            />
          </Field>
          <Field label={t("actionStart")}>
            <Input
              type="date"
              required
              value={start}
              min={defaults.start}
              onChange={(e) => setStart(e.target.value)}
            />
          </Field>
          <Field label={t("actionEnd")}>
            <Input
              type="date"
              required
              value={end}
              min={start}
              onChange={(e) => setEnd(e.target.value)}
            />
          </Field>
        </div>
        <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {primary.map(leverField)}
          {extras}
        </div>
        {secondary.length > 0 && (
          <details className="rounded-xl border border-slate-200 p-4">
            <summary className="cursor-pointer text-xs font-semibold text-slate-700">
              {t("moreLevers")}
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {secondary.map(leverField)}
            </div>
          </details>
        )}
        {save.error && <Notice error>{save.error.message}</Notice>}
        <Button disabled={save.isPending}>{t("compare")}</Button>
      </form>
    </Panel>
  );
}

/** Two saved scenarios side by side. Values are simulations, never observed actuals. */
function ScenarioCompare({ input, d }: { input: InputScope; d: Dashboard }) {
  const trpc = useTRPC(),
    t = usePulseText(),
    f = useFormat();
  const { data: scenarios } = useQuery(
    trpc.pulse.scenarios.queryOptions(input),
  );
  const [aId, setA] = useState(""),
    [bId, setB] = useState("");
  if (!scenarios) return <Notice>{t("loading")}</Notice>;
  if (scenarios.length < 2) return <Notice>{t("compareNeedsTwo")}</Notice>;
  const a = scenarios.find((s) => s.id === aId) || scenarios[0]!,
    b =
      scenarios.find((s) => s.id === bId && s.id !== a.id) ||
      scenarios.find((s) => s.id !== a.id)!;
  const r = (s: typeof a) => s.result as Record<string, unknown>,
    fin = (s: typeof a) =>
      r(s).finance as Record<string, number | null> | undefined,
    num = (v: unknown) => (typeof v === "number" ? v : null);
  const leverSummary = (s: typeof a) =>
    changedLevers(s.parameters)
      .filter(([k]) => k !== "donorTeamId")
      .map(([k, v]) => `${t(k)}: ${v === true ? "✓" : v}`)
      .join(" · ") || "—";
  const rows: [string, (s: typeof a) => string][] = [
    [t("workflow"), (s) => t(s.workflow)],
    [
      t("actionWindow"),
      (s) => `${String(s.start).slice(0, 10)} → ${String(s.end).slice(0, 10)}`,
    ],
    [
      t("status"),
      (s) =>
        s.interventions[0] ? t(s.interventions[0].status) : t("notProposed"),
    ],
    [t("levers"), leverSummary],
    [t("simulatedSla"), (s) => f.pct(num(r(s).simulatedSlaPct))],
    [t("coveragePct"), (s) => f.pct(num(r(s).coveragePct))],
    [t("gap"), (s) => f.number(num(r(s).gap))],
    [t("projectedBacklog"), (s) => f.number(num(r(s).projectedBacklog))],
    [t("simulatedDefect"), (s) => f.pct(num(r(s).simulatedDefectPct))],
    ...(d.metrics.finance
      ? ([
          [t("incrementalCost"), (s) => f.usd(fin(s)?.incrementalCost)],
          [t("penaltyExposure"), (s) => f.usd(fin(s)?.penaltyExposure)],
          [t("marginPct"), (s) => f.pct(fin(s)?.marginPct)],
          [t("netImpact"), (s) => f.usd(fin(s)?.netImpact)],
        ] as [string, (s: typeof a) => string][])
      : []),
    [t("evidenceSufficient"), (s) => (r(s).sufficient ? t("yes") : t("no"))],
  ];
  const picker = (
    label: string,
    value: string,
    onChange: (v: string) => void,
    exclude: string,
  ) => (
    <Field label={label}>
      <select
        className={selectClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {scenarios
          .filter((s) => s.id !== exclude)
          .map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
      </select>
    </Field>
  );
  return (
    <Panel
      title={t("compareScenarios")}
      action={
        <span className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
          {t("simulated")}
        </span>
      }
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        {picker(t("optionA"), a.id, setA, b.id)}
        {picker(t("optionB"), b.id, setB, a.id)}
      </div>
      <Table
        headers={["", a.name, b.name]}
        rows={rows.map(([label, value]) => [
          <span key="l" className="font-medium text-slate-500">
            {label}
          </span>,
          value(a),
          value(b),
        ])}
      />
    </Panel>
  );
}

export function ActionLedger({
  input,
  d,
  userId,
  stage,
}: {
  input: InputScope;
  d: Dashboard;
  userId: string;
  /** Only show scenarios whose intervention sits in this journey stage. */
  stage?: DecisionStage;
}) {
  const trpc = useTRPC(),
    cache = useQueryClient(),
    t = usePulseText();
  const { data: scenarios, error } = useQuery(
    trpc.pulse.scenarios.queryOptions(input),
  );
  const events = useQuery(trpc.pulse.audit.queryOptions(input));
  const refresh = () =>
    cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  const propose = useMutation(
      trpc.pulse.propose.mutationOptions({ onSuccess: refresh }),
    ),
    transition = useMutation(
      trpc.pulse.transition.mutationOptions({ onSuccess: refresh }),
    );
  if (error) return <Notice error>{error.message}</Notice>;
  if (!scenarios) return <Notice>{t("loading")}</Notice>;
  const visible = stage
    ? scenarios.filter(
        (s) => stageForStatus(s.interventions[0]?.status) === stage,
      )
    : scenarios;
  return (
    <div className="space-y-5">
      {(propose.error || transition.error) && (
        <Notice error>
          {propose.error?.message || transition.error?.message}
        </Notice>
      )}
      {!visible.length && (
        <Notice>{stage ? t(`noScenarios_${stage}`) : t("empty")}</Notice>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
        {visible.map((s) => {
          const result = s.result as Record<string, unknown>,
            base = (result.comparableBaseline || s.baseline) as Record<
              string,
              unknown
            >,
            action = s.interventions[0];
          return (
            <Panel
              key={s.id}
              title={s.name}
              action={
                <span className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
                  {t("simulated")}
                </span>
              }
            >
              <p className="mb-4 text-xs text-slate-500">
                {t(s.workflow)} · {String(s.start).slice(0, 10)} →{" "}
                {String(s.end).slice(0, 10)}
              </p>
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                <Metric label={t("gap")} value={result.gap} />
                <Metric
                  label={t("projectedBacklog")}
                  value={result.projectedBacklog}
                />
              </div>
              <Table
                headers={[
                  t("name"),
                  t("baseline"),
                  t("simulated"),
                  t("observation"),
                ]}
                rows={[
                  ["backlog", "projectedBacklog"],
                  ["capacityHours", "capacityHours"],
                  ["demandHours", "demandHours"],
                ].map(([actual, sim]) => [
                  t(actual!),
                  String(base[actual!] ?? "—"),
                  String(result[sim!] ?? "—"),
                  action?.observation
                    ? String(
                        (action.observation as Record<string, unknown>)[
                          actual!
                        ] ?? "—",
                      )
                    : "—",
                ])}
              />
              {result.finance && d.role !== "TEAM_LEAD" ? (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Metric
                    label={t("marginPct")}
                    value={
                      (result.finance as Record<string, unknown>).marginPct
                    }
                    suffix="%"
                  />
                  <Metric
                    label="Projected net impact"
                    value={
                      (result.finance as Record<string, unknown>).netImpact
                    }
                    suffix=" USD"
                  />
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {!action ? (
                  <Button
                    disabled={propose.isPending}
                    onClick={() =>
                      propose.mutate({
                        organizationId: input.organizationId,
                        scenarioId: s.id,
                      })
                    }
                  >
                    {t("propose")}
                  </Button>
                ) : (
                  <>
                    <span className="self-center rounded-md bg-slate-100 px-3 py-2 font-mono text-xs">
                      {action.status === "RETURNED" ? "Returned" : action.status === "INSUFFICIENT_EVIDENCE" ? "Insufficient evidence" : t(action.status)}
                    </span>
                    {(
                      [
                        "APPROVED",
                        "REJECTED",
                        "IN_PROGRESS",
                        "COMPLETED",
                        "CANCELLED",
                      ] as const
                    )
                      .filter((status) =>
                        canTransition(
                          action.status,
                          status,
                          d.role,
                          action.ownerId === userId,
                        ),
                      )
                      .map((status) => (
                        <Button
                          key={status}
                          variant={
                            status === "APPROVED" ? "default" : "outline"
                          }
                          disabled={transition.isPending}
                          onClick={() =>
                            transition.mutate({
                              organizationId: input.organizationId,
                              id: action.id,
                              version: action.version,
                              status,
                            })
                          }
                        >
                          {t(status)}
                        </Button>
                      ))}
                  </>
                )}
              </div>
              {action?.status === "COMPLETED" && !action.observation && (
                <p className="mt-3 text-xs text-slate-500">
                  {t("pendingObservation")}
                </p>
              )}
            </Panel>
          );
        })}
      </div>
      {!stage && (
        <Panel title={t("auditTrail")}>
          <Table
            headers={[t("date"), t("status"), t("owner")]}
            rows={(events.data || []).map((e) => [
              String(e.createdAt).slice(0, 19),
              e.action,
              e.actorId,
            ])}
          />
        </Panel>
      )}
    </div>
  );
}
