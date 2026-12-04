"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { EnterpriseInventory } from "./EnterpriseInventory";
import { FoundationProjection } from "./FoundationProjection";
import { WorkspaceSettingsReference } from "./WorkspaceSettingsReference";
import {
  automationInputs,
  automationPreview,
  demoScenes,
  reportingDayOffset,
} from "@/lib/pulse/workspace-features";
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

type WorkspaceScope = {
  organizationId: string;
  accountId: string;
  page: string;
  operatingDate: string;
  from: string;
  through: string;
  portfolio?: boolean;
};
const period = ({
  organizationId,
  accountId,
  from,
  through,
}: WorkspaceScope) => ({ organizationId, accountId, from, through });
const money = (locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
function linkTo(
  page: string,
  accountId: string,
  date: string,
  extras: Record<string, string> = {},
) {
  return `/pulse?${new URLSearchParams({ page, account: accountId, date, ...extras })}`;
}
function monday(day: string) {
  const shift = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7;
  return reportingDayOffset(day, -shift);
}
export function PortfolioCommand(
  scope: WorkspaceScope & { onAccount: (id: string) => void },
) {
  const trpc = useTRPC(),
    t = usePulseText(),
    locale = useLocale();
  const [horizon, setHorizon] = useState<4 | 8 | 12 | 16 | 26 | 52>(16);
  const [grain, setGrain] = useState<"WEEK" | "MONTH">("WEEK");
  const input = period(scope);
  const portfolio = useQuery(
    trpc.pulse.portfolio.queryOptions({
      organizationId: scope.organizationId,
      from: scope.from,
      through: scope.through,
      leadershipOnly: true,
    }),
  );
  const forecast = useQuery(
    trpc.pulse.planning.forecast.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      operatingDate: scope.operatingDate,
      start: monday(scope.operatingDate),
      horizon,
      grain,
      portfolio: scope.portfolio,
    }),
  );
  const account = useQuery({
    ...trpc.pulse.dashboard.queryOptions(input),
    enabled: !scope.portfolio,
  });
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const number = (value: number | null | undefined) =>
    value == null ? "—" : fmt.format(value);
  const periods = forecast.data?.totals ?? [];
  const rows = forecast.data?.accounts ?? [];
  const top = [...periods]
    .filter(({ gapFte }) => gapFte != null)
    .sort((a, b) => b.gapFte! - a.gapFte!)[0];
  const display =
    portfolio.data?.filter(
      (row) => scope.portfolio || row.account.id === scope.accountId,
    ) ?? [];
  const accountOptions = [
    ...new Map(rows.map((row) => [row.accountId, row.accountName])).entries(),
  ];
  const opportunities = display.flatMap((row) =>
    row.opportunities.map((opportunity) => ({
      account: row.account,
      opportunity,
    })),
  );
  const maximum = Math.max(
    1,
    ...periods.flatMap((row) => [row.requiredFte ?? 0, row.plannedFte ?? 0]),
  );
  const hasFte = periods.some(
    (row) => row.requiredFte !== null || row.plannedFte !== null,
  );
  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-[#152c28]">
            {t("commandHeading")}
          </h1>
          <p className="mt-1 text-sm text-[#4c625a]">
            {scope.portfolio ? t("allAccounts") : account.data?.account.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Field label={t("forecastHorizon")}>
            <select
              className={selectClass}
              value={horizon}
              onChange={(e) =>
                setHorizon(Number(e.target.value) as typeof horizon)
              }
            >
              {[4, 8, 12, 16, 26, 52].map((weeks) => (
                <option key={weeks} value={weeks}>
                  {weeks}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("granularity")}>
            <select
              className={selectClass}
              value={grain}
              onChange={(e) => setGrain(e.target.value as typeof grain)}
            >
              <option value="WEEK">{t("weekly")}</option>
              <option value="MONTH">{t("monthly")}</option>
            </select>
          </Field>
        </div>
      </div>
      {(portfolio.error || forecast.error) && (
        <Notice error>
          {portfolio.error?.message ?? forecast.error?.message}
        </Notice>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <Metric
          label={t("peakCapacityGap")}
          value={top?.gapFte}
          suffix=" FTE"
          dark
        />
        <Metric
          label={t("observedCompletion")}
          value={
            display.length
              ? display.reduce((sum, row) => sum + row.metrics.completions, 0)
              : null
          }
        />
        <Metric
          label={t("decisionOpportunities")}
          value={portfolio.data ? opportunities.length : null}
        />
      </div>
      <Panel
        title={t("decisionOpportunities")}
        action={
          <Button asChild variant="outline">
            <Link
              href={linkTo(
                "decision-lab",
                scope.accountId,
                scope.operatingDate,
              )}
            >
              {t("pages.decision-lab")}
            </Link>
          </Button>
        }
      >
        {opportunities.length ? (
          <ul className="divide-y divide-[#e4ede7]">
            {opportunities.slice(0, 6).map(({ account, opportunity }) => (
              <li
                key={`${account.id}:${opportunity.workflow}`}
                className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto]"
              >
                <div>
                  <strong>{account.name}</strong>
                  <p className="text-[#52675f]">{`${t(opportunity.signal)} · ${number(opportunity.value)}% · ${t("target")} ${number(opportunity.target)}%`}</p>
                </div>
                <Link
                  className="inline-flex w-fit items-center gap-1 text-[#146659] underline"
                  href={linkTo(
                    "decision-lab",
                    account.id,
                    scope.operatingDate,
                    { workflow: opportunity.workflow },
                  )}
                >
                  {t("openWorkflow")}{" "}
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Notice>
            {portfolio.isPending ? t("loading") : t("noDecisionSignals")}
          </Notice>
        )}
      </Panel>
      <Panel
        title={t("demandSupplyTitle")}
        action={
          <Button asChild variant="outline">
            <Link
              href={linkTo(
                "forecast",
                scope.portfolio ? "all" : scope.accountId,
                scope.operatingDate,
              )}
            >
              {t("pages.forecast")}
            </Link>
          </Button>
        }
      >
        {hasFte ? (
          <div className="overflow-x-auto pb-2">
            <div className="mb-4 flex flex-wrap gap-4 text-xs text-[#3e554e]">
              <span>
                <i
                  aria-hidden="true"
                  className="mr-2 inline-block size-2 bg-[#517bc5]"
                />
                {t("requiredFte")}
              </span>
              <span>
                <i
                  aria-hidden="true"
                  className="mr-2 inline-block size-2 bg-[#218479]"
                />
                {t("plannedFte")}
              </span>
            </div>
            <div className="flex min-w-max items-end gap-3 border-b border-[#dce8e2]">
              {periods.map((row) => (
                <div
                  key={row.period}
                  className="flex w-12 shrink-0 flex-col items-center"
                  title={`${row.period}: ${t("requiredFte")} ${number(row.requiredFte)}, ${t("plannedFte")} ${number(row.plannedFte)}`}
                >
                  <div
                    className="flex h-36 items-end gap-1.5"
                    aria-hidden="true"
                  >
                    <span
                      className="w-3 rounded-t-sm bg-[#517bc5]"
                      style={{
                        height: `${(100 * (row.requiredFte ?? 0)) / maximum}%`,
                      }}
                    />
                    <span
                      className="w-3 rounded-t-sm bg-[#218479]"
                      style={{
                        height: `${(100 * (row.plannedFte ?? 0)) / maximum}%`,
                      }}
                    />
                  </div>
                  <span className="py-2 text-center text-[11px] tabular-nums text-[#52675f]">
                    {row.period.slice(5)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Notice>{forecast.isPending ? t("loading") : t("noEvidence")}</Notice>
        )}
      </Panel>
      <Panel title={t("riskHeatmap")}>
        {accountOptions.length && periods.length ? (
          <Table
            headers={[t("client"), ...periods.map(({ period }) => period)]}
            rows={accountOptions.map(([id, name]) => [
              <button
                type="button"
                key={id}
                className="text-left font-semibold text-[#146659] underline"
                onClick={() => scope.onAccount(id)}
              >
                {name}
              </button>,
              ...periods.map(({ period }) => {
                const value = rows.find(
                  (r) => r.accountId === id && r.period === period,
                )?.gapFte;
                const style =
                  value == null
                    ? "bg-slate-100 text-slate-600"
                    : value <= 0
                      ? "bg-[#e7f3ec] text-[#164f3f]"
                      : value < 15
                        ? "bg-[#fff0ce] text-[#67450b]"
                        : "bg-[#fae2df] text-[#8a302a]";
                return (
                  <Link
                    key={period}
                    className={`inline-block rounded px-2 py-1 text-center tabular-nums ${style}`}
                    href={linkTo("forecast", id, scope.operatingDate, {
                      forecastStart: period,
                    })}
                    aria-label={`${name}, ${period}, ${t("peakCapacityGap")} ${number(value)}`}
                  >
                    {number(value)}
                  </Link>
                );
              }),
            ])}
          />
        ) : (
          <Notice>{t("noEvidence")}</Notice>
        )}
      </Panel>
      <DecisionReference {...scope} inbox workforce />
    </div>
  );
}

export function DecisionReference(
  scope: WorkspaceScope & { inbox?: boolean; workforce?: boolean },
) {
  const trpc = useTRPC(),
    t = usePulseText();
  const q = useQuery(
    trpc.pulse.workspace.decisionReference.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      portfolio: scope.portfolio,
    }),
  );
  if (!q.data) return null;
  const { templates, receipts, staffHistory } = q.data;
  return (
    <div className="space-y-5 pb-4">
      {scope.inbox && templates.length > 0 && (
        <Panel
          title={t("referenceInbox")}
          action={
            <span className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
              {t("demoFixture")}
            </span>
          }
        >
          <div className="grid gap-4 xl:grid-cols-3">
            {templates.map((template) => (
              <article
                key={template.id}
                className="rounded-lg border border-[#dce8e2] bg-[#f8fbf8] px-4 py-4"
              >
                <p className="text-xs font-semibold text-[#52675f]">
                  {template.account} · {template.severity}
                </p>
                <h3 className="my-2 text-sm font-semibold">
                  {template.queues}
                </h3>
                <p className="text-sm text-[#52675f]">{template.issue}</p>
                <p className="my-3 text-xs text-[#52675f]">
                  {template.owner} · {template.dueDate}
                </p>
                {template.levers.length > 0 && (
                  <details className="mb-3 text-sm">
                    <summary className="cursor-pointer font-medium text-[#146659]">
                      {t("referenceOptions")}
                    </summary>
                    <ul className="mt-2 list-disc space-y-2 pl-5">
                      {template.levers.map((lever) => (
                        <li key={lever.name}>
                          <strong>{lever.name}</strong>
                          {(lever.strategy || lever.risk) && (
                            <p className="text-[#52675f]">
                              {[lever.strategy, lever.risk]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <Link
                  className="text-sm font-medium text-[#146659] underline"
                  href={linkTo(
                    "decision-lab",
                    template.accountId,
                    scope.operatingDate,
                    { step: "simulate" },
                  )}
                >
                  {t("openWorkflow")}
                </Link>
              </article>
            ))}
          </div>
        </Panel>
      )}
      {receipts.length > 0 && (
        <Panel
          title={t("referenceReceipts")}
          action={
            <span className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
              {t("demoFixture")}
            </span>
          }
        >
          <Table
            headers={[
              t("name"),
              t("client"),
              t("status"),
              t("baseline"),
              t("simulated"),
              t("observation"),
            ]}
            rows={receipts.map((receipt) => [
              receipt.name,
              receipt.account,
              t(receipt.status),
              `${receipt.baseline} FTE`,
              `${receipt.projected} FTE`,
              t("noEvidence"),
            ])}
          />
        </Panel>
      )}
      {scope.workforce && staffHistory?.length > 0 && (
        <Panel
          title={t("workforceTrace")}
          action={
            <span className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-900">
              {t("demoFixture")}
            </span>
          }
        >
          {staffHistory.map(({ account, rows }) => (
            <details
              key={account}
              className="border-b border-[#dce8e2] py-3 last:border-b-0"
            >
              <summary className="cursor-pointer text-sm font-semibold text-[#146659]">
                {account}
              </summary>
              <div className="pt-3">
                <Table
                  headers={[
                    t("date"),
                    t("headcount"),
                    t("workedFte"),
                    t("requiredFte"),
                  ]}
                  rows={rows.map(
                    ({ date, headcount, workedFte, requiredFte }) => [
                      date,
                      headcount,
                      workedFte,
                      requiredFte,
                    ],
                  )}
                />
              </div>
            </details>
          ))}
        </Panel>
      )}
    </div>
  );
}

export function CapabilityForecast(scope: WorkspaceScope) {
  const trpc = useTRPC(),
    t = usePulseText();
  const q = useQuery(trpc.pulse.dashboard.queryOptions(period(scope)));
  const [workerId, setWorker] = useState("");
  const [queueId, setQueue] = useState("");
  const [hours, setHours] = useState("");
  const worker = q.data?.workers.find((row) => row.id === workerId);
  const queue = q.data?.workTypes.find((row) => row.id === queueId);
  const currentSkill =
    queue?.requiredSkill &&
    q.data?.activities.some((row) => {
      const payload = row.payload as { skill?: string; validUntil?: string };
      return (
        row.kind === "CERTIFICATION" &&
        row.workerId === workerId &&
        queue.requiredSkill === payload.skill &&
        String(payload.validUntil).slice(0, 10) >= scope.operatingDate
      );
    });
  const trainingHours = Number(hours);
  const plannedUnits =
    worker &&
    queue &&
    Number.isFinite(trainingHours) &&
    trainingHours > 0 &&
    queue.standardMinutes > 0
      ? Math.floor((trainingHours * 60) / queue.standardMinutes)
      : null;
  if (q.error) return <Notice error>{q.error.message}</Notice>;
  if (!q.data) return <Notice>{t("loading")}</Notice>;
  return (
    <Panel title={t("crossTraining")}>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label={t("worker")}>
          <select
            className={selectClass}
            value={workerId}
            onChange={(e) => setWorker(e.target.value)}
          >
            <option value="">{t("selectWorker")}</option>
            {q.data.workers
              .filter((worker) => worker.active)
              .map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label={t("inventory.queues")}>
          <select
            className={selectClass}
            value={queueId}
            onChange={(e) => setQueue(e.target.value)}
          >
            <option value="">{t("chooseQueue")}</option>
            {q.data.workTypes.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("supervisedHours")}>
          <Input
            type="number"
            min="0"
            max="40"
            step="0.25"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </Field>
      </div>
      {worker && queue && (
        <p className="mt-3 text-sm text-[#52675f]">
          {t(currentSkill ? "currentQualification" : "requiresClearance")}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Metric
          label={t("trainingPotentialUnits")}
          value={trainingHours <= 40 ? plannedUnits : null}
        />
        <Metric
          label={t("supervisedHours")}
          value={
            trainingHours > 0 && trainingHours <= 40 ? trainingHours : null
          }
        />
      </div>
      <p className="mt-3 text-sm text-[#52675f]">
        {t("trainingScenarioBasis")}
      </p>
    </Panel>
  );
}

export function WorkspaceEvidence(scope: WorkspaceScope) {
  const trpc = useTRPC(),
    t = usePulseText();
  const input = period(scope);
  const q = useQuery(trpc.pulse.workspace.evidence.queryOptions(input));
  const foundation = useQuery({
    ...trpc.pulse.workspace.foundation.queryOptions({
      organizationId: scope.organizationId,
      accountId: scope.accountId,
      portfolio: !!scope.portfolio,
    }),
    enabled: scope.page === "data-foundation",
  });
  const [tab, setTab] = useState<
    "workers" | "teams" | "archetypes" | "queues" | "sources"
  >("workers");
  const [filter, setFilter] = useState("");
  if (q.error) return <Notice error>{q.error.message}</Notice>;
  if (!q.data) return <Notice>{t("loading")}</Notice>;
  const d = q.data;
  const exportUrl = (format: string) =>
    `/api/pulse/export?${new URLSearchParams({ ...input, format })}`;
  const match = (...items: (string | null)[]) =>
    items.some((item) =>
      item?.toLowerCase().includes(filter.trim().toLowerCase()),
    );
  const enterprise = scope.page === "enterprise-dataset";
  const archetypes = [
    ...new Set(
      d.queues.flatMap((queue) => (queue.archetype ? [queue.archetype] : [])),
    ),
  ].sort();
  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t(`pages.${scope.page}`)}
          </h1>
          <p className="mt-1 text-sm text-[#52675f]">
            {d.account.name}
            {d.version ? ` · ${d.version}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <a href={exportUrl("roster")}>{t("exportRoster")}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={exportUrl("qa")}>{t("exportQa")}</a>
          </Button>
          <Button asChild variant="outline">
            <a href={exportUrl("dataset")}>{t("exportDataset")}</a>
          </Button>
        </div>
      </div>
      {scope.page === "data-foundation" && <FoundationProjection {...scope} />}
      {enterprise && d.enterprise && (
        <EnterpriseInventory
          inventory={d.enterprise}
          exportDataset={exportUrl("dataset")}
        />
      )}
      {enterprise && !d.enterprise && (
        <Panel title={t("datasetInventory")}>
          <div className="mb-4 flex flex-wrap gap-2">
            {(
              ["workers", "teams", "archetypes", "queues", "sources"] as const
            ).map((id) => (
              <Button
                type="button"
                key={id}
                aria-pressed={tab === id}
                variant={tab === id ? "default" : "outline"}
                onClick={() => setTab(id)}
              >
                {t(`inventory.${id}`)}
              </Button>
            ))}
          </div>
          {tab !== "sources" && (
            <Field label={t("searchDataset")}>
              <Input
                className="mb-4 max-w-md"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </Field>
          )}
          {tab === "workers" && (
            <Table
              headers={[t("name"), t("id"), t("team"), "FTE"]}
              rows={d.workers
                .filter((row) => match(row.name, row.externalId))
                .map((row) => [
                  row.name,
                  row.externalId,
                  d.teams.find((team) => team.id === row.teamId)?.name,
                  row.fte,
                ])}
            />
          )}
          {tab === "teams" && (
            <Table
              headers={[t("team"), t("role"), t("inventory.workers")]}
              rows={d.teams
                .filter((row) => match(row.name, row.externalId, row.lead))
                .map((row) => [
                  row.name,
                  row.lead,
                  d.workers.filter((worker) => worker.teamId === row.id).length,
                ])}
            />
          )}
          {tab === "archetypes" && (
            <Table
              headers={[t("inventory.archetypes"), t("inventory.queues")]}
              rows={archetypes
                .filter((row) => match(row))
                .map((row) => [
                  row,
                  d.queues.filter((queue) => queue.archetype === row).length,
                ])}
            />
          )}
          {tab === "queues" && (
            <Table
              headers={[
                t("name"),
                t("inventory.archetypes"),
                t("PROCESS"),
                t("standardMinutes"),
                t("slaHours"),
              ]}
              rows={d.queues
                .filter((row) => match(row.name, row.externalId, row.archetype))
                .map((row) => [
                  row.name,
                  row.archetype,
                  row.process.name,
                  row.standardMinutes,
                  row.slaHours,
                ])}
            />
          )}
          {tab === "sources" && (
            <p className="text-sm text-[#52675f]">{t("evidenceSourceText")}</p>
          )}
        </Panel>
      )}
      {(!enterprise || tab === "sources") && (
        <>
          <Panel title={t("datasetSources")}>
            <Table
              headers={[
                t("dataSource"),
                t("kind"),
                t("evidenceBasis"),
                t("count"),
                t("date"),
              ]}
              rows={d.sources.map((row) => [
                row.source,
                t(row.kind),
                t(`basis.${row.basis}`),
                row.count,
                row.latest?.slice(0, 10),
              ])}
            />
          </Panel>
          {!foundation.data && (
            <Panel title={t("reconciliationGaps")}>
              <p className="text-sm text-[#52675f]">
                {d.sources.some(({ kind }) => kind === "FINANCE")
                  ? t("reconciliationWithFinance")
                  : t("reconciliationWithoutFinance")}
              </p>
            </Panel>
          )}
          <Panel title={t("evidence")}>
            <Table
              headers={[
                t("id"),
                t("kind"),
                t("dataSource"),
                t("date"),
                t("evidence"),
              ]}
              rows={d.records.map((row) => [
                row.externalId,
                t(row.kind),
                row.source,
                row.occurredAt.slice(0, 10),
                <details key={`${row.source}:${row.externalId}`}>
                  <summary className="cursor-pointer font-medium text-[#146659]">
                    {t("inspectEvidence")}
                  </summary>
                  <pre className="max-w-xs whitespace-pre-wrap break-words text-xs">
                    {row.details}
                  </pre>
                </details>,
              ])}
            />
          </Panel>
        </>
      )}
    </div>
  );
}

export function WorkspaceSettings(
  scope: WorkspaceScope & {
    version?: string | null;
    preset?: string | null;
    scene?: string | null;
  },
) {
  const trpc = useTRPC(),
    t = usePulseText(),
    cache = useQueryClient();
  const [scene, setScene] =
    useState<(typeof demoScenes)[number]>("reset-baseline");
  const update = useMutation(
    trpc.pulse.workspace.updateDemo.mutationOptions({
      onSuccess: () =>
        cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() }),
    }),
  );
  if (!scope.version) return null;
  const input = {
    organizationId: scope.organizationId,
    accountId: scope.accountId,
  };
  return (
    <>
      <Panel title={t("datasetSettings")}>
        <p className="mb-4 text-sm text-[#52675f]">
          {scope.version} · {t(`scene.${scope.scene || "reset-baseline"}`)}
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label={t("datasetPreset")}>
            <select
              className={selectClass}
              value={scope.preset ?? "client-demo-3"}
              disabled={update.isPending}
              onChange={(e) =>
                update.mutate({
                  ...input,
                  change: {
                    type: "preset",
                    value:
                      e.target.value === "enterprise-10"
                        ? "enterprise-10"
                        : "client-demo-3",
                  },
                })
              }
            >
              <option value="client-demo-3">{t("clientDemo")}</option>
              <option value="enterprise-10">{t("enterpriseDemo")}</option>
            </select>
          </Field>
          <Field label={t("demoScene")}>
            <select
              className={selectClass}
              value={scene}
              onChange={(e) => setScene(e.target.value as typeof scene)}
            >
              {demoScenes.map((id) => (
                <option key={id} value={id}>
                  {t(`scene.${id}`)}
                </option>
              ))}
            </select>
          </Field>
          <Button
            type="button"
            disabled={update.isPending}
            onClick={() =>
              update.mutate({
                ...input,
                change: { type: "scene", value: scene },
              })
            }
          >
            {t("startDemoScene")}
          </Button>
        </div>
        {update.error && <Notice error>{update.error.message}</Notice>}
      </Panel>
      <WorkspaceSettingsReference {...scope} />
    </>
  );
}

const initialAssumptions = {
  weeklyUnits: "1000",
  baselineMinutes: "10",
  coveragePct: "40",
  handbackPct: "10",
  reviewMinutes: "2",
  processingRate: "60",
  runtimeCost: "0.25",
  laborRate: "30",
};
type Driver = keyof typeof initialAssumptions;
const driverKeys = Object.keys(initialAssumptions) as Driver[];
export function WorkRedesign(scope: WorkspaceScope) {
  const trpc = useTRPC(),
    t = usePulseText(),
    cache = useQueryClient(),
    locale = useLocale();
  const input = {
    organizationId: scope.organizationId,
    accountId: scope.accountId,
  };
  const q = useQuery(trpc.pulse.workspace.automation.queryOptions(input));
  const refresh = () =>
    cache.invalidateQueries({ queryKey: trpc.pulse.workspace.pathKey() });
  const save = useMutation(
    trpc.pulse.workspace.saveAutomation.mutationOptions({ onSuccess: refresh }),
  );
  const review = useMutation(
    trpc.pulse.workspace.reviewAutomation.mutationOptions({
      onSuccess: refresh,
    }),
  );
  const [values, setValues] = useState(initialAssumptions);
  const [name, setName] = useState("");
  const [queueId, setQueueId] = useState("");
  const [taskStep, setTaskStep] = useState("");
  const queue = q.data?.queues.find((row) => row.id === queueId);
  const calculation = automationInputs.safeParse(
    Object.fromEntries(
      driverKeys.map((key) => [
        key,
        values[key].trim() === "" ? undefined : Number(values[key]),
      ]),
    ),
  );
  const result = calculation.success
    ? automationPreview(calculation.data)
    : null;
  if (q.error) return <Notice error>{q.error.message}</Notice>;
  if (!q.data) return <Notice>{t("loading")}</Notice>;
  const cash = money(locale);
  return (
    <div className="space-y-5 pb-12">
      <h1 className="text-3xl font-semibold tracking-tight">
        {t("pages.work-redesign")}
      </h1>
      <Panel title={t("partitionTask")}>
        {!q.data.queues.length ? (
          <Notice>{t("empty")}</Notice>
        ) : (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (queue && calculation.success)
                save.mutate({
                  ...input,
                  name,
                  queueId: queue.id,
                  taskStep,
                  assumptions: calculation.data,
                });
            }}
          >
            <div className="grid gap-3 md:grid-cols-3">
              <Field label={t("name")}>
                <Input
                  required
                  value={name}
                  maxLength={120}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label={t("inventory.queues")}>
                <select
                  className={selectClass}
                  required
                  value={queueId}
                  onChange={(e) => {
                    setQueueId(e.target.value);
                    const standard = q.data.queues.find(
                      (row) => row.id === e.target.value,
                    )?.standardMinutes;
                    if (standard !== undefined)
                      setValues((current) => ({
                        ...current,
                        baselineMinutes: String(standard),
                      }));
                  }}
                >
                  <option value="">{t("chooseQueue")}</option>
                  {q.data.queues.map((row) => (
                    <option key={row.id} value={row.id}>
                      {row.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("taskStep")}>
                <Input
                  required
                  value={taskStep}
                  maxLength={300}
                  onChange={(e) => setTaskStep(e.target.value)}
                />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {driverKeys.map((key) => (
                <Field key={key} label={t(`automationDrivers.${key}`)}>
                  <Input
                    required
                    min="0"
                    type="number"
                    step="any"
                    value={values[key]}
                    onChange={(e) =>
                      setValues({ ...values, [key]: e.target.value })
                    }
                  />
                </Field>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                label={t("automationHandbacks")}
                value={result?.handbacks}
              />
              <Metric
                label={t("automationHumanHours")}
                value={result?.humanHours}
              />
              <Metric
                label={t("automationReleasedHours")}
                value={result?.releasedHours}
              />
              <Metric
                label={t("automationNet")}
                value={result?.weeklyNet}
                suffix=" USD"
              />
            </div>
            <p className="text-sm text-[#52675f]">
              {result
                ? `${t("simulated")} · ${t("automationRuntime")} ${cash.format(result.runtimeSpend)}`
                : t("noEvidence")}
            </p>
            <Button disabled={!calculation.success || save.isPending}>
              {t("saveAutomation")}
            </Button>
          </form>
        )}
        {(save.error || review.error) && (
          <Notice error>{save.error?.message ?? review.error?.message}</Notice>
        )}
      </Panel>
      <Panel title={t("savedAutomation")}>
        <Table
          headers={[t("name"), t("taskStep"), t("status"), t("actions")]}
          rows={q.data.studies.map((study) => [
            study.name,
            study.taskStep,
            t(study.status),
            q.data.canApprove && study.status === "PROPOSED" ? (
              <div key={study.id} className="flex flex-wrap gap-2">
                {(["APPROVED", "REJECTED"] as const).map((decision) => (
                  <Button
                    key={decision}
                    type="button"
                    variant="outline"
                    disabled={review.isPending}
                    onClick={() =>
                      review.mutate({
                        ...input,
                        studyId: study.id,
                        version: study.version,
                        decision,
                      })
                    }
                  >
                    {t(decision === "APPROVED" ? "approve" : "reject")}
                  </Button>
                ))}
              </div>
            ) : null,
          ])}
        />
      </Panel>
    </div>
  );
}
