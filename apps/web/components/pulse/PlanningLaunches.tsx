"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useState } from "react";
import {
  launchCalendar,
  launchOffer,
  launchPaths,
  launchScenario,
  type LaunchPath,
  type LaunchStage,
} from "@/lib/pulse/launch-scenario";
import { planningMonday } from "@/lib/pulse/planning-dates";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import {
  Button,
  Field,
  Input,
  Metric,
  Notice,
  Panel,
  selectClass,
  Table,
} from "./ui";
import type { PlanningPageProps } from "./PlanningViews";

const staffingRoutes = ["EXISTING", "OVERTIME", "HIRE", "TRANSFER"] as const;

export default function PlanningLaunches({
  organizationId,
  accountId,
  operatingDate,
  portfolio = false,
}: PlanningPageProps) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const trpc = useTRPC(),
    client = useQueryClient();
  const scope = { organizationId, accountId };
  const query = useQuery(
    trpc.pulse.planning.launches.queryOptions({
      ...scope,
      operatingDate,
      portfolio,
    }),
  );
  const refresh = () =>
    client.invalidateQueries({ queryKey: trpc.pulse.planning.pathKey() });
  const save = useMutation(
    trpc.pulse.planning.saveLaunch.mutationOptions({ onSuccess: refresh }),
  );
  const review = useMutation(
    trpc.pulse.planning.reviewLaunch.mutationOptions({ onSuccess: refresh }),
  );
  const [recurrence, setRecurrence] = useState<"ONE_OFF" | "WEEKLY">("ONE_OFF");
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const format = (value: number | null) =>
    value === null ? t("unavailable") : number.format(value);
  if (query.isPending) return <Notice>{t("loading")}</Notice>;
  if (query.error) return <Notice error>{query.error.message}</Notice>;
  if (!query.data?.queues.length) return <Notice>{t("emptyQueues")}</Notice>;
  const { queues, rows, upcoming, role, register } = query.data;
  const scenarios = query.data.scenarios ?? [];
  return (
    <div className="space-y-5">
      {scenarios.length > 0 && (
        <LaunchWorkbench
          key={`${accountId}:${operatingDate}`}
          organizationId={organizationId}
          accountId={accountId}
          operatingDate={operatingDate}
          scenarios={scenarios}
          canDecide={role === "COO_EXECUTIVE"}
        />
      )}
      <Panel
        title={t(scenarios.length ? "launchDecisionLedger" : "launchCalendar")}
      >
        <Table
          headers={[
            t("launch"),
            t("queue"),
            t("startDate"),
            t("launchUnits"),
            t("status"),
            t("staffingRoute"),
            t("requiredHours"),
            t("plannedHours"),
            t("gapHours"),
            t("action"),
          ]}
          rows={rows.map((row) => [
            <div key={row.id} className="min-w-36">
              <strong className="text-slate-900">{row.name}</strong>
              <p className="text-slate-500">{row.reference}</p>
            </div>,
            row.queueName,
            row.startDate,
            t("launchQuantity", {
              units: format(row.units),
              cadence: t(row.recurrence),
            }),
            row.modeled
              ? t("demoLaunchStatus", { status: t(row.status) })
              : t(row.status),
            t(row.staffing),
            format(row.requiredHours),
            format(row.staffedHours),
            format(row.staffingGap),
            role === "COO_EXECUTIVE" &&
            row.status === "DRAFT" &&
            !row.modeled ? (
              <div key={row.id} className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={review.isPending}
                  onClick={() =>
                    review.mutate({
                      ...scope,
                      launchId: row.id,
                      revision: row.revision,
                      status: "APPROVED",
                    })
                  }
                >
                  {t("approveLaunch")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={review.isPending}
                  onClick={() =>
                    review.mutate({
                      ...scope,
                      launchId: row.id,
                      revision: row.revision,
                      status: "REJECTED",
                    })
                  }
                >
                  {t("reject")}
                </Button>
              </div>
            ) : (
              t("unavailable")
            ),
          ])}
        />
        {review.error && (
          <div className="mt-3">
            <Notice error>{review.error.message}</Notice>
          </div>
        )}
      </Panel>
      <Panel title={t("intakeLedger")}>
        <Table
          headers={[t("weekStart"), t("approvedIntake"), t("proposedIntake")]}
          rows={upcoming.map((row) => [
            row.week,
            format(row.approvedUnits),
            format(row.proposedUnits),
          ])}
        />
      </Panel>
      <Panel title={t(scenarios.length ? "newLaunchRecord" : "newLaunch")}>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget,
              data = new FormData(form);
            const staffing = staffingRoutes.find(
              (route) => route === data.get("staffing"),
            );
            if (!staffing) return;
            save.mutate(
              {
                ...scope,
                queueId: String(data.get("queueId")),
                reference: String(data.get("reference")),
                name: String(data.get("name")),
                startDate: String(data.get("startDate")),
                endDate: String(data.get("endDate") ?? "") || undefined,
                recurrence,
                staffing,
                staffingFte: Number(data.get("staffingFte")),
                units: Number(data.get("units")),
              },
              { onSuccess: () => form.reset() },
            );
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Field label={t("launchName")}>
              <Input name="name" maxLength={160} required />
            </Field>
            <Field label={t("sowReference")}>
              <Input name="reference" maxLength={96} required />
            </Field>
            <Field label={t("queue")}>
              <select name="queueId" className={selectClass} required>
                {queues.map((queue) => (
                  <option key={queue.id} value={queue.id}>
                    {queue.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("startDate")}>
              <Input
                name="startDate"
                type="date"
                defaultValue={operatingDate}
                required
              />
            </Field>
            <Field label={t("recurrence")}>
              <select
                className={selectClass}
                value={recurrence}
                onChange={(event) =>
                  setRecurrence(
                    event.target.value === "WEEKLY" ? "WEEKLY" : "ONE_OFF",
                  )
                }
              >
                <option value="ONE_OFF">{t("ONE_OFF")}</option>
                <option value="WEEKLY">{t("WEEKLY")}</option>
              </select>
            </Field>
            {recurrence === "WEEKLY" && (
              <Field label={t("endDate")}>
                <Input name="endDate" type="date" />
              </Field>
            )}
            <Field label={t("launchUnits")}>
              <Input
                name="units"
                type="number"
                min="1"
                max="10000000"
                required
              />
            </Field>
            <Field label={t("staffingRoute")}>
              <select name="staffing" className={selectClass} required>
                {staffingRoutes.map((route) => (
                  <option key={route} value={route}>
                    {t(route)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("staffingFte")}>
              <Input
                name="staffingFte"
                type="number"
                min="0"
                max="10000"
                step="any"
                defaultValue="0"
                required
              />
            </Field>
          </div>
          <p className="text-xs text-slate-600">{t("launchTransitionNote")}</p>
          {save.error && <Notice error>{save.error.message}</Notice>}
          {save.isSuccess && <Notice>{t("launchSaved")}</Notice>}
          <Button type="submit" disabled={save.isPending}>
            {t("saveLaunch")}
          </Button>
        </form>
      </Panel>
      <LaunchRegister register={register} />
    </div>
  );
}

type Scenario =
  inferRouterOutputs<AppRouter>["pulse"]["planning"]["launches"]["scenarios"][number];
const stages = ["signed", "pipeline"] as const;
const paths = Object.keys(launchPaths) as LaunchPath[];

function LaunchWorkbench({
  organizationId,
  accountId,
  operatingDate,
  scenarios,
  canDecide,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
  scenarios: Scenario[];
  canDecide: boolean;
}) {
  const t = useTranslations("pulsePlanning");
  const locale = useLocale();
  const trpc = useTRPC();
  const client = useQueryClient();
  const decision = useMutation(
    trpc.pulse.planning.decideDemoLaunch.mutationOptions({
      onSuccess: () =>
        client.invalidateQueries({ queryKey: trpc.pulse.planning.pathKey() }),
    }),
  );
  const calendar = launchCalendar(operatingDate);
  const [selected, setSelected] = useState(accountId);
  const [stage, setStage] = useState<LaunchStage>("signed");
  const [path, setPath] = useState<LaunchPath>();
  const [start, setStart] = useState<string>();
  const [seats, setSeats] = useState<string>();
  const [recurrence, setRecurrence] = useState<"ONE_OFF" | "WEEKLY">();
  const active =
    scenarios.find((scenario) => scenario.accountId === selected) ??
    scenarios[0]!;
  const { basis, queue, recorded } = active;
  const signed = stage === "signed" ? recorded : null;
  const selectedPath =
    path ??
    (signed?.staffing === "TRANSFER"
      ? "redeploy"
      : signed?.staffing === "EXISTING" && signed.staffingFte > 0
        ? "crossTrain"
        : "hire");
  const selectedSeats =
    seats ??
    (signed && signed.staffingFte > 0 ? String(signed.staffingFte) : undefined);
  const cadence = recurrence ?? signed?.recurrence ?? "WEEKLY";
  const offer = launchOffer(basis.book, stage);
  const startDate =
    start ??
    (stage === "signed" && recorded && calendar.includes(recorded.startDate)
      ? recorded.startDate
      : calendar[offer.earliest]!);
  const result = launchScenario(basis, operatingDate, {
    stage,
    path: selectedPath,
    start: startDate,
    seats: selectedSeats === undefined ? undefined : Number(selectedSeats),
  });
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })
    .format;
  // Prototype intakeOutlook: weekly arrivals prorated from the start weekday.
  const queueRate =
    queue.standardMinutes > 0 ? 60 / queue.standardMinutes : basis.rate / 4;
  const outlook = Array.from({ length: 4 }, (_, index) => {
    const week = calendar[index * 5]!;
    const days = calendar.slice(index * 5, index * 5 + 5);
    const units =
      cadence === "WEEKLY"
        ? Math.round(
            (offer.weeklyUnits *
              days.filter((day) => day >= startDate).length) /
              5,
          )
        : days.includes(startDate)
          ? offer.weeklyUnits
          : 0;
    return {
      week,
      units,
      weighted: Math.round((units * offer.probability) / 100),
    };
  });
  const money = new Intl.NumberFormat(locale, {
    currency: "USD",
    style: "currency",
    maximumFractionDigits: 0,
  }).format;
  const day = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  });
  const dateLabel = (value: string) =>
    day.format(new Date(`${value}T12:00:00Z`));
  const choose = (id: string, next: LaunchStage) => {
    setSelected(id);
    setStage(next);
    setStart(undefined);
    setPath(undefined);
    setSeats(undefined);
    setRecurrence(undefined);
    decision.reset();
  };
  const rows = scenarios
    .flatMap((scenario) =>
      stages.map((option) => {
        const record = launchOffer(scenario.basis.book, option);
        const chosen =
          scenario.accountId === active.accountId && stage === option;
        const candidate = chosen
          ? startDate
          : (option === "signed" && scenario.recorded?.startDate) ||
            result.week[record.earliest]!;
        const index = result.week.indexOf(candidate);
        const units =
          index < 0 ? 0 : Math.round(record.weeklyUnits * ((5 - index) / 5));
        return {
          scenario,
          option,
          record,
          candidate,
          units,
          weighted: Math.round((units * record.probability) / 100),
        };
      }),
    )
    .sort(
      (a, b) =>
        a.candidate.localeCompare(b.candidate) ||
        a.scenario.accountName.localeCompare(b.scenario.accountName),
    );
  const sum = (source: LaunchStage, key: "units" | "weighted") =>
    rows
      .filter((row) => row.option === source)
      .reduce((total, row) => total + row[key], 0);
  const submit = (status: "APPROVED" | "REJECTED") =>
    decision.mutate({
      organizationId,
      accountId: active.accountId,
      operatingDate,
      path: selectedPath,
      startDate,
      seats: result.seats,
      recurrence: cadence,
      status,
    });
  const editable = canDecide && stage === "signed" && !recorded;
  return (
    <>
      <Panel title={t("launchCalendar")}>
        <span className="text-xs text-slate-600">
          {t("periodRange", {
            from: result.week[0]!,
            through: result.week.at(-1)!,
          })}
        </span>
        <div className="my-3 grid gap-3 sm:grid-cols-3">
          <Metric label={t("signedDemand")} value={sum("signed", "units")} />
          <Metric
            label={t("pipelinePotential")}
            value={sum("pipeline", "units")}
          />
          <Metric
            label={t("weightedPipeline")}
            value={sum("pipeline", "weighted")}
          />
        </div>
        <Table
          headers={[
            t("launchCols.start"),
            t("launchCols.intake"),
            t("commitment"),
            t("launchCols.due"),
            t("launchCols.production"),
            t("launchCols.decision"),
          ]}
          rows={rows.map(({ scenario, option, record, candidate, units }) => [
            dateLabel(candidate),
            `${record.name} · ${scenario.accountName} · ${record.reference}`,
            option === "signed"
              ? t("signedOffer")
              : t("pipelineProbability", { percent: record.probability }),
            format(units),
            scenario.queue.standardMinutes > 0
              ? format((units * scenario.queue.standardMinutes) / 60)
              : t("unavailable"),
            <Button
              key={record.reference}
              size="sm"
              variant="outline"
              onClick={() => choose(scenario.accountId, option)}
            >
              {t("modelStart")}
            </Button>,
          ])}
        />
      </Panel>
      <Panel title={t("newLaunch")}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric
            label={t(stage === "signed" ? "signedDemand" : "pipelinePotential")}
            value={result.demandUnits}
          />
          <Metric label={t("netLaunchCapacity")} value={result.capacityUnits} />
          <Metric
            label={t("launchCost")}
            value={result.directCost}
            suffix=" USD"
          />
          <Metric
            label={t("launchContribution")}
            value={result.contribution}
            suffix=" USD"
            dark
          />
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">{t("commitmentWindow")}</h3>
            <Field label={t("commercialRecord")}>
              <select
                className={selectClass}
                value={stage}
                onChange={(event) =>
                  choose(
                    active.accountId,
                    event.target.value === "pipeline" ? "pipeline" : "signed",
                  )
                }
              >
                {stages.map((option) => (
                  <option key={option} value={option}>
                    {t(option === "signed" ? "signedOffer" : "pipelineOffer")}
                    {` · ${basis.book[option]}`}
                  </option>
                ))}
              </select>
            </Field>
            <p className="text-xs text-slate-600">
              {t("launchQuote", {
                account: active.accountName,
                reference: offer.reference,
                units: format(offer.weeklyUnits),
                price: money(offer.unitPrice),
                from: dateLabel(result.week[offer.earliest]!),
                through: dateLabel(result.week[offer.latest]!),
              })}
            </p>
            <Field label={t("startDate")}>
              <select
                className={selectClass}
                value={startDate}
                onChange={(event) => setStart(event.target.value)}
              >
                {calendar.map((value) => (
                  <option key={value} value={value}>
                    {dateLabel(value)}
                  </option>
                ))}
              </select>
            </Field>
            <h3 className="text-sm font-semibold">{t("staffingDecision")}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("staffingRoute")}>
                <select
                  className={selectClass}
                  value={selectedPath}
                  onChange={(event) => {
                    const next = paths.find(
                      (route) => route === event.target.value,
                    );
                    if (next) setPath(next);
                  }}
                >
                  {paths.map((route) => (
                    <option key={route} value={route}>
                      {t(route)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t("reservedSeats", { limit: result.limit })}>
                <Input
                  type="number"
                  min={1}
                  max={result.limit}
                  step={1}
                  value={selectedSeats ?? String(result.limit)}
                  onChange={(event) => setSeats(event.target.value)}
                />
              </Field>
              <Field label={t("recurrence")}>
                <select
                  className={selectClass}
                  value={cadence}
                  onChange={(event) =>
                    setRecurrence(
                      event.target.value === "ONE_OFF" ? "ONE_OFF" : "WEEKLY",
                    )
                  }
                >
                  <option value="ONE_OFF">{t("ONE_OFF")}</option>
                  <option value="WEEKLY">{t("WEEKLY")}</option>
                </select>
              </Field>
            </div>
            <Notice error={result.outcome !== "eligible"}>
              {t(result.outcome, {
                units: format(result.uncovered),
                limit: result.limit,
                weighted: format(result.weightedUnits),
              })}
            </Notice>
            {recorded && stage === "signed" && (
              <Notice>
                {t("launchAlreadyDecided", {
                  status: t(recorded.status),
                  date: recorded.startDate,
                })}
              </Notice>
            )}
            {decision.error && <Notice error>{decision.error.message}</Notice>}
            {editable && (
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={decision.isPending || result.outcome !== "eligible"}
                  onClick={() => submit("APPROVED")}
                >
                  {t("approvePropagate")}
                </Button>
                <Button
                  variant="outline"
                  disabled={
                    decision.isPending || result.outcome === "invalidSeats"
                  }
                  onClick={() => submit("REJECTED")}
                >
                  {t("reject")}
                </Button>
              </div>
            )}
            {recorded?.status === "APPROVED" && (
              <Link
                className="text-sm font-semibold text-teal-800 underline"
                href={`/pulse?${new URLSearchParams({
                  page: "forecast",
                  account: active.accountId,
                  queue: queue.id,
                  date: operatingDate,
                  forecastStart: planningMonday(recorded.startDate),
                })}`}
              >
                {t("openIntakeForecast", { queue: queue.name })}
              </Link>
            )}
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold">
              {t("launchHourBridge")}
            </h3>
            <dl className="divide-y divide-slate-100 text-sm">
              {(Object.keys(result.hours) as (keyof typeof result.hours)[]).map(
                (key) => (
                  <div className="flex justify-between gap-2 py-2" key={key}>
                    <dt className="text-slate-600">
                      {t(`launchHours.${key}`)}
                    </dt>
                    <dd className="tabular-nums">
                      {t("hoursQuantity", { value: format(result.hours[key]) })}
                    </dd>
                  </div>
                ),
              )}
            </dl>
          </div>
        </div>
      </Panel>
      <Panel title={t("compareStaffingRoutes")}>
        <Table
          headers={[
            t("launchCols.route"),
            t("seats"),
            t("launchCols.netCapacity"),
            t("launchCols.addedCost"),
            t("feasibility"),
          ]}
          rows={paths.map((route) => {
            const row = launchScenario(basis, operatingDate, {
              stage,
              path: route,
              start: startDate,
              seats:
                selectedSeats === undefined ? undefined : Number(selectedSeats),
            });
            return [
              t(route),
              row.seats,
              format(row.capacityUnits),
              money(row.directCost),
              t(row.outcome, {
                units: format(row.uncovered),
                limit: row.limit,
                weighted: format(row.weightedUnits),
              }),
            ];
          })}
        />
      </Panel>
      <Panel title={t("staggeredOnboarding")}>
        <Table
          headers={[
            t("cohort"),
            t("launchCols.seats"),
            t("ready"),
            t("trainingPerPerson"),
            t("rampEfficiency"),
            t("launchCols.netHours"),
          ]}
          rows={result.cohorts.map((cohort) => [
            t("launchCohort", {
              team: basis.book.team,
              route: t(`cohortPool.${selectedPath}`),
              wave: cohort.index === 0 ? "A" : "B",
            }),
            cohort.seats,
            dateLabel(cohort.ready),
            t("hoursQuantity", { value: format(cohort.training) }),
            t("percentage", { value: format(cohort.ramp * 100) }),
            t("hoursQuantity", { value: format(cohort.net) }),
          ])}
        />
      </Panel>
      {active.forecast && (
        <Panel
          eyebrow={t("launchImpact.eyebrow")}
          title={t("launchImpact.title")}
          description={t("launchImpact.body")}
        >
          <Table
            headers={[
              t("launchImpact.measure"),
              t("launchImpact.without"),
              t("launchImpact.with"),
            ]}
            rows={(() => {
              const base = active.forecast;
              const whole = new Intl.NumberFormat(locale, {
                maximumFractionDigits: 0,
              }).format;
              const scenarioGap = Math.max(
                0,
                base.demand +
                  result.demandUnits -
                  base.capacity -
                  result.capacityUnits,
              );
              return [
                [
                  t("launchImpact.demand"),
                  whole(base.demand),
                  whole(base.demand + result.demandUnits),
                ],
                [
                  t("launchImpact.capacity"),
                  whole(base.capacity),
                  whole(base.capacity + result.capacityUnits),
                ],
                [
                  t("launchImpact.uncovered"),
                  whole(base.gap),
                  whole(scenarioGap),
                ],
                [
                  t("launchImpact.revenue"),
                  money(base.revenue),
                  money(base.revenue + result.revenue),
                ],
                [
                  t("launchImpact.cost"),
                  money(base.cost),
                  money(base.cost + result.directCost),
                ],
                [
                  t("launchImpact.contribution"),
                  money(base.revenue - base.cost),
                  money(base.revenue - base.cost + result.contribution),
                ],
              ];
            })()}
          />
          <p className="mt-3 text-xs text-slate-500">
            {t("launchImpact.note", {
              payroll: money(result.payroll),
              rate: money(basis.unitCost),
              trainer: money(result.trainerCost),
            })}
          </p>
        </Panel>
      )}
      <Panel
        title={t("intakeOutlook")}
        description={t("launchOutlook.body", {
          offer: offer.name,
          rate: queueRate.toFixed(1),
          queue: queue.name,
        })}
      >
        <Table
          headers={[
            t("launchOutlook.week"),
            t("launchOutlook.units"),
            t(
              stage === "signed"
                ? "launchOutlook.signed"
                : "launchOutlook.weighted",
            ),
            t("launchOutlook.hours", { rate: format(queueRate) }),
            t("launchOutlook.fte"),
          ]}
          rows={outlook.map((row) => [
            row.week,
            format(row.units),
            format(row.weighted),
            t("hoursQuantity", { value: format(row.units / queueRate) }),
            (row.units / queueRate / 40).toFixed(2),
          ])}
        />
        <p className="mt-3 text-xs text-slate-500">{t("launchOutlook.note")}</p>
      </Panel>
    </>
  );
}

type Register =
  inferRouterOutputs<AppRouter>["pulse"]["planning"]["launches"]["register"];

/** Prototype "Upcoming work and launches" register (read-only). */
export function LaunchRegister({ register }: { register: Register }) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const format = (value: number | null) =>
    value === null ? t("unavailable") : number.format(value);
  return (
    <Panel
      title={t("register.title")}
      description={t("register.scope", {
        account: register.accountName,
        date: register.date,
      })}
    >
      <div className="space-y-2 text-sm">
        <details className="rounded-lg border border-slate-200 p-3">
          <summary className="cursor-pointer font-medium">
            {t("register.pursuits", { count: register.pursuits })}
          </summary>
          <p className="mt-2 text-xs text-slate-600">
            {t("register.noPursuits")}
          </p>
        </details>
        <details className="rounded-lg border border-slate-200 p-3">
          <summary className="cursor-pointer font-medium">
            {t("register.signedScope", { count: register.contracts })}
          </summary>
          <p className="mt-2 text-xs text-slate-600">
            {t("register.noSignedScope")}
          </p>
        </details>
        <details className="rounded-lg border border-slate-200 p-3">
          <summary className="cursor-pointer font-medium">
            {t("register.onboarding")}
          </summary>
          <div className="mt-2">
            {register.cohorts.length ? (
              <Table
                headers={[
                  t("register.week"),
                  t("queue"),
                  t("cohort"),
                  t("register.paid"),
                  t("register.training"),
                  t("register.supervised"),
                  t("register.qualified"),
                ]}
                rows={register.cohorts.map((row) => [
                  row.week,
                  row.queueName ?? t("unavailable"),
                  row.cohort,
                  format(row.paidHours),
                  format(row.trainingHours),
                  format(row.supervisedHours),
                  format(row.qualifiedHours),
                ])}
              />
            ) : (
              <p className="text-xs text-slate-600">
                {t("register.noStarters")}
              </p>
            )}
          </div>
        </details>
        <details className="rounded-lg border border-slate-200 p-3">
          <summary className="cursor-pointer font-medium">
            {t("register.calendar")}
          </summary>
          <p className="mt-2 text-xs text-slate-600">
            {t("register.calendarBody")}
          </p>
          <p className="mt-1 text-xs text-slate-600">{t("register.noRules")}</p>
        </details>
      </div>
    </Panel>
  );
}

/** Register for pages outside Pipeline & starts (Ops onboarding tracker). */
export function LaunchRegisterSection({
  organizationId,
  accountId,
  operatingDate,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
}) {
  const trpc = useTRPC();
  const query = useQuery(
    trpc.pulse.planning.launches.queryOptions({
      organizationId,
      accountId,
      operatingDate,
      portfolio: false,
    }),
  );
  return query.data ? <LaunchRegister register={query.data.register} /> : null;
}
