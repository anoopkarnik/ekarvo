"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { csvCell } from "@/lib/pulse/csv";
import { isPlanningDate, planningMonday } from "@/lib/pulse/planning-dates";
import { useTRPC } from "@/trpc/client";
import {
  Button,
  Field,
  Input,
  Notice,
  Panel,
  selectClass,
  Table,
} from "./ui";
import type { PlanningPageProps } from "./PlanningViews";
import { ForecastChart, ForecastObserved } from "./ForecastCharts";
import { usePulseWorkspace } from "./usePulseWorkspace";

const horizons = [4, 8, 12, 16, 26, 52] as const;
const versions = ["published", "working", "explicit"] as const;
type Horizon = (typeof horizons)[number];
type Version = (typeof versions)[number];

export default function PlanningForecast({
  organizationId,
  accountId,
  operatingDate,
  portfolio = false,
}: PlanningPageProps) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const trpc = useTRPC(),
    location = usePathname(),
    router = useRouter(),
    params = useSearchParams();
  const { organization } = usePulseWorkspace();
  const givenDate = params.get("forecastStart");
  const start =
    givenDate && isPlanningDate(givenDate)
      ? givenDate
      : planningMonday(operatingDate);
  const choice = Number(params.get("horizon")) as Horizon;
  const horizon = horizons.includes(choice) ? choice : 16;
  const grain = params.get("grain") === "MONTH" ? "MONTH" : "WEEK";
  const choiceVersion = params.get("forecastVersion") as Version;
  const version = versions.includes(choiceVersion)
    ? choiceVersion
    : "published";
  const accounts =
    organization?.accounts.filter(
      (account) => account.role === "COO_EXECUTIVE",
    ) ?? [];
  const forecastAccount = portfolio
    ? accounts.find((account) => account.id === params.get("forecastAccount"))
    : undefined;
  const allAccounts = portfolio && !forecastAccount;
  const queueId = allAccounts ? undefined : params.get("queue") || undefined;
  const query = useQuery(
    trpc.pulse.planning.forecast.queryOptions({
      organizationId,
      accountId: forecastAccount?.id ?? accountId,
      operatingDate,
      start,
      horizon,
      grain,
      version,
      portfolio: allAccounts,
      queueId,
    }),
  );
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const format = (value: number | null) =>
    value === null ? t("unavailable") : number.format(value);
  const periodFormatter = new Intl.DateTimeFormat(locale, {
    month: "short",
    ...(grain === "MONTH" ? { year: "numeric" } : { day: "numeric" }),
    timeZone: "UTC",
  });
  const formatPeriod = (period: string) =>
    periodFormatter.format(
      new Date(period.length === 7 ? `${period}-01` : period),
    );
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === "forecastAccount") next.delete("queue");
    router.push(`${location}?${next}`, { scroll: false });
  };
  const exportForecast = () => {
    if (!query.data) return;
    const rows = query.data.rows.map((row) => [
      row.period,
      row.accountName,
      row.queueName,
      row.arrivals,
      row.demand,
      row.requiredHours,
      row.requiredFte,
      row.plannedHours,
      row.plannedFte,
      row.gapUnits,
      row.gapFte,
      row.approvedUnits,
      row.source,
    ]);
    const csv = [
      [
        "period",
        "account",
        "queue",
        "arrivals",
        "demand",
        "requiredHours",
        "requiredFte",
        "plannedHours",
        "plannedFte",
        "uncoveredUnits",
        "uncoveredFte",
        "approvedIntake",
        "source",
      ],
      ...rows,
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `pulse-forecast-${start}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const result = query.data;
  const totals = result?.totals ?? [];
  const first = result?.currentWeek;
  const overview = result?.horizonSummary;
  const portfolioHref = new URLSearchParams({ page: "portfolio" });
  for (const key of ["account", "date", "from", "through"]) {
    const value = params.get(key);
    if (value) portfolioHref.set(key, value);
  }
  const isLeadership = accounts.some((account) => account.id === accountId);
  const clock = new Intl.DateTimeFormat(locale, {
    timeZone: result?.staffing?.timezone ?? "UTC",
    hour: "2-digit",
    minute: "2-digit",
  });
  const headers = [
    t("period"),
    t("demandUnits"),
    t("forecastInventory"),
    t("requiredHours"),
    t("requiredFte"),
    t("plannedFte"),
    t("forecastNetGap"),
    t("forecastGrossGap"),
    t("gapUnits"),
    t("approvedIntake"),
    t("source"),
  ];
  const summary = (row: (typeof totals)[number]) => [
    format(row.demand),
    t("forecastInventoryValue", {
      opening: format(row.openingInventory),
      closing: format(row.closingInventory),
    }),
    format(row.requiredHours),
    format(row.requiredFte),
    row.plannedFte === null && row.knownSupplyDays > 0
      ? t("forecastPartialSupply", {
          value: format(row.knownPlannedFte),
          coverage: format((100 * row.knownSupplyDays) / row.totalQueueDays),
        })
      : format(row.plannedFte),
    format(row.netGapFte),
    format(row.grossUncoveredFte),
    row.gapUnits === null && row.knownGapUnits > 0
      ? t("forecastAtLeast", { value: format(row.knownGapUnits) })
      : format(row.gapUnits),
    format(row.approvedUnits),
    t(row.source),
  ];
  return (
    <div className="space-y-5">
      {isLeadership && (
        <Link className="inline-block text-sm font-medium text-teal-700 underline" href={`${location}?${portfolioHref}`}>
          {t("forecastBack")}
        </Link>
      )}
      <Panel
        title={t("demandOutlook")}
        action={
          <Button
            variant="outline"
            disabled={!query.data?.rows.length}
            onClick={exportForecast}
          >
            {t("exportForecast")}
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label={t("forecastVersion")}>
            <select
              className={selectClass}
              value={version}
              onChange={(event) =>
                update("forecastVersion", event.target.value)
              }
            >
              <option value="published">{t("forecastVersionPublished")}</option>
              <option value="working">{t("forecastVersionWorking")}</option>
              <option value="explicit">{t("forecastVersionExplicit")}</option>
            </select>
          </Field>
          <Field label={t("forecastStartDate")}>
            <Input
              type="date"
              value={start}
              onChange={(event) => update("forecastStart", event.target.value)}
            />
          </Field>
          <Field label={t("forecastHorizon")}>
            <select
              className={selectClass}
              value={horizon}
              onChange={(event) => update("horizon", event.target.value)}
            >
              {horizons.map((value) => (
                <option key={value} value={value}>
                  {t("weekCount", { count: value })}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("granularity")}>
            <select
              className={selectClass}
              value={grain}
              onChange={(event) => update("grain", event.target.value)}
            >
              <option value="WEEK">{t("weekly")}</option>
              <option value="MONTH">{t("monthly")}</option>
            </select>
          </Field>
          {portfolio && (
            <Field label={t("forecastAccount")}>
              <select
                className={selectClass}
                value={forecastAccount?.id ?? ""}
                onChange={(event) =>
                  update("forecastAccount", event.target.value)
                }
              >
                <option value="">{t("forecastAllAccounts")}</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {!allAccounts && (
            <Field label={t("queue")}>
              <select
                className={selectClass}
                value={queueId ?? ""}
                onChange={(event) => update("queue", event.target.value)}
              >
                <option value="">{t("allQueues")}</option>
                {(query.data?.queues ?? []).map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <p className="mt-4 text-sm text-slate-600">
          {t(
            version === "working"
              ? "forecastMethodWorking"
              : version === "explicit"
                ? "forecastMethodExplicit"
                : "forecastMethod",
          )}
        </p>
      </Panel>
      {query.isPending && <Notice>{t("loading")}</Notice>}
      {query.error && <Notice error>{query.error.message}</Notice>}
      {query.data && !totals.length && <Notice>{t("emptyQueues")}</Notice>}
      {!!totals.length && first && overview && result && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              [t("forecastCurrentRequired"), format(first.requiredFte)],
              [t("forecastCurrentSupply"), first.plannedFte === null && first.knownSupplyDays ? t("forecastPartialSupply", {
                value: format(first.knownPlannedFte),
                coverage: format(100 * first.knownSupplyDays / first.totalQueueDays),
              }) : format(first.plannedFte)],
              [t("forecastTotalDemand"), format(overview.demand)],
              [t("gapUnits"), overview.gapUnits === null && overview.knownGapUnits ? t("forecastAtLeast", { value: format(overview.knownGapUnits) }) : format(overview.gapUnits)],
            ].map(([label, value], index) => (
              <div key={label} className={`rounded-xl border p-5 ${index === 3 ? "border-slate-900 bg-slate-950 text-white" : "border-slate-200 bg-white text-slate-950"}`}>
                <p className={`text-xs font-medium ${index === 3 ? "text-teal-300" : "text-slate-500"}`}>{label}</p>
                <p className="mt-2 font-mono text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
              </div>
            ))}
          </div>
          <details className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <summary className="cursor-pointer text-sm font-semibold">{t("forecastNamedStaffing", { date: start })}</summary>
            <div className="mt-4 space-y-4">
              {result.staffing.hours > 0 && <p className="text-sm text-slate-600">
                {t("forecastScheduledHours", { hours: format(result.staffing.hours) })}
              </p>}
              {result.staffing.intervals.length ? (
                <Table
                  headers={[t("forecastPerson"), t("account"), t("queue"), t("forecastInterval"), t("forecastEligibility")]}
                  rows={result.staffing.intervals.map((interval) => [
                    interval.workerName,
                    interval.accountName,
                    interval.queueName,
                    t("periodRange", { from: clock.format(new Date(interval.from)), through: clock.format(new Date(interval.through)) }),
                    interval.proficiency === null
                      ? t("forecastUnverified")
                      : t("forecastQualified", { percent: format(interval.proficiency * 100) }),
                  ])}
                />
              ) : <Notice>{t("forecastNoIntervals")}</Notice>}
            </div>
          </details>
          <ForecastChart
            kind="staffing"
            rows={totals}
            format={format}
            formatPeriod={formatPeriod}
          />
          <ForecastChart
            kind="demand"
            rows={totals}
            format={format}
            formatPeriod={formatPeriod}
          />
          <Panel title={t("forecastFigures")}>
            <Table
              headers={headers}
              rows={totals.map((row) => [
                <div key={row.period}>
                  {formatPeriod(row.period)}
                  <small className="block text-slate-500">
                    {row.period} ·{" "}
                    {t("forecastDayCount", { count: row.eligibleDays })}
                  </small>
                </div>,
                ...summary(row),
              ])}
            />
          </Panel>
          {allAccounts && (
            <Panel title={t("accountForecast")}>
              <Table
                headers={[t("account"), ...headers.slice(1)]}
                rows={result.accountSummaries.map((row) => [
                  row.accountName,
                  ...summary(row),
                ])}
              />
            </Panel>
          )}
          <Panel title={t("queueForecast")}>
            <Table
              headers={[t("queue"), ...headers.slice(1)]}
              rows={result.queueSummaries.map((row) => [
                <div key={row.queueId}>
                  {row.queueName}
                  <small className="block text-slate-500">
                    {row.accountName}
                  </small>
                  {row.forecastRate > 0 && (
                    <details>
                      <summary>{t("forecastFormula")}</summary>
                      <p className="py-1">
                        {t("forecastFormulaBreakdown", {
                          arrivals: format(row.arrivals),
                          backlog: format(row.openingInventory),
                          rework: format(row.rework),
                          demand: format(row.demand),
                          rate: format(row.forecastRate),
                        })}
                      </p>
                    </details>
                  )}
                </div>,
                ...summary(row),
              ])}
            />
          </Panel>
          <Panel title={t("forecastAssumptions")}>
            <ul className="list-disc space-y-2 ps-4 text-sm text-slate-600">
              <li>{t("forecastRateBasis")}</li>
              <li>{t("forecastInventoryBasis")}</li>
              <li>{t("forecastPlanningBasis")}</li>
            </ul>
          </Panel>
          <ForecastObserved
            rows={result.observed}
            format={format}
            formatPeriod={formatPeriod}
          />
        </>
      )}
    </div>
  );
}
