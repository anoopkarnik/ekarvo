"use client";
import { WorkspaceSearch } from "@/components/workspace/WorkspaceSearch";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@workspace/ui/components/shadcn/sheet";
import { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  pulseRolePages,
  pulseSuites as suites,
  resolvePulseAccount,
  resolvePulsePage,
  type PulseSuite,
} from "@/lib/pulse/navigation";
import {
  reportingDate,
  reportingDayOffset,
} from "@/lib/pulse/workspace-features";
import { useLocale } from "next-intl";
import { usePulseWorkspace } from "./usePulseWorkspace";
import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/trpc/routers/_app";
import {
  Button,
  Field,
  Input,
  Metric,
  Notice,
  Panel,
  Table,
  Trend,
  selectClass,
  usePulseText,
} from "./ui";
import { DecisionLab, ActionLedger } from "./decisions";
import { ActivityForm, Configuration } from "./operations";
import {
  ContextStrip,
  MarginBridge,
  OpportunityCards,
  PortfolioMatrix,
} from "./command";
import type { RecoveryWorkflow } from "@/lib/pulse/presentation";
import { PlanningViews } from "./PlanningViews";
import { ForecastChallenge } from "./FrontlinePlan";
import { SkillsDevelopment } from "./SkillsDevelopment";
import { WorkRedesignStudio } from "./WorkRedesignStudio";
import { DecisionHistory } from "./DecisionHistory";
import { OutcomeReviewQueue } from "./OutcomeReviewQueue";
import { QualityIntelligence } from "./QualityIntelligence";
import { DecisionLabStudio } from "./DecisionLabStudio";
import { RecoveryOptions } from "./RecoveryOptions";
import { PageHeader } from "./PageHeader";
import { OperatingModelConfiguration } from "./OperatingModelConfiguration";
import { PortfolioCommandCenter } from "./PortfolioCommandCenter";
import { FrontlineViews } from "./FrontlineViews";
import {
  DecisionReference,
  PortfolioCommand,
  WorkspaceEvidence,
  WorkspaceSettings,
  WorkRedesign,
} from "./WorkspaceStudies";
export type Dashboard = inferRouterOutputs<AppRouter>["pulse"]["dashboard"];
export const dateKey = (date: Date) => date.toISOString().slice(0, 10);
const planning = new Set([
  "forecast",
  "capacity-planning",
  "forecast-review",
  "pipeline-starts",
  "contract-margin",
  "portfolio-economics",
]);
const frontline = new Set([
  "operations-desk",
  "whole-day-allocations",
  "work-queues",
  "work-coaching",
  "leave-availability",
  "team-performance",
  "quality-coaching",
  "onboarding-tracker",
  "skills-readiness",
  "team-day-board",
  "queue-assignments",
  "qa-desk",
  "team-requests",
  "my-day",
  "assigned-work",
  "my-quality",
  "my-development",
  "my-requests",
]);
const suiteForPage: Partial<Record<string, PulseSuite>> = {
  "decision-lab": "decision",
  "decision-history": "actions",
  "quality-coverage": "perform",
  "capability-radar": "develop",
};
function validDay(value: string | null): value is string {
  return (
    !!value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
export default function PulseWorkspace() {
  const t = usePulseText(),
    router = useRouter(),
    params = useSearchParams(),
    locale = useLocale();
  const [changingOperatingAccount, startOperatingAccountChange] = useTransition();
  const {
    data,
    organization: org,
    loading,
    error,
    refetch,
  } = usePulseWorkspace();
  const { account, portfolio } = resolvePulseAccount(
    org?.accounts ?? [],
    params.get("account"),
  );
  const page =
    account &&
    resolvePulsePage(account.role, params.get("page"), params.get("suite"));
  const title =
    page &&
    (suites.includes(page as PulseSuite) ? t(page) : t(`pages.${page}`));
  useEffect(() => {
    if (org?.isItAdmin && !org.suspended) router.replace("/pulse/admin");
  }, [org?.id, org?.isItAdmin, org?.suspended, router]);
  useEffect(() => {
    if (title) document.title = `${title} · ${t("brand")}`;
  }, [title, t]);
  if (error)
    return (
      <div className="p-6">
        <Notice error>{t("error")}</Notice>
        <Button onClick={() => refetch()}>{t("retry")}</Button>
      </div>
    );
  if (loading || !data)
    return (
      <div className="p-6">
        <Notice>{t("loading")}</Notice>
      </div>
    );
  const operating = params.get("date");
  const invalidDate = operating !== null && !validDay(operating);
  const defaultDate = org?.demoDataVersion
    ? "2026-11-09"
    : reportingDate(new Date(), org?.timezone || "Asia/Kolkata");
  const operatingDate = validDay(operating) ? operating : defaultDate;
  const fromParam = params.get("from"),
    throughParam = params.get("through");
  const from = validDay(fromParam)
    ? fromParam
    : reportingDayOffset(operatingDate, -83);
  const through =
    validDay(throughParam) && throughParam >= from
      ? throughParam
      : operatingDate >= from
        ? operatingDate
        : from;
  const displayDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeZone: "UTC",
  }).format(new Date(operatingDate));
  const navigate = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries(updates))
      if (value === null) next.delete(name);
      else next.set(name, value);
    router.push(`/pulse?${next}`, { scroll: false });
  };
  const setAccount = (id: string, nextPage?: string) => {
    const chosen = resolvePulseAccount(org?.accounts ?? [], id).account;
    navigate({
      account: id,
      page:
        nextPage ??
        (chosen?.role === account?.role ? params.get("page") : null),
      suite:
        chosen?.role === account?.role && !nextPage
          ? params.get("suite")
          : null,
      workflow: null,
      step: null,
      queue: null,
      view: null,
      receipt: null,
      observation: null,
    });
  };
  const workspace =
    account && org && page && !invalidDate
      ? {
          organizationId: org.id,
          accountId: account.id,
          page,
          operatingDate,
          from,
          through,
          portfolio,
        }
      : null;
  return (
    <div className="min-h-screen min-w-0 bg-[#f5f6f0] text-[#17252a]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#dae5df] bg-white px-4 py-3 md:px-8">
        <span className="text-sm font-semibold text-[#354f48]">
          {title ?? t("brand")}
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {workspace && org && !org.suspended && !org.isItAdmin && account && (
            <WorkspaceSearch key={org.id + ":" + account.id}
              label={t("findPage")} empty={t("noPageMatch")}
              context={`${account.name} · ${t(account.role)} · ${operatingDate}`}
              entries={pulseRolePages[account.role].map(destination => {
                const next = new URLSearchParams({
                  account: portfolio ? "all" : account.id,
                  date: operatingDate, from, through, page: destination,
                });
                return { id: destination, label: t(`pages.${destination}`),
                  hint: account.name, href: `/pulse?${next}` };
              })}
            />
          )}
          {!!org?.accounts.length && (
            <Field label={t("client")}>
              <select
                className={selectClass}
                value={portfolio ? "all" : (account?.id ?? "")}
                onChange={(e) => {
                  const id = e.target.value;
                  if (page === "operating-model") {
                    startOperatingAccountChange(() => setAccount(id));
                  } else {
                    setAccount(id);
                  }
                }}
              >
                {!account && (
                  <option value="" disabled>
                    {t("accountUnavailable")}
                  </option>
                )}
                {org!.accounts.some((a) => a.role === "COO_EXECUTIVE") && (
                  <option value="all">{t("allAccounts")}</option>
                )}
                {org!.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {data.platformAdmin && (
            <Link className="self-end p-3 text-xs" href="/admin/bpos">
              {t("platform")}
            </Link>
          )}
        </div>
      </header>
      {org?.suspended ? (
        <div className="p-6">
          <Notice error>{t("noAccess")}</Notice>
        </div>
      ) : workspace && account && org ? (
        <div className="mx-auto min-w-0 max-w-[1600px] px-4 pt-5 md:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#dbe7e0] bg-[#edf4ee] px-4 py-3 text-[#264b43]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <CalendarDays className="size-4" aria-hidden="true" />
              <strong>{displayDate}</strong>
              <span>{org.timezone}</span>
              {org.seeded && (
                <span className="rounded bg-white px-2 py-1 text-xs font-medium">
                  {t("demoFixture")}
                </span>
              )}
            </div>
            <Input
              type="date"
              aria-label={t("chooseDate")}
              className="w-auto"
              value={operatingDate}
              onChange={(event) => {
                if (validDay(event.target.value))
                  navigate({
                    date: event.target.value,
                    from: null,
                    through: null,
                  });
              }}
            />
          </div>
          {workspace.page === "portfolio" ? (
            <PortfolioCommandCenter
              key={account.id}
              {...workspace}
              onAccount={(id) => setAccount(id, "portfolio")}
              fallback={
                <PortfolioCommand
                  {...workspace}
                  onAccount={(id) => setAccount(id, "portfolio")}
                />
              }
            />
          ) : workspace.page === "operating-model" ? (
            <>
              <PageHeader page={workspace.page} fallback={title} accountName={account.name} operatingDate={operatingDate} />
              {changingOperatingAccount ? (
                <Notice>{t("operatingModel.loading")}</Notice>
              ) : portfolio ? (
                <Notice>{t("operatingModel.chooseAccount")}</Notice>
              ) : (
                <OperatingModelConfiguration
                  key={`${org.id}:${account.id}`}
                  organizationId={org.id}
                  accountId={account.id}
                  queueId={params.get("queue") ?? undefined}
                  view={params.get("view") === "inflow" ? "inflow" : "policy"}
                  onQueueChange={(queue) => navigate({ queue })}
                  onViewChange={(view) => navigate({ view })}
                />
              )}
            </>
          ) : workspace.page === "recovery-options" ? (
            <RecoveryOptions {...workspace} />
          ) : planning.has(workspace.page) ? (
            <>
              <PageHeader
                page={workspace.page}
                fallback={title}
                accountName={account.name}
                operatingDate={operatingDate}
              />
              <PlanningViews
                key={`${account.id}:${workspace.page}`}
                {...workspace}
              />
              {workspace.page === "forecast-review" && (
                <div className="pb-12">
                  <ForecastChallenge {...workspace} />
                </div>
              )}
            </>
          ) : frontline.has(workspace.page) ? (
            <>
              <PageHeader
                page={workspace.page}
                fallback={title}
                accountName={account.name}
                operatingDate={operatingDate}
              />
              <div className="space-y-5 pb-12">
                <FrontlineViews
                  key={`${account.id}:${workspace.page}`}
                  {...workspace}
                />
                {workspace.page === "team-day-board" && account.role === "TEAM_LEAD" && (
                  <OutcomeReviewQueue organizationId={workspace.organizationId} accountId={workspace.accountId} userId={data.userId} />
                )}
              </div>
            </>
          ) : workspace.page === "data-foundation" ||
            workspace.page === "enterprise-dataset" ? (
            <WorkspaceEvidence {...workspace} />
          ) : workspace.page === "work-redesign" ? (
            <WorkRedesignStudio
              key={account.id}
              {...workspace}
              fallback={<WorkRedesign {...workspace} />}
            />
          ) : workspace.page === "workspace-settings" ? (
            <>
              <WorkspaceSettings
                {...workspace}
                version={org.demoDataVersion}
                preset={org.demoPreset}
                scene={org.demoScene}
              />
              <AccountWorkspace
                {...workspace}
                suiteOverride="config"
                title={title}
                userId={data.userId}
                onSelectAccount={setAccount}
              />
            </>
          ) : (
            <>
              {workspace.page === "decision-history" && (
                <DecisionReference {...workspace} />
              )}
              {(() => {
                const accountView = (
                  <AccountWorkspace
                    key={`${org.id}:${account.id}`}
                    {...workspace}
                    suiteOverride={
                      suiteForPage[workspace.page] ??
                      (workspace.page as PulseSuite)
                    }
                    title={title}
                    userId={data.userId}
                    onSelectAccount={setAccount}
                  />
                );
                // Demo accounts show the prototype's Skills & development study.
                return workspace.page === "capability-radar" ? (
                  <div className="space-y-5 pb-12">
                    <PageHeader
                      page={workspace.page}
                      fallback={title}
                      accountName={account.name}
                      operatingDate={operatingDate}
                    />
                    <SkillsDevelopment
                      {...workspace}
                      fallback={
                        <>
                          <FrontlineViews
                            {...workspace}
                            page="skills-readiness"
                          />
                          {accountView}
                        </>
                      }
                    />
                  </div>
                ) : workspace.page === "decision-lab" ? (
                  <DecisionLabStudio
                    {...workspace}
                    fallback={
                      <>
                        <DecisionReference {...workspace} inbox />
                        {accountView}
                      </>
                    }
                  />
                ) : workspace.page === "quality-coverage" ? (
                  <QualityIntelligence {...workspace} fallback={accountView} />
                ) : workspace.page === "decision-history" ? (
                  <DecisionHistory {...workspace} userId={data.userId} observation={params.get("observation") ?? undefined} />
                ) : (
                  accountView
                );
              })()}
            </>
          )}
        </div>
      ) : (
        <div className="p-6">
          <Notice error={invalidDate || (!!params.get("account") && !account)}>
            {invalidDate
              ? t("invalidOperatingDate")
              : !!params.get("account") && !account
                ? t("accountUnavailable")
                : t("pending")}
          </Notice>
          {invalidDate && (
            <Input
              type="date"
              aria-label={t("chooseDate")}
              onChange={(event) => {
                if (validDay(event.target.value))
                  navigate({ date: event.target.value });
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
export function AccountWorkspace({
  organizationId,
  accountId,
  userId,
  onSelectAccount,
  suiteOverride,
  title,
  through: selectedThrough,
  from: selectedFrom,
}: {
  organizationId: string;
  accountId: string;
  userId: string;
  onSelectAccount: (accountId: string) => void;
  suiteOverride?: PulseSuite;
  title?: string;
  through?: string;
  from?: string;
}) {
  const trpc = useTRPC(),
    cache = useQueryClient(),
    t = usePulseText();
  const params = useSearchParams(),
    router = useRouter();
  const suite = suiteOverride ?? "command";
  const navigate = (values: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params.toString());
    if (values.suite) next.delete("page");
    for (const [key, value] of Object.entries(values))
      if (value) next.set(key, value);
      else next.delete(key);
    router.push(`/pulse?${next}`, { scroll: false });
  };
  const setSuite = (value: typeof suite) =>
    navigate({ suite: value, step: undefined, workflow: undefined });
  const openWorkflow = (workflow: RecoveryWorkflow) =>
    navigate({ suite: "decision", workflow, step: "diagnose" });
  const from = selectedFrom ?? dateKey(new Date(Date.now() - 7 * 86400000)),
    through = selectedThrough ?? dateKey(new Date()),
    [team, setTeam] = useState(""),
    [processId, setProcess] = useState(""),
    [processTeams, setProcessTeams] = useState<string[]>([]),
    [intel, setIntel] = useState(false),
    [tour, setTour] = useState(false);
  const input = {
    organizationId,
    accountId,
    from,
    through,
    ...(team
      ? { teamIds: [team] }
      : processTeams.length
        ? { teamIds: processTeams }
        : {}),
  };
  const query = useQuery(trpc.pulse.dashboard.queryOptions(input));
  const portfolio = useQuery({
    ...trpc.pulse.portfolio.queryOptions({ organizationId, from, through }),
    enabled: suite === "command",
  });
  const refresh = () =>
    cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  if (query.error)
    return (
      <div className="p-6">
        <Notice error>{query.error.message}</Notice>
        <Button onClick={() => query.refetch()}>{t("retry")}</Button>
      </div>
    );
  const d = query.data;
  return (
    <>
      <div className="space-y-5 p-4 lg:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-1 font-mono text-xs uppercase tracking-wider text-teal-700">
              {d ? t(d.role) : t("loading")}
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">
              {title || t(suite)}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              {t(`${suite}Desc`)}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Field label={t("from")}>
              <Input
                type="date"
                value={from}
                onChange={(e) =>
                  validDay(e.target.value) && navigate({ from: e.target.value })
                }
              />
            </Field>
            <Field label={t("through")}>
              <Input
                type="date"
                value={through}
                min={from}
                onChange={(e) =>
                  validDay(e.target.value) &&
                  navigate({ through: e.target.value })
                }
              />
            </Field>
            <Button
              onClick={() => setIntel(true)}
              className="bg-teal-700 text-white hover:bg-teal-800"
            >
              <Sparkles className="size-4" />
              {t("intelligence")}
            </Button>
            {d?.seeded && (
              <Button variant="outline" onClick={() => setTour(!tour)}>
                {t("tour")}
              </Button>
            )}
            {d && (
              <Button variant="outline" asChild>
                <a
                  href={`/api/pulse/export?${new URLSearchParams([
                    ["organizationId", organizationId],
                    ["accountId", accountId],
                    ["from", from],
                    ["through", through],
                    ...(input.teamIds || []).map((id) => ["teamIds", id]),
                  ])}`}
                >
                  {t("exportActuals")}
                </a>
              </Button>
            )}
          </div>
        </div>
        {tour && (
          <Notice>
            <p>{t("tourText")}</p>
            <Button
              variant="link"
              onClick={() =>
                setSuite(suites[(suites.indexOf(suite) + 1) % suites.length]!)
              }
            >
              {t("next")}
            </Button>
          </Notice>
        )}
        {!d ? (
          <Notice>{t("loading")}</Notice>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <Field label={t("PROCESS")}>
                <select
                  className={selectClass}
                  value={processId}
                  onChange={(e) => {
                    const value = e.target.value;
                    setProcess(value);
                    setTeam("");
                    setProcessTeams(
                      value
                        ? d.filterOptions
                            .filter((v) => v.processId === value)
                            .map((v) => v.id)
                        : [],
                    );
                  }}
                >
                  <option value="">{t("allProcesses")}</option>
                  {[
                    ...new Map(
                      d.filterOptions.map((v) => [v.processId, v.processName]),
                    ).entries(),
                  ].map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("team")}>
                <select
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  className={selectClass}
                >
                  <option value="">{t("allTeams")}</option>
                  {d.filterOptions
                    .filter((tm) => !processId || tm.processId === processId)
                    .map((tm) => (
                      <option key={tm.id} value={tm.id}>
                        {tm.name}
                      </option>
                    ))}
                </select>
              </Field>
              <span className="pb-2 text-xs text-slate-500">
                {d.timezone} · {t("actuals")}
              </span>
            </div>
            <ContextStrip d={d} />
            {suite === "command" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {(
                    ["arrivals", "completions", "backlog", "slaPct"] as const
                  ).map((k, i) => (
                    <Metric
                      key={k}
                      label={t(k)}
                      value={d.metrics[k]}
                      suffix={k === "slaPct" ? "%" : ""}
                      dark={i === 3}
                    />
                  ))}
                </div>
                <div className="grid gap-5 xl:grid-cols-5">
                  <div className="xl:col-span-3">
                    <Panel title={t("trends")}>
                      <Trend points={d.trends} />
                    </Panel>
                  </div>
                  <div className="xl:col-span-2">
                    <Panel title={t("opportunities")}>
                      <OpportunityCards d={d} onOpen={openWorkflow} />
                    </Panel>
                  </div>
                </div>
                <PortfolioMatrix
                  rows={portfolio.data || []}
                  selectedAccountId={accountId}
                  onSelect={onSelectAccount}
                />
                <TeamTable d={d} onSelect={setTeam} />
                <WorkTypes d={d} />
              </>
            )}
            {suite === "plan" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {(
                    [
                      "paidHours",
                      "unavailableHours",
                      "reworkHours",
                      "capacityHours",
                    ] as const
                  ).map((k) => (
                    <Metric key={k} label={t(k)} value={d.metrics[k]} />
                  ))}
                </div>
                <div className="grid gap-5 xl:grid-cols-2">
                  <Panel title={t("forecast")}>
                    <Table
                      headers={[t("date"), t("arrivals")]}
                      rows={d.forecast.days.map((v) => [v.date, v.units])}
                    />
                    {!d.forecast.sufficient && (
                      <Notice>{t("noEvidence")}</Notice>
                    )}
                  </Panel>
                  <Panel title={t("handover")}>
                    <ActivityForm
                      input={input}
                      d={d}
                      kind="HANDOVER"
                      onSaved={refresh}
                    />
                  </Panel>
                </div>
                <Button onClick={() => openWorkflow("SERVICE_RECOVERY")}>
                  {t("openWorkflow")}
                </Button>
                <TeamTable d={d} onSelect={setTeam} />
                <WorkTypes d={d} />
                <Activities d={d} kinds={["HANDOVER"]} />
              </>
            )}
            {suite === "perform" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {(
                    [
                      "firstPassPct",
                      "qaDefectPct",
                      "employeeCoveragePct",
                      "transactionCoveragePct",
                    ] as const
                  ).map((k) => (
                    <Metric
                      key={k}
                      label={t(k)}
                      value={d.metrics[k]}
                      suffix="%"
                    />
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Metric
                    label={t("earnedHours")}
                    value={d.metrics.earnedHours}
                  />
                  <Metric
                    label={t("productivityPct")}
                    value={d.metrics.productivityPct}
                    suffix="%"
                  />
                </div>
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
                      s.defectPct,
                    ])}
                  />
                </Panel>
                <Panel title={t("defects")}>
                  <Table
                    headers={[t("name"), t("count")]}
                    rows={d.metrics.defects.map((v) => [v.label, v.count])}
                  />
                  <p className="mt-3 text-xs text-slate-500">{`${t("audited")}: ${d.metrics.audited} · ${t("completions")}: ${d.metrics.completions}`}</p>
                </Panel>
                {d.metrics.finance && (
                  <Panel title={t("finance")}>
                    <MarginBridge finance={d.metrics.finance} />
                    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {(
                        [
                          "revenue",
                          "labor",
                          "overhead",
                          "rework",
                          "contribution",
                          "marginPct",
                        ] as const
                      ).map((k) => (
                        <Metric
                          key={k}
                          label={t(k)}
                          value={d.metrics.finance![k]}
                          suffix={k === "marginPct" ? "%" : " USD"}
                        />
                      ))}
                    </div>
                  </Panel>
                )}
                <Panel title={t("evidence")}>
                  <Table
                    headers={[t("id"), t("kind"), t("date"), t("team")]}
                    rows={d.evidence.map((r) => [
                      r.externalId,
                      t(r.kind),
                      String(r.occurredAt).slice(0, 10),
                      d.teams.find((tm) => tm.id === r.teamId)?.name,
                    ])}
                  />
                </Panel>
              </>
            )}
            {suite === "develop" && (
              <>
                <Panel title={t("skills")}>
                  <Table
                    headers={[
                      t("worker"),
                      t("team"),
                      t("requiredSkill"),
                      t("validUntil"),
                    ]}
                    rows={d.activities
                      .filter((a) => a.kind === "CERTIFICATION")
                      .map((a) => {
                        const p = a.payload as Record<string, unknown>;
                        return [
                          d.workers.find((w) => w.id === a.workerId)?.name,
                          d.teams.find((tm) => tm.id === a.teamId)?.name,
                          String(p.skill),
                          String(p.validUntil).slice(0, 10),
                        ];
                      })}
                  />
                </Panel>
                <div className="grid gap-5 lg:grid-cols-2">
                  <Panel title={t("coaching")}>
                    <ActivityForm
                      input={input}
                      d={d}
                      kind="COACHING"
                      onSaved={refresh}
                    />
                  </Panel>
                  <Panel title={t("automation")}>
                    <ActivityForm
                      input={input}
                      d={d}
                      kind="AUTOMATION"
                      onSaved={refresh}
                    />
                  </Panel>
                </div>
                <WorkTypes d={d} />
                <Activities d={d} kinds={["COACHING", "AUTOMATION"]} />
              </>
            )}
            {suite === "decision" && (
              <DecisionLab input={input} d={d} userId={userId} />
            )}
            {suite === "actions" && (
              <ActionLedger input={input} d={d} userId={userId} />
            )}
            {suite === "config" && (
              <Configuration input={input} d={d} onSaved={refresh} />
            )}
          </>
        )}
      </div>
      {intel && (
        <Intelligence
          key={JSON.stringify(input)}
          input={input}
          financial={!!d?.metrics.finance}
          onClose={() => setIntel(false)}
        />
      )}
    </>
  );
}
function TeamTable({
  d,
  onSelect,
}: {
  d: Dashboard;
  onSelect: (id: string) => void;
}) {
  const t = usePulseText();
  return (
    <Panel title={t("drilldown")}>
      <Table
        headers={[
          t("team"),
          t("arrivals"),
          t("completions"),
          t("backlog"),
          t("slaPct"),
          t("capacityHours"),
        ]}
        rows={d.teams.map((tm) => [
          <button
            key={tm.id}
            className="text-left font-semibold text-teal-700 underline"
            onClick={() => onSelect(tm.id)}
          >
            {tm.name}
          </button>,
          tm.arrivals,
          tm.completions,
          tm.backlog,
          tm.slaPct,
          tm.capacityHours,
        ])}
      />
    </Panel>
  );
}
function WorkTypes({ d }: { d: Dashboard }) {
  const t = usePulseText();
  return (
    <Panel title={t("workTypes")}>
      <Table
        headers={[
          t("name"),
          t("standardMinutes"),
          t("complexity"),
          t("slaHours"),
          t("requiredSkill"),
          t("backlog"),
          t("overdue"),
        ]}
        rows={d.workTypes.map((w) => [
          w.name,
          w.standardMinutes,
          w.complexity,
          w.slaHours,
          w.requiredSkill,
          d.metrics.queues.find((q) => q.id === w.id)?.backlog,
          d.metrics.queues.find((q) => q.id === w.id)?.overdue,
        ])}
      />
    </Panel>
  );
}
function Activities({ d, kinds }: { d: Dashboard; kinds: string[] }) {
  const t = usePulseText();
  return (
    <Panel title={t("actions")}>
      <Table
        headers={[t("kind"), t("note"), t("status"), t("date")]}
        rows={d.activities
          .filter((a) => kinds.includes(a.kind))
          .map((a) => {
            const p = a.payload as Record<string, unknown>;
            return [
              t(a.kind),
              String(p.note || ""),
              t(String(p.status)),
              String(a.occurredAt).slice(0, 10),
            ];
          })}
      />
    </Panel>
  );
}
const presetQuestions = [
  "presetSla",
  "presetQuality",
  "presetCapacity",
  "presetMargin",
] as const;
function Intelligence({
  input,
  financial,
  onClose,
}: {
  financial: boolean;
  input: {
    organizationId: string;
    accountId: string;
    from: string;
    through: string;
  };
  onClose: () => void;
}) {
  const t = usePulseText();
  const [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const ask = async (text: string) => {
    setBusy(true);
    setAnswer("");
    setError("");
    try {
      const response = await fetch("/api/pulse/intelligence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, question: text }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      const { account, metrics: m } = result.evidence;
      const percent = (value: number | null) =>
        value == null ? t("noEvidence") : `${value}%`;
      const lines = [
        result.answer || t("evidenceOnly"),
        `${account} · ${input.from} – ${input.through}`,
        `${m.evidence.calculatorVersion} · ${m.evidence.rawRecords} ${t("rawRecords")}`,
      ];
      if (m.evidence.rawRecords || m.openingBacklog || m.due || m.completions || m.arrivals) {
        lines.push(
          `${t("slaPct")} · ${percent(m.slaPct)} (${m.onTime}/${m.due})`,
          `${t("arrivals")} · ${m.arrivals}   ${t("completions")} · ${m.completions}`,
          `${t("backlog")} · ${m.openingBacklog} → ${m.backlog}`,
          `${t("qaDefectPct")} · ${percent(m.qaDefectPct)} (${m.defectItems}/${m.audited})`,
          `${t("productiveHours")} · ${m.paidHours ? Number(m.productiveHours.toFixed(2)) : t("noEvidence")}`,
        );
        if (financial && m.finance) lines.push(`${t("marginPct")} · ${percent(m.finance.marginPct)}`);
      } else lines.push(t("noEvidence"));
      setAnswer(lines.join("\n"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full gap-0 overflow-y-auto border-slate-200 bg-white text-slate-900 sm:max-w-lg">
        <SheetDescription className="sr-only">{t("question")}</SheetDescription>
        <div className="flex items-center justify-between bg-slate-950 p-5 text-white">
          <SheetTitle className="text-white">{t("intelligence")}</SheetTitle>
          <Button variant="secondary" onClick={onClose}>
            {t("close")}
          </Button>
        </div>
        <div className="space-y-2 px-5 pt-5">
          <p className="text-xs font-medium text-slate-600">
            {t("suggestedQuestions")}
          </p>
          <div className="flex flex-col gap-2">
            {presetQuestions
              .filter((key) => financial || key !== "presetMargin")
              .map((key) => (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-800 hover:border-teal-600 hover:bg-teal-50 disabled:opacity-50"
                  onClick={() => {
                    setQuestion(t(key));
                    void ask(t(key));
                  }}
                >
                  {t(key)}
                </button>
              ))}
          </div>
        </div>
        <form
          className="space-y-4 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(question);
          }}
        >
          <Field label={t("question")}>
            <textarea
              autoFocus
              className={`${selectClass} min-h-24`}
              required
              maxLength={2000}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
          </Field>
          <Button disabled={busy}>{busy ? t("loading") : t("ask")}</Button>
        </form>
        {error && <Notice error>{error}</Notice>}
        <div role="status" className="whitespace-pre-wrap px-5 pb-5 text-sm leading-7">
          {answer}
        </div>
      </SheetContent>
    </Sheet>
  );
}
