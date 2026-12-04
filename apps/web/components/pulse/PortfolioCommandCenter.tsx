"use client";

import { useQuery } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { useLocale, useTranslations } from "next-intl";
import { Fragment, type ReactNode, useState } from "react";
import type {
  LeadershipRow,
  historyWindows,
  severities,
} from "@/lib/pulse/leadership";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { PageLink } from "./PageLink";
import { ExecutiveStudio } from "./PortfolioStudio";
import { Button, Field, Notice, Panel, Table, selectClass } from "./ui";

type Model = NonNullable<
  inferRouterOutputs<AppRouter>["pulse"]["workspace"]["leadership"]
>;
type Scope = {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  portfolio?: boolean;
  onAccount: (id: string) => void;
  fallback: ReactNode;
};
type Filters = {
  historyWindow: (typeof historyWindows)[number];
  compareTo: "plan" | "prior";
  horizonWeeks: 4 | 8 | 16 | 26 | 52;
  gran: "week" | "month";
  severity: (typeof severities)[number];
};
const defaults: Filters = {
  historyWindow: "YTD",
  compareTo: "plan",
  horizonWeeks: 16,
  gran: "week",
  severity: "gapFte",
};
const sortKeys = [
  "earliestBreach",
  "peakGap",
  "cumulativeExposure",
  "revenueAtRisk",
  "priority",
  "confidence",
] as const;
const groupKeys = ["none", "region", "practice", "billingModel"] as const;
const levelIcon = { healthy: "○", watch: "△", risk: "◇", critical: "■" };
const levelTone = {
  healthy: "bg-emerald-50 text-emerald-900",
  watch: "bg-amber-50 text-amber-900",
  risk: "bg-orange-100 text-orange-900",
  critical: "bg-red-100 text-red-900",
};

/** Prototype "Command center": the leadership portfolio view. */
export function PortfolioCommandCenter(scope: Scope) {
  const t = useTranslations("pulse"),
    locale = useLocale(),
    trpc = useTRPC();
  const [filters, setFilters] = useState<Filters>(defaults);
  const [tab, setTab] = useState<"forward" | "history52" | "trace">("forward");
  const [week, setWeek] = useState(0);
  const [band, setBand] = useState({ base: "3.5", step: "0.55" });
  const [sortBy, setSortBy] =
    useState<(typeof sortKeys)[number]>("earliestBreach");
  const [groupBy, setGroupBy] = useState<(typeof groupKeys)[number]>("none");
  const [expanded, setExpanded] = useState<string>();
  const [cell, setCell] = useState<{ account: string; index: number }>();
  const [studyAccount, setStudyAccount] = useState<string>();
  const q = useQuery(
    trpc.pulse.workspace.leadership.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      portfolio: !!scope.portfolio,
      ...filters,
    }),
  );
  const num = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const pct = (value: number | null | undefined, digits = 1) =>
    value === null || value === undefined ? "—" : `${num(value, digits)}%`;
  const usd = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  if (q.data === null) return <>{scope.fallback}</>;
  if (q.error) return <Notice error>{q.error.message}</Notice>;
  if (!q.data) return <Notice>{t("loading")}</Notice>;
  const m: Model = q.data;
  const k = { ...m.history.kpis, ...(m.forward?.kpis ?? {}) };
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters({ ...filters, [key]: value });
    setWeek(0);
    setCell(undefined);
  };
  const accounts = new Map(m.accounts.map((row) => [row.id, row]));
  const openDecisions = m.inbox.filter(
    (row) => (row.status ?? "open") === "open",
  );
  const firstOpen = openDecisions[0];
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  const trajectory = m.forward?.trajectory ?? [];
  const bandBase = Math.max(0, Number(band.base) || 0),
    bandStep = Math.max(0, Number(band.step) || 0);
  const envelope = (index: number) =>
    Math.min(18, bandBase + index * bandStep) / 100;
  const selected = trajectory[Math.min(week, trajectory.length - 1)];
  const rows = [...(m.forward?.matrix ?? [])].sort((a, b) => {
    const left = accounts.get(a.account)!,
      right = accounts.get(b.account)!;
    if (groupBy !== "none" && left[groupBy] !== right[groupBy])
      return left[groupBy].localeCompare(right[groupBy]);
    return compareRows(a, b, sortBy, left.name, right.name);
  });
  const inspected = cell
    ? rows.find((row) => row.account === cell.account)
    : undefined;
  const inspectedCell = inspected?.cells[cell!.index];
  const marginDelta =
    k.marginDeltaPts === null || k.compareStatus === "Unavailable"
      ? t("cc.priorUnavailable")
      : t(
          filters.compareTo === "prior"
            ? k.compareStatus === "Partial"
              ? "cc.deltaPriorPartial"
              : "cc.deltaPrior"
            : "cc.deltaPlan",
          {
            delta: `${k.marginDeltaPts >= 0 ? "+" : ""}${num(k.marginDeltaPts, 2)}`,
            prior: k.priorWeeks,
            current: k.currentWeeks,
          },
        );
  const exportCsv = () => {
    const lines = [
      [
        "week",
        "week_start",
        "week_end",
        "required_fte",
        "supply_fte",
        "gap_fte",
        "margin_pct",
      ].join(","),
      ...trajectory.map((p) =>
        [
          p.weekLabel,
          p.weekStart,
          p.weekEnd,
          p.requiredFte,
          p.effectiveSupplyFte,
          p.gapFte,
          p.marginPct,
        ].join(","),
      ),
    ];
    const link = document.createElement("a");
    link.href = `data:text/csv;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
    link.download = `pulse-portfolio-${m.scope}-${filters.horizonWeeks}w.csv`;
    link.click();
  };
  const kpi = (
    title: string,
    value: string,
    note: string,
    detail: string,
    tone: "good" | "warn" | "bad" | "neutral",
    target: string,
    drill: string,
  ) => (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      <p
        className={`mt-1 text-xs font-medium ${tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-700" : tone === "good" ? "text-teal-800" : "text-slate-500"}`}
      >
        {note}
      </p>
      <p className="mt-1 text-xs text-slate-600">{detail}</p>
      <button
        type="button"
        className="mt-2 text-xs font-semibold text-teal-800 underline"
        onClick={() => scrollTo(target)}
      >
        {drill}
      </button>
    </div>
  );
  return (
    <div className="space-y-5 pb-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
            {t("cc.eyebrow")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t("cc.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t("cc.subtitle", {
              dataset: m.dataset.label,
              count: m.accountCount,
              scope: scope.portfolio ? "portfolio" : "account",
              from: m.history.histFrom,
              through: m.history.histTo,
              horizon: filters.horizonWeeks,
            })}
          </p>
        </div>
        <span className="rounded bg-slate-100 px-2 py-1 text-xs">
          {`${m.dataset.id} (${m.dataset.version})`}
        </span>
      </header>

      <section className="rounded-xl bg-slate-950 p-5 text-white">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-300">
          {t("cc.priorities")}
        </p>
        <h2 className="mt-1 text-xl font-semibold">
          {m.forward && m.forward.kpis.peakGapFte > 0
            ? t("cc.peakHeadline", {
                fte: num(m.forward.kpis.peakGapFte, 1),
                week: m.forward.kpis.peakWeekLabel,
                start: m.forward.kpis.peakWeekStart,
              })
            : t("cc.staffedHeadline")}
        </h2>
        {firstOpen && (
          <p className="mt-1 text-sm text-slate-300">
            {t("cc.openDecision", {
              account: firstOpen.accountName,
              owner: firstOpen.owner,
              due: firstOpen.dueDate,
            })}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={() => scrollTo("cc-inbox")}>
            {t("cc.openInbox", { count: openDecisions.length })}
          </Button>
          <PageLink page="forecast">{t("cc.openForecast")}</PageLink>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {m.briefing.map((item) => (
            <article
              key={item.tag}
              className="rounded-lg border border-white/10 bg-white/5 p-3"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-teal-200">
                {item.tag}
              </p>
              <h3 className="mt-1 text-sm font-semibold">{item.headline}</h3>
              <p className="mt-1 text-xs text-slate-300">{item.detail}</p>
              <button
                type="button"
                className="mt-2 text-xs font-semibold text-teal-200 underline"
                onClick={() =>
                  item.decisionId
                    ? (setStudyAccount(
                        m.inbox.find((row) => row.id === item.decisionId)
                          ?.account,
                      ),
                      scrollTo("cc-inbox"))
                    : scrollTo("cc-trajectory")
                }
              >
                {item.decisionId ? t("cc.simulate") : t("cc.inspect")}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <Field label={t("cc.scope")}>
          <select
            className={selectClass}
            value={scope.portfolio ? "all" : scope.accountId}
            onChange={(event) => scope.onAccount(event.target.value)}
          >
            <option value="all">
              {t("cc.allAccounts", { count: m.accounts.length })}
            </option>
            {m.accounts.map((row) => (
              <option key={row.id} value={row.dbId}>
                {row.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("cc.history")}>
          <select
            className={selectClass}
            value={filters.historyWindow}
            onChange={(event) =>
              set(
                "historyWindow",
                event.target.value as Filters["historyWindow"],
              )
            }
          >
            {(
              ["CTD", "YTD", "FYTD", "QTD", "MTD", "R13W", "R12M"] as const
            ).map((value) => (
              <option key={value} value={value}>
                {t(`cc.windows.${value}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("cc.horizon")}>
          <select
            className={selectClass}
            value={filters.horizonWeeks}
            onChange={(event) =>
              set(
                "horizonWeeks",
                Number(event.target.value) as Filters["horizonWeeks"],
              )
            }
          >
            {([4, 8, 16, 26, 52] as const).map((value) => (
              <option key={value} value={value}>
                {t(value === 16 ? "cc.weeksDefault" : "cc.weeks", {
                  count: value,
                })}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("cc.granularity")}>
          <select
            className={selectClass}
            value={filters.gran}
            onChange={(event) =>
              set("gran", event.target.value === "month" ? "month" : "week")
            }
          >
            <option value="week">{t("cc.weekly")}</option>
            <option value="month">{t("cc.monthly")}</option>
          </select>
        </Field>
        <Field label={t("cc.benchmark")}>
          <select
            className={selectClass}
            value={filters.compareTo}
            onChange={(event) =>
              set(
                "compareTo",
                event.target.value === "prior" ? "prior" : "plan",
              )
            }
          >
            <option value="plan">{t("cc.vsPlan")}</option>
            <option value="prior">{t("cc.vsPrior")}</option>
          </select>
        </Field>
        <Button
          type="button"
          variant="outline"
          disabled={!trajectory.length}
          onClick={exportCsv}
        >
          {t("cc.exportCsv")}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setFilters(defaults);
            setBand({ base: "3.5", step: "0.55" });
            setWeek(0);
            setCell(undefined);
          }}
        >
          {t("cc.resetFilters")}
        </Button>
        <p className="w-full text-xs text-slate-500">
          {t("cc.asOf", {
            date: scope.operatingDate,
            from: m.history.histFrom,
            through: m.history.histTo,
            weeks: k.currentWeeks,
            benchmark: t(filters.compareTo === "plan" ? "cc.plan" : "cc.prior"),
            horizon: filters.horizonWeeks,
            gran: t(filters.gran === "week" ? "cc.weekly" : "cc.monthly"),
            start: m.forward?.range[0] ?? "—",
            end: m.forward?.range[1] ?? "—",
          })}
        </p>
      </section>

      {!m.forward && <Notice>{t("cc.combinationUnavailable")}</Notice>}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {kpi(
          t("cc.kpiMargin", { window: filters.historyWindow }),
          pct(k.histMargin, 2),
          marginDelta,
          t("cc.kpiMarginDetail", {
            contribution: usd(k.histContrib),
            revenue: usd(k.histRev),
          }),
          k.marginDeltaPts === null
            ? "neutral"
            : k.marginDeltaPts >= 0
              ? "good"
              : k.marginDeltaPts > -1.5
                ? "warn"
                : "bad",
          "cc-economics",
          t("cc.drillBridge"),
        )}
        {m.forward &&
          kpi(
            t("cc.kpiPeak"),
            t("cc.fteValue", { fte: num(k.peakGapFte!, 1) }),
            t("cc.peakWeek", { week: k.peakWeekLabel! }),
            t("cc.kpiPeakDetail", {
              cumulative: num(k.cumulativeGapFteWeeks!, 1),
            }),
            k.peakGapFte! >= 8 ? "bad" : k.peakGapFte! > 0 ? "warn" : "good",
            "cc-trajectory",
            t("cc.drillWeek"),
          )}
        {m.forward &&
          kpi(
            t("cc.kpiExposure"),
            `${usd(k.totalRevRisk!)}`,
            t("cc.exposureAccounts", {
              count: k.slaAtRiskCount!,
              total: m.accountCount,
            }),
            k.slaAtRiskCount && k.earliestJeopardyName
              ? t("cc.kpiExposureDetail", {
                  account: k.earliestJeopardyName,
                  week: k.earliestJeopardyWeek ?? "—",
                })
              : t("cc.kpiExposureNone"),
            k.slaAtRiskCount! >= 3
              ? "bad"
              : k.slaAtRiskCount! > 0
                ? "warn"
                : "good",
            "cc-matrix",
            t("cc.drillMatrix"),
          )}
        {kpi(
          t("cc.kpiOpportunity"),
          usd(k.recoverableOpp),
          k.histDefectRate === null
            ? "—"
            : t("cc.defectRate", { rate: pct(k.histDefectRate) }),
          t("cc.kpiOpportunityDetail"),
          "good",
          "cc-inbox",
          t("cc.drillLevers"),
        )}
        {kpi(
          t("cc.kpiReadiness"),
          t("cc.readinessValue", {
            complete: m.accountCount - m.partialCount,
            total: m.accountCount,
          }),
          t(m.partialCount ? "cc.readinessPartial" : "cc.readinessComplete"),
          t("cc.kpiReadinessDetail"),
          m.partialCount ? "warn" : "good",
          "cc-economics",
          t("cc.drillSources"),
        )}
      </section>

      {m.forward && (
        <Panel
          eyebrow={t("cc.trajectoryEyebrow")}
          title={
            tab === "forward"
              ? t("cc.forwardTitle", { horizon: filters.horizonWeeks })
              : tab === "history52"
                ? t("cc.historyTitle")
                : t("cc.traceTitle")
          }
          action={
            <div className="flex flex-wrap gap-1">
              {(["forward", "history52", "trace"] as const).map((value) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={tab === value ? "default" : "outline"}
                  onClick={() => setTab(value)}
                >
                  {t(`cc.tabs.${value}`, { horizon: filters.horizonWeeks })}
                </Button>
              ))}
            </div>
          }
        >
          <div id="cc-trajectory" />
          {tab === "forward" && (
            <>
              <ForwardChart
                points={trajectory}
                selected={week}
                envelope={envelope}
                onSelect={setWeek}
                label={t("cc.chartLabel", { count: trajectory.length })}
                num={num}
              />
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                <Legend color="#1e5f56">{t("cc.legendCovered")}</Legend>
                <Legend color="#b54e43">{t("cc.legendShortfall")}</Legend>
                <Legend color="#2c5aa0">{t("cc.legendSupply")}</Legend>
                <Legend color="rgba(29,98,86,.2)">
                  {t("cc.legendEnvelope", {
                    base: num(bandBase, 1),
                    step: num(bandStep, 2),
                  })}
                </Legend>
              </div>
              <div
                className="mt-3 flex flex-wrap items-center gap-1"
                role="group"
                aria-label={t("cc.inspectPeriod")}
              >
                <span className="mr-1 text-xs text-slate-600">
                  {t(
                    filters.gran === "month"
                      ? "cc.inspectMonth"
                      : "cc.inspectWeek",
                  )}
                </span>
                {trajectory.map((point, index) => (
                  <button
                    key={point.weekLabel}
                    type="button"
                    aria-pressed={index === week}
                    className={`rounded border px-2 py-0.5 text-xs ${index === week ? "border-teal-800 bg-teal-800 text-white" : point.gapFte > 0 ? "border-amber-300 bg-amber-50" : "border-slate-200"}`}
                    onClick={() => setWeek(index)}
                  >
                    {point.weekLabel}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <Field label={t("cc.envelopeBase")}>
                  <input
                    type="number"
                    min={0}
                    max={15}
                    step={0.5}
                    className={`${selectClass} w-24`}
                    value={band.base}
                    onChange={(event) =>
                      setBand({ ...band, base: event.target.value })
                    }
                  />
                </Field>
                <Field label={t("cc.envelopeStep")}>
                  <input
                    type="number"
                    min={0}
                    max={3}
                    step={0.1}
                    className={`${selectClass} w-24`}
                    value={band.step}
                    onChange={(event) =>
                      setBand({ ...band, step: event.target.value })
                    }
                  />
                </Field>
                <p className="max-w-xl text-xs text-slate-500">
                  {t("cc.envelopeNote")}
                </p>
              </div>
              {selected && (
                <div className="mt-4 rounded-lg border border-slate-200 p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
                    {t(
                      filters.gran === "month"
                        ? "cc.monthDiagnostic"
                        : "cc.weekDiagnostic",
                      { label: selected.weekLabel },
                    )}
                  </p>
                  <h3 className="text-sm font-semibold">
                    {selected.weekCount
                      ? t("cc.rangeWithWeeks", {
                          start: selected.weekStart,
                          end: selected.weekEnd,
                          weeks: selected.weekCount,
                          days: selected.eligibleDays ?? 0,
                        })
                      : t("cc.range", {
                          start: selected.weekStart,
                          end: selected.weekEnd,
                        })}
                  </h3>
                  <dl className="my-3 grid gap-2 text-sm sm:grid-cols-3 xl:grid-cols-6">
                    {(
                      [
                        ["demandFte", num(selected.requiredFte, 2)],
                        ["supplyFte", num(selected.effectiveSupplyFte, 2)],
                        [
                          "netGap",
                          t("cc.fteValue", {
                            fte: num(selected.netGapFte, 2),
                          }),
                        ],
                        [
                          "grossUncovered",
                          t("cc.fteValue", {
                            fte: num(selected.grossUncoveredFte, 2),
                          }),
                        ],
                        [
                          "lockedSurplus",
                          t("cc.fteValue", {
                            fte: num(selected.lockedSurplusFte, 2),
                          }),
                        ],
                        ["modeledMargin", pct(selected.marginPct)],
                      ] as const
                    ).map(([key, value]) => (
                      <div key={key} className="rounded bg-slate-50 p-2">
                        <dt className="text-xs text-slate-500">
                          {t(`cc.${key}`)}
                        </dt>
                        <dd className="font-semibold">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Table
                    headers={[
                      t("cc.account"),
                      t("cc.practice"),
                      t("cc.requiredFte"),
                      t("cc.supplyCol"),
                      t("cc.gapStatus"),
                      t("cc.signedPipeline"),
                      t("cc.primaryQueues"),
                      t("cc.action"),
                    ]}
                    rows={selected.contributors.map((row) => [
                      <span key={row.account}>
                        <b>{row.accountName}</b>
                        <small className="block text-slate-500">
                          {row.region}
                        </small>
                      </span>,
                      row.practice,
                      num(row.requiredFte, 2),
                      num(row.supplyFte, 2),
                      row.gapFte > 0
                        ? t("cc.short", { fte: num(row.gapFte, 2) })
                        : t(row.locked ? "cc.locked" : "cc.flex", {
                            fte: num(row.surplusFte, 2),
                          }),
                      row.signedPipelineUnits
                        ? t("cc.pipelineUnits", {
                            units: num(row.signedPipelineUnits),
                          })
                        : "—",
                      <span key={`${row.account}-q`} className="text-xs">
                        {row.queues.map((queue) => (
                          <span key={queue.name} className="block">
                            {`${queue.name} (${queue.skillTag})`}
                          </span>
                        ))}
                        {row.queueCount > 3 && (
                          <span className="block text-slate-500">
                            {t("cc.moreQueues", {
                              count: row.queueCount - 3,
                            })}
                          </span>
                        )}
                      </span>,
                      <span key={`${row.account}-a`} className="flex gap-1">
                        {row.gapFte > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setStudyAccount(row.account);
                              scrollTo("cc-inbox");
                            }}
                          >
                            {t("cc.simulateShort")}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            scope.onAccount(
                              accounts.get(row.account)?.dbId ?? row.account,
                            )
                          }
                        >
                          {t("cc.accountLink")}
                        </Button>
                      </span>,
                    ])}
                  />
                </div>
              )}
            </>
          )}
          {tab === "history52" && (
            <HistoryChart
              points={m.history52}
              label={t("cc.historyChartLabel")}
              num={num}
              legend={[
                t("cc.legendHeadcount", {
                  from: m.history52[0]?.headcount ?? 0,
                  to: m.history52.at(-1)?.headcount ?? 0,
                }),
                t("cc.legendProduction"),
                t("cc.legendRequired"),
              ]}
              note={t("cc.historyNote")}
            />
          )}
          {tab === "trace" && (
            <>
              <p className="mb-3 text-xs text-slate-600">{t("cc.traceBody")}</p>
              <Table
                headers={[
                  t("cc.cohortId"),
                  t("cc.wave"),
                  t("cc.countIds"),
                  t("cc.window"),
                  t("cc.driver"),
                  t("status"),
                ]}
                rows={m.waves.map((wave) => [
                  <span key={wave.waveId}>
                    <b>{wave.waveId}</b>
                    <small className="block text-slate-500">
                      {wave.source}
                    </small>
                  </span>,
                  wave.label,
                  t("cc.people", { count: wave.count }),
                  `${wave.activeFrom} → ${wave.activeTo ?? t("cc.ongoing")}`,
                  wave.reason,
                  wave.status,
                ])}
              />
            </>
          )}
        </Panel>
      )}

      {m.forward && (
        <Panel
          eyebrow={t("cc.matrixEyebrow", {
            weeks: rows[0]?.cells.length ?? 0,
          })}
          title={t("cc.matrixTitle")}
          description={t("cc.matrixBody")}
        >
          <div id="cc-matrix" className="mb-3 flex flex-wrap gap-3">
            <Field label={t("cc.severity")}>
              <select
                className={selectClass}
                value={filters.severity}
                onChange={(event) =>
                  set("severity", event.target.value as Filters["severity"])
                }
              >
                {(
                  ["gapFte", "gapPct", "slaRisk", "financialRisk"] as const
                ).map((value) => (
                  <option key={value} value={value}>
                    {t(`cc.severities.${value}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("cc.sort")}>
              <select
                className={selectClass}
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as (typeof sortKeys)[number])
                }
              >
                {sortKeys.map((value) => (
                  <option key={value} value={value}>
                    {t(`cc.sorts.${value}`)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("cc.group")}>
              <select
                className={selectClass}
                value={groupBy}
                onChange={(event) =>
                  setGroupBy(event.target.value as (typeof groupKeys)[number])
                }
              >
                {groupKeys.map((value) => (
                  <option key={value} value={value}>
                    {t(`cc.groups.${value}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="p-2">{t("cc.accountProfile")}</th>
                  <th className="p-2">{t("cc.peakEarliest")}</th>
                  {rows[0]?.cells.map((item) => (
                    <th key={item.weekStart} className="p-1 text-center">
                      {item.weekLabel}
                      <small className="block">{item.weekStart.slice(5)}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const account = accounts.get(row.account)!;
                  const open = expanded === row.account;
                  return (
                    <Fragment key={row.account}>
                      <tr className="border-b border-slate-100">
                        <th scope="row" className="p-2 font-normal">
                          <button
                            type="button"
                            aria-expanded={open}
                            className="text-left"
                            onClick={() =>
                              setExpanded(open ? undefined : row.account)
                            }
                          >
                            <b>{`${open ? "▾" : "▸"} ${account.name}`}</b>
                            <small className="block text-slate-500">
                              {`${account.region} · ${account.billingModel} · ${account.completeness === "Complete" ? account.measurementConfidence : `⚠ ${account.completeness} Fixture`}`}
                            </small>
                          </button>
                        </th>
                        <td className="p-2">
                          <b>
                            {t("cc.fteValue", { fte: num(row.peakGapFte, 1) })}
                          </b>
                          <small className="block text-slate-500">
                            {row.earliestBreachLabel === "No breach"
                              ? t("cc.noBreach")
                              : row.earliestBreachLabel}
                          </small>
                        </td>
                        {row.cells.map((item, index) => (
                          <td key={item.weekStart} className="p-0.5">
                            <button
                              type="button"
                              title={`${account.name} ${item.weekLabel}: ${t(`cc.levels.${item.level}`)}`}
                              className={`w-full rounded px-1 py-1 text-center ${levelTone[item.level]} ${cell?.account === row.account && cell.index === index ? "ring-2 ring-teal-800" : ""}`}
                              onClick={() =>
                                setCell({ account: row.account, index })
                              }
                            >
                              <span aria-hidden="true">
                                {levelIcon[item.level]}
                              </span>{" "}
                              <b>{cellText(item, filters.severity, num)}</b>
                            </button>
                          </td>
                        ))}
                      </tr>
                      {open &&
                        account.queues.map((queue) => (
                          <tr
                            key={queue.id}
                            className="border-b border-slate-50 bg-slate-50/50"
                          >
                            <th scope="row" className="p-2 pl-6 font-normal">
                              {`↳ ${queue.name} `}
                              <small className="text-slate-500">
                                {`(${queue.archetype})`}
                              </small>
                            </th>
                            <td className="p-2">
                              <small>
                                {t("cc.queueStaff", {
                                  staff: queue.assignedHeadcount,
                                  rate: queue.rate,
                                })}
                              </small>
                            </td>
                            <td colSpan={row.cells.length} className="p-2">
                              {t("cc.queueMeta", {
                                skill: queue.skillTag,
                                inflow: num(queue.inflow),
                                capacity: num(
                                  Math.round(
                                    queue.assignedHeadcount *
                                      40 *
                                      (1 - account.shrink) *
                                      account.prodFactor *
                                      queue.rate,
                                  ),
                                ),
                              })}
                            </td>
                          </tr>
                        ))}
                      {open && account.queueCount > 6 && (
                        <tr className="bg-slate-50/50">
                          <th scope="row" className="p-2 pl-6 font-normal">
                            {t("cc.moreActiveQueues", {
                              count: account.queueCount - 6,
                            })}
                          </th>
                          <td className="p-2">
                            <small>
                              {t("cc.totalStaff", {
                                staff: account.baseHeadcount,
                              })}
                            </small>
                          </td>
                          <td colSpan={row.cells.length} className="p-2">
                            {t("cc.allQueuesSum", {
                              count: account.queueCount,
                              units: num(account.weeklyVolume),
                            })}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {inspected && inspectedCell && (
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 p-4">
              <div className="max-w-2xl">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
                  {t("cc.cellEyebrow", {
                    account: accounts.get(inspected.account)!.name,
                    week: inspectedCell.weekLabel,
                    start: inspectedCell.weekStart,
                  })}
                </p>
                <h3 className="text-sm font-semibold">
                  {t("cc.cellTitle", {
                    level: t(`cc.levels.${inspectedCell.level}`),
                    fte: num(inspectedCell.gapFte, 2),
                    pct: pct(inspectedCell.gapPct),
                  })}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  {t("cc.cellBody", {
                    demand: num(inspectedCell.totalDemandUnits),
                    incoming: num(inspectedCell.grossIncoming),
                    rework: num(inspectedCell.reworkUnits),
                    supply: num(inspectedCell.effectiveSupplyFte, 2),
                    required: num(inspectedCell.requiredFte, 2),
                    pto: pct(inspectedCell.ptoPct),
                  })}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {accounts.get(inspected.account)!.redeployable
                    ? t("cc.redeployEligible")
                    : t("cc.redeployRestricted", {
                        reason:
                          accounts.get(inspected.account)!.redeployConstraint ??
                          "",
                      })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => {
                    setStudyAccount(inspected.account);
                    scrollTo("cc-inbox");
                  }}
                >
                  {t("cc.simulateIntervention")}
                </Button>
                <PageLink page="forecast">{t("cc.forecastDrill")}</PageLink>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCell(undefined)}
                >
                  {t("cc.close")}
                </Button>
              </div>
            </div>
          )}
        </Panel>
      )}

      <Panel
        eyebrow={t("cc.economicsEyebrow", { window: filters.historyWindow })}
        title={t("cc.economicsTitle")}
        description={t("cc.economicsBody", {
          invoiced: usd(m.history.economics.histBridge.invoicedRevenue),
          accrued: usd(m.history.economics.histBridge.accruedUnbilled),
        })}
        action={
          <PageLink page="portfolio-economics">
            {t("cc.openCommercial")}
          </PageLink>
        }
      >
        <div id="cc-economics" className="grid gap-5 xl:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold">
              {t("cc.bridgeTitle", { window: filters.historyWindow })}
            </h3>
            <Waterfall
              bridge={m.history.economics.histBridge}
              usd={usd}
              pct={pct}
              labels={(key) => t(`cc.bridge.${key as "revenue"}`)}
            />
            <p className="mt-2 text-xs text-slate-500">
              {t("cc.bridgeDisclosure")}
            </p>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold">
              {t("cc.billingTitle")}
            </h3>
            <Table
              headers={[
                t("cc.billingStructure"),
                t("cc.accounts"),
                t("cc.revenue"),
                t("cc.cost"),
                t("cc.marginPct"),
              ]}
              rows={m.history.economics.billingMix.map((row) => [
                <b key={row.model}>{row.model}</b>,
                row.accounts,
                usd(row.revenue),
                usd(row.cost),
                <b key={`${row.model}-m`}>{pct(row.marginPct)}</b>,
              ])}
            />
          </div>
        </div>
      </Panel>

      <div id="cc-inbox">
        <ExecutiveStudio
          organizationId={scope.organizationId}
          accountId={scope.accountId}
          operatingDate={scope.operatingDate}
          inbox={m.inbox}
          accounts={m.accounts}
          focusAccount={studyAccount}
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-800">
          {t("cc.loopEyebrow")}
        </p>
        <h2 className="text-lg font-semibold">
          {t("cc.loopTitle", {
            policy: m.actions.policy,
            directives: m.actions.directives,
          })}
        </h2>
        <p className="mt-1 text-xs text-slate-600">{t("cc.loopBody")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <PageLink page="pipeline-starts">{t("cc.linkIntake")}</PageLink>
          <PageLink page="forecast">{t("cc.linkForecast")}</PageLink>
          <PageLink page="enterprise-dataset">{t("cc.linkDirectory")}</PageLink>
          <PageLink page="decision-history">{t("cc.linkHistory")}</PageLink>
        </div>
      </section>
      <p className="text-xs text-slate-500">
        {t("cc.modelNote", {
          id: m.dataset.id,
          version: m.dataset.version,
          horizon: filters.horizonWeeks,
        })}
      </p>
    </div>
  );
}

function compareRows(
  a: LeadershipRow,
  b: LeadershipRow,
  sortBy: (typeof sortKeys)[number],
  left: string,
  right: string,
) {
  if (sortBy === "earliestBreach")
    return (
      a.earliestBreachIdx - b.earliestBreachIdx || b.peakGapFte - a.peakGapFte
    );
  if (sortBy === "peakGap") return b.peakGapFte - a.peakGapFte;
  if (sortBy === "cumulativeExposure")
    return b.cumulativeExposure - a.cumulativeExposure;
  if (sortBy === "revenueAtRisk") return b.revenueAtRisk - a.revenueAtRisk;
  if (sortBy === "priority")
    return a.priorityRank - b.priorityRank || b.peakGapFte - a.peakGapFte;
  if (sortBy === "confidence") return a.confidenceRank - b.confidenceRank;
  return left.localeCompare(right);
}

function cellText(
  cell: LeadershipRow["cells"][number],
  severity: Filters["severity"],
  num: (value: number, digits?: number) => string,
) {
  if (severity === "gapFte") return cell.gapFte > 0 ? num(cell.gapFte, 1) : "0";
  if (severity === "gapPct")
    return cell.gapPct > 0 ? `${num(cell.gapPct, 0)}%` : "0%";
  if (severity === "slaRisk")
    return cell.score > 0 ? `-${num(cell.score, 1)}` : "OK";
  return cell.revenueAtRisk > 0
    ? `$${Math.round(cell.revenueAtRisk / 1000)}k`
    : "$0";
}

function Legend({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1">
      <i
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-sm"
        style={{ background: color }}
      />
      {children}
    </span>
  );
}

function ForwardChart({
  points,
  selected,
  envelope,
  onSelect,
  label,
  num,
}: {
  points: Model["forward"] extends infer F
    ? F extends { trajectory: infer T }
      ? T
      : never
    : never;
  selected: number;
  envelope: (index: number) => number;
  onSelect: (index: number) => void;
  label: string;
  num: (value: number, digits?: number) => string;
}) {
  if (!points.length) return null;
  const w = 960,
    h = 260,
    l = 52,
    r = 22,
    t = 20,
    b = 46,
    pw = w - l - r,
    ph = h - t - b;
  const high = points.map((p, i) => p.requiredFte * (1 + envelope(i)));
  const low = points.map((p, i) => p.requiredFte * (1 - envelope(i)));
  const max =
    Math.max(
      10,
      ...points.map((p, i) => Math.max(high[i]!, p.effectiveSupplyFte)),
    ) * 1.12;
  const x = (i: number) => l + (pw * (i + 0.5)) / points.length;
  const y = (v: number) => t + ph - (v / max) * ph;
  const step = pw / points.length,
    barW = Math.min(26, step * 0.58);
  const every = Math.max(1, Math.ceil(points.length / 16));
  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={label}
        className="block h-auto w-full min-w-[640px]"
      >
        {Array.from({ length: 5 }, (_, i) => {
          const v = (max * i) / 4;
          return (
            <g key={i}>
              <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} stroke="#e1e6dd" />
              <text
                x={l - 8}
                y={y(v) + 4}
                textAnchor="end"
                fontSize="11"
                fill="#5e6d63"
              >
                {num(v)}
              </text>
            </g>
          );
        })}
        <polygon
          points={`${points.map((_, i) => `${x(i)},${y(high[i]!)}`).join(" ")} ${[
            ...points.keys(),
          ]
            .reverse()
            .map((i) => `${x(i)},${y(low[i]!)}`)
            .join(" ")}`}
          fill="#1d6256"
          opacity="0.09"
        />
        {points.map((p, i) => {
          const reqY = y(p.requiredFte);
          return (
            <g
              key={p.weekLabel}
              className="cursor-pointer"
              onClick={() => onSelect(i)}
            >
              <title>{`${p.weekLabel} (${p.weekStart}): ${num(p.requiredFte, 2)} / ${num(p.effectiveSupplyFte, 2)} / ${num(p.gapFte, 2)}`}</title>
              {i === selected && (
                <rect
                  x={x(i) - step / 2 + 1}
                  y={t}
                  width={step - 2}
                  height={ph}
                  fill="#e9f2ee"
                  stroke="#1d6256"
                  rx="3"
                />
              )}
              <rect
                x={x(i) - barW / 2}
                y={reqY}
                width={barW}
                height={Math.max(2, ph - (reqY - t))}
                fill={p.gapFte > 0 ? "#b54e43" : "#1e5f56"}
                opacity={i === selected ? 1 : 0.86}
                rx="2"
              />
              {p.gapFte > 0 && (
                <text
                  x={x(i)}
                  y={reqY - 5}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#8b3329"
                >
                  {num(p.gapFte, 1)}
                </text>
              )}
              {(i % every === 0 || i === points.length - 1) && (
                <>
                  <text
                    x={x(i)}
                    y={h - 22}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#46574c"
                  >
                    {p.weekLabel}
                  </text>
                  <text
                    x={x(i)}
                    y={h - 9}
                    textAnchor="middle"
                    fontSize="9"
                    fill="#708076"
                  >
                    {p.weekStart.slice(5)}
                  </text>
                </>
              )}
            </g>
          );
        })}
        <polyline
          fill="none"
          stroke="#2c5aa0"
          strokeWidth="2"
          points={points
            .map((p, i) => `${x(i)},${y(p.effectiveSupplyFte)}`)
            .join(" ")}
        />
        {points.map((p, i) => (
          <circle
            key={p.weekLabel}
            cx={x(i)}
            cy={y(p.effectiveSupplyFte)}
            r="4"
            fill="#2c5aa0"
            stroke="#fff"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}

function HistoryChart({
  points,
  label,
  num,
  legend,
  note,
}: {
  points: Model["history52"];
  label: string;
  num: (value: number, digits?: number) => string;
  legend: string[];
  note: string;
}) {
  if (!points.length) return null;
  const w = 960,
    h = 250,
    l = 52,
    r = 22,
    t = 24,
    b = 46,
    pw = w - l - r,
    ph = h - t - b;
  const max =
    Math.max(10, ...points.map((p) => Math.max(p.headcount, p.requiredFte))) *
    1.12;
  const x = (i: number) => l + pw * (i / Math.max(1, points.length - 1));
  const y = (v: number) => t + ph - (v / max) * ph;
  const line = (key: "headcount" | "productionFte" | "requiredFte") =>
    points.map((p, i) => `${x(i)},${y(p[key])}`).join(" ");
  return (
    <>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label={label}
          className="block h-auto w-full min-w-[640px]"
        >
          {Array.from({ length: 5 }, (_, i) => {
            const v = (max * i) / 4;
            return (
              <g key={i}>
                <line x1={l} x2={w - r} y1={y(v)} y2={y(v)} stroke="#e1e6dd" />
                <text
                  x={l - 8}
                  y={y(v) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#5e6d63"
                >
                  {num(v)}
                </text>
              </g>
            );
          })}
          <polyline
            fill="none"
            stroke="#1a302a"
            strokeWidth="2"
            points={line("headcount")}
          />
          <polyline
            fill="none"
            stroke="#1d6256"
            strokeWidth="2"
            points={line("productionFte")}
          />
          <polyline
            fill="none"
            stroke="#b56a1c"
            strokeWidth="2"
            strokeDasharray="4 3"
            points={line("requiredFte")}
          />
          {points
            .filter((_, i) => i % 8 === 0 || i === points.length - 1)
            .map((p) => (
              <text
                key={p.weekStart}
                x={x(points.indexOf(p))}
                y={h - 18}
                textAnchor="middle"
                fontSize="10"
                fill="#5e6d63"
              >
                {p.weekStart}
              </text>
            ))}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
        <Legend color="#1a302a">{legend[0]}</Legend>
        <Legend color="#1d6256">{legend[1]}</Legend>
        <Legend color="#b56a1c">{legend[2]}</Legend>
      </div>
      <p className="mt-2 text-xs text-slate-500">{note}</p>
    </>
  );
}

function Waterfall({
  bridge,
  usd,
  pct,
  labels,
}: {
  bridge: Model["history"]["economics"]["histBridge"];
  usd: (value: number) => string;
  pct: (value: number | null, digits?: number) => string;
  labels: (key: string) => string;
}) {
  const revenue = bridge.recognizedRevenue || 1;
  const rows = [
    ["revenue", bridge.recognizedRevenue, 100, "bg-teal-700"],
    [
      "labor",
      -bridge.directLaborCost,
      (bridge.directLaborCost / revenue) * 100,
      "bg-slate-500",
    ],
    [
      "support",
      -bridge.supportCost,
      (bridge.supportCost / revenue) * 100,
      "bg-slate-500",
    ],
    [
      "overhead",
      -bridge.sharedOverhead,
      (bridge.sharedOverhead / revenue) * 100,
      "bg-slate-500",
    ],
    [
      "rework",
      -bridge.reworkCost,
      (bridge.reworkCost / revenue) * 100,
      "bg-amber-500",
    ],
    [
      "investment",
      -bridge.investmentCost,
      (bridge.investmentCost / revenue) * 100,
      "bg-slate-500",
    ],
    ["contribution", bridge.contribution, bridge.marginPct ?? 0, "bg-teal-900"],
  ] as const;
  return (
    <div className="space-y-2">
      {rows.map(([key, amount, share, tone]) => (
        <div
          key={key}
          className="grid grid-cols-[minmax(0,1fr)_120px_auto] items-center gap-2 text-xs"
        >
          <span>{labels(key)}</span>
          <span className="h-2 rounded bg-slate-100">
            <span
              className={`block h-2 rounded ${tone}`}
              style={{
                width: `${Math.min(100, (Math.abs(amount) / revenue) * 100)}%`,
              }}
            />
          </span>
          <b className="tabular-nums">
            {`${usd(amount)} (${pct(Math.abs(share), 1)})`}
          </b>
        </div>
      ))}
    </div>
  );
}
