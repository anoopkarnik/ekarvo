"use client";

import {
  Fragment,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/routers/_app";
import { Button, Field, Input, Notice, Panel, Table, selectClass } from "./ui";

type OperatingModel =
  inferRouterOutputs<AppRouter>["pulse"]["operatingModel"]["read"];
type ModelInputs = inferRouterInputs<AppRouter>["pulse"]["operatingModel"];
type Policy = NonNullable<OperatingModel["policy"]> | { kind: "inherit" };
type ConfiguredPolicy = ModelInputs["savePolicy"]["policy"];
type BatchOverride = NonNullable<ModelInputs["registerBatch"]["policy"]>;
type Queue = OperatingModel["queues"][number];
type Scope = OperatingModel["configurationScopes"][number];
type Batch = OperatingModel["batches"][number];
type View = "policy" | "inflow";
type Selection = { organizationId: string; accountId: string; queueId: string };
type PolicyChange = {
  scope: Scope;
  policy: ConfiguredPolicy;
  effectiveAt?: string;
  reason: string;
};

function readInstant(form: FormData, field: string) {
  const value = String(form.get(field) ?? "");
  return value ? new Date(`${value}Z`).toISOString() : undefined;
}

function readPolicy(
  form: FormData,
): ConfiguredPolicy | BatchOverride | undefined {
  switch (form.get("commitment")) {
    case "relative": {
      const unit = form.get("unit");
      const clock = form.get("clock") === "business" ? "business" : "elapsed";
      if (unit !== "minutes" && unit !== "hours" && unit !== "days") return;
      return {
        kind: "relative",
        clock,
        amount: Number(form.get("amount")),
        unit,
      };
    }
    case "recurring": {
      const cadence = form.get("cadence") === "weekly" ? "weekly" : "daily";
      const cutoffTime = String(form.get("cutoffTime") ?? "").trim();
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(cutoffTime)) return;
      const weekday =
        cadence === "weekly" ? Number(form.get("weekday") ?? 1) : undefined;
      return {
        kind: "recurring",
        cadence,
        ...(weekday !== undefined ? { weekday } : {}),
        cutoffTime,
      };
    }
    case "inheritOverride":
      return { kind: "inherit" };
    case "none":
      return { kind: "none" };
    case "absolute": {
      const dueAt = readInstant(form, "dueAt");
      if (dueAt) return { kind: "absolute", dueAt };
      return;
    }
  }
}

function useDates(timeZone: string) {
  const locale = useLocale();
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  });
  return (instant: string) => formatter.format(new Date(instant));
}

function PolicyValue({
  policy,
  timezone,
}: {
  policy: Policy | null;
  timezone: string;
}) {
  const t = useTranslations("pulse.operatingModel");
  const date = useDates(timezone);
  if (!policy) return t("deadline.unresolved");
  switch (policy.kind) {
    case "relative":
      return `${t(`duration.${policy.unit}`, { amount: policy.amount })} · ${t(`clock.${policy.clock}`)}`;
    case "recurring":
      return t("deadline.recurring", {
        cadence: t(policy.cadence),
        cutoffTime: policy.cutoffTime,
      });
    case "inherit":
      return t("deadline.inherit");
    case "absolute":
      return date(policy.dueAt);
    case "none":
      return t("deadline.none");
  }
}

function PolicyFields({
  defaultPolicy,
  batch = false,
}: {
  defaultPolicy?: Policy | null;
  batch?: boolean;
}) {
  const t = useTranslations("pulse.operatingModel");
  const [kind, setKind] = useState(
    batch
      ? "inherit"
      : defaultPolicy?.kind === "none"
        ? "none"
        : defaultPolicy?.kind === "recurring"
          ? "recurring"
          : "relative",
  );
  const [cadence, setCadence] = useState<"daily" | "weekly">(
    defaultPolicy?.kind === "recurring" ? defaultPolicy.cadence : "daily",
  );
  return (
    <>
      <Field label={t("commitment")}>
        <select
          className={selectClass}
          name="commitment"
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        >
          {batch && <option value="inherit">{t("inherit")}</option>}
          <option value="relative">{t("relative")}</option>
          <option value="recurring">{t("recurring")}</option>
          {batch ? (
            <option value="absolute">{t("absolute")}</option>
          ) : (
            <>
              <option value="none">{t("deadline.none")}</option>
              <option value="inheritOverride">{t("inheritOverride")}</option>
            </>
          )}
        </select>
      </Field>
      {kind === "relative" && (
        <>
          <Field label={t("amount")}>
            <Input
              type="number"
              name="amount"
              min={0}
              max={10000}
              step="any"
              required
              defaultValue={
                defaultPolicy?.kind === "relative"
                  ? defaultPolicy.amount
                  : undefined
              }
            />
          </Field>
          <Field label={t("unit")}>
            <select
              className={selectClass}
              name="unit"
              defaultValue={
                defaultPolicy?.kind === "relative" ? defaultPolicy.unit : "days"
              }
            >
              <option value="minutes">{t("unitsOfTime.minutes")}</option>
              <option value="hours">{t("unitsOfTime.hours")}</option>
              <option value="days">{t("unitsOfTime.days")}</option>
            </select>
          </Field>
          <Field label={t("clockLabel")}>
            <select
              className={selectClass}
              name="clock"
              defaultValue={
                defaultPolicy?.kind === "relative"
                  ? defaultPolicy.clock
                  : "elapsed"
              }
            >
              <option value="elapsed">{t("clock.elapsed")}</option>
              <option value="business">{t("clock.business")}</option>
            </select>
          </Field>
        </>
      )}
      {kind === "recurring" && (
        <>
          <Field label={t("cadence")}>
            <select
              className={selectClass}
              name="cadence"
              value={cadence}
              onChange={(event) =>
                setCadence(event.target.value === "weekly" ? "weekly" : "daily")
              }
            >
              <option value="daily">{t("daily")}</option>
              <option value="weekly">{t("weekly")}</option>
            </select>
          </Field>
          <Field label={t("cutoffTime")}>
            <Input
              type="time"
              name="cutoffTime"
              required
              defaultValue={
                defaultPolicy?.kind === "recurring"
                  ? defaultPolicy.cutoffTime
                  : "17:00"
              }
            />
          </Field>
          {cadence === "weekly" && (
            <Field label={t("weekday")}>
              <Input
                type="number"
                name="weekday"
                min={0}
                max={6}
                step={1}
                required
                defaultValue={
                  defaultPolicy?.kind === "recurring"
                    ? (defaultPolicy.weekday ?? 1)
                    : 1
                }
              />
            </Field>
          )}
        </>
      )}
      {kind === "absolute" && (
        <Field label={t("deadlineUtc")}>
          <Input type="datetime-local" name="dueAt" required />
        </Field>
      )}
    </>
  );
}

export function OperatingModelConfiguration({
  organizationId,
  accountId,
  queueId,
  view,
  onQueueChange,
  onViewChange,
}: {
  organizationId: string;
  accountId: string;
  queueId?: string;
  view: View;
  onQueueChange: (queue: string) => void | Promise<void>;
  onViewChange: (view: View) => void;
}) {
  const t = useTranslations("pulse.operatingModel");
  const trpc = useTRPC();
  const [changingQueue, startQueueChange] = useTransition();
  const model = useQuery(
    trpc.pulse.operatingModel.read.queryOptions({
      organizationId,
      accountId,
      queueId,
    }),
  );
  if (changingQueue || model.isPending) return <Notice>{t("loading")}</Notice>;
  if (model.error) return <Notice error>{model.error.message}</Notice>;

  const data = model.data;
  const queue = data.queues.find(({ id }) => id === data.selectedQueueId);
  return (
    <div className="space-y-5 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {queue && (
          <div className="min-w-0 w-full sm:max-w-xs">
            <Field label={t("queue")}>
              <select
                className={selectClass}
                value={queue.id}
                onChange={(event) => {
                  const id = event.target.value;
                  startQueueChange(() => onQueueChange(id));
                }}
              >
                {data.queues.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        <nav aria-label={t("views")} className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={view === "policy" ? "default" : "outline"}
            aria-current={view === "policy" ? "page" : undefined}
            onClick={() => onViewChange("policy")}
          >
            {t("policyView")}
          </Button>
          <Button
            type="button"
            variant={view === "inflow" ? "default" : "outline"}
            aria-current={view === "inflow" ? "page" : undefined}
            onClick={() => onViewChange("inflow")}
          >
            {t("inflowView")}
          </Button>
        </nav>
      </div>
      {queue ? (
        <QueueConfiguration
          key={queue.id}
          data={data}
          queue={queue}
          selection={{ organizationId, accountId, queueId: queue.id }}
          view={view}
        />
      ) : (
        <Notice>{t("noQueues")}</Notice>
      )}
    </div>
  );
}

function QueueConfiguration({
  data,
  queue,
  selection,
  view,
}: {
  data: OperatingModel;
  queue: Queue;
  selection: Selection;
  view: View;
}) {
  const t = useTranslations("pulse.operatingModel");
  const date = useDates(data.timezone);
  const current = (
    <Panel title={t("currentPolicy")}>
      <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-4">
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("commitment")}
          </dt>
          <dd className="mt-1 font-semibold">
            <PolicyValue policy={data.policy} timezone={data.timezone} />
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("sourceLabel")}
          </dt>
          <dd className="mt-1">{t(`source.${data.source}`)}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("archetype")}
          </dt>
          <dd className="mt-1">{queue.archetype ?? t("missing")}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("effectiveLabel")}
          </dt>
          <dd className="mt-1">
            {data.effectiveAt ? date(data.effectiveAt) : t("missing")}
          </dd>
        </div>
      </dl>
      {data.version && (
        <p className="mt-4 break-all text-xs text-slate-600">
          {t("policyVersion", { version: data.version })}
        </p>
      )}
    </Panel>
  );
  const standards = (data.productivityStandard || data.serviceCalendar) && (
    <Panel title={t("standardsTitle")}>
      <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-5">
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("workUnitLabel")}
          </dt>
          <dd className="mt-1 font-semibold">
            {data.productivityStandard?.workUnit ?? t("missing")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("targetRateLabel")}
          </dt>
          <dd className="mt-1 font-semibold">
            {data.productivityStandard?.unitsPerHour != null
              ? t("unitsPerHourValue", {
                  rate: Number(
                    data.productivityStandard.unitsPerHour.toFixed(2),
                  ),
                })
              : t("missing")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("protectedQaLabel")}
          </dt>
          <dd className="mt-1">
            {data.productivityStandard?.protectedQaMinutesPerShift != null
              ? t("minutesValue", {
                  minutes: data.productivityStandard.protectedQaMinutesPerShift,
                })
              : t("missing")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("protectedTrainingLabel")}
          </dt>
          <dd className="mt-1">
            {data.productivityStandard?.protectedTrainingMinutesPerShift != null
              ? t("minutesValue", {
                  minutes: data.productivityStandard.protectedTrainingMinutesPerShift,
                })
              : t("missing")}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-600">
            {t("serviceCalendarLabel")}
          </dt>
          <dd className="mt-1">
            {data.serviceCalendar?.calendar
              ? t("calendarConfigured", {
                  windows: data.serviceCalendar.calendar.weeklyWindows.length,
                  minutes: data.serviceCalendar.calendar.businessDayMinutes ?? t("missing"),
                  timezone: data.serviceCalendar.calendar.timezone,
                })
              : t("calendarDefault", { timezone: data.timezone })}
          </dd>
        </div>
      </dl>
    </Panel>
  );
  if (view === "inflow") {
    return (
      <>
        {data.canRegister && (
          <RegisterBatch data={data} queue={queue} selection={selection} />
        )}
        {current}
        {standards}
        <BatchDemand batches={data.batches} timezone={data.timezone} />
        <CapacityPreview selection={selection} timezone={data.timezone} />
      </>
    );
  }
  return (
    <>
      {current}
      {standards}
      {data.canConfigure && data.configurationScopes.length > 0 && (
        <EditPolicy data={data} selection={selection} />
      )}
      <Panel
        title={t("history")}
        description={t("displayTimezone", { timezone: data.timezone })}
      >
        <Table
          headers={[
            t("scope"),
            t("commitment"),
            t("effectiveLabel"),
            t("actor"),
            t("recordedAt"),
            t("changeReason"),
          ]}
          rows={data.history.map((entry) => [
            t(`scopeName.${entry.scope}`),
            <PolicyValue
              key="commitment"
              policy={entry.policy}
              timezone={data.timezone}
            />,
            <Fragment key="effective">
              {date(entry.effectiveAt)}
              {Date.parse(entry.effectiveAt) > Date.now() && (
                <span className="ml-2 rounded bg-amber-50 px-2 py-1 text-amber-900">
                  {t("scheduled")}
                </span>
              )}
            </Fragment>,
            entry.actorId,
            date(entry.createdAt),
            entry.reason,
          ])}
          emptyMessage={t("noHistory")}
        />
      </Panel>
    </>
  );
}

function EditPolicy({
  data,
  selection,
}: {
  data: OperatingModel;
  selection: Selection;
}) {
  const t = useTranslations("pulse.operatingModel");
  const trpc = useTRPC();
  const cache = useQueryClient();
  const date = useDates(data.timezone);
  const [change, setChange] = useState<PolicyChange>();
  const save = useMutation(
    trpc.pulse.operatingModel.savePolicy.mutationOptions({
      onSuccess: async () => {
        setChange(undefined);
        await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
      },
    }),
  );
  const review = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const scope = data.configurationScopes.find(
      (value) => value === form.get("scope"),
    );
    const policy = readPolicy(form);
    if (!scope || !policy || policy.kind === "absolute") return;
    const reason = String(form.get("reason")).trim();
    if (!reason) return;
    setChange({
      scope,
      policy,
      effectiveAt: readInstant(form, "effectiveAt"),
      reason,
    });
  };
  return (
    <Panel title={t("changePolicy")} description={t("prospectiveOnly")}>
      <form
        className="space-y-4"
        onSubmit={review}
        onChange={() => setChange(undefined)}
      >
        <fieldset
          disabled={save.isPending}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Field label={t("scope")}>
            <select
              name="scope"
              className={selectClass}
              defaultValue={
                data.configurationScopes.includes("queue")
                  ? "queue"
                  : data.configurationScopes[0]
              }
            >
              {data.configurationScopes.map((scope) => (
                <option key={scope} value={scope}>
                  {t(`scopeName.${scope}`)}
                </option>
              ))}
            </select>
          </Field>
          <PolicyFields defaultPolicy={data.policy} />
          <Field label={t("effectiveUtc")}>
            <Input type="datetime-local" name="effectiveAt" />
          </Field>
          <Field label={t("changeReason")}>
            <Input name="reason" maxLength={1000} pattern=".*\S.*" required />
          </Field>
        </fieldset>
        <Button type="submit" variant="outline" disabled={save.isPending}>
          {t("reviewPolicy")}
        </Button>
        {change && (
          <section
            aria-label={t("reviewPolicy")}
            className="space-y-3 rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950"
          >
            <p className="font-semibold">
              {t(`scopeName.${change.scope}`)} ·{" "}
              <PolicyValue policy={change.policy} timezone={data.timezone} />
            </p>
            <p>
              {change.effectiveAt
                ? date(change.effectiveAt)
                : t("effectiveNow")}
            </p>
            <p>{change.reason}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate({ ...selection, ...change })}
              >
                {t(save.isPending ? "saving" : "savePolicy")}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => setChange(undefined)}
              >
                {t("edit")}
              </Button>
            </div>
          </section>
        )}
        {save.error && <Notice error>{save.error.message}</Notice>}
        {save.isSuccess && !change && <Notice>{t("policySaved")}</Notice>}
      </form>
    </Panel>
  );
}

function RegisterBatch({
  data,
  queue,
  selection,
}: {
  data: OperatingModel;
  queue: Queue;
  selection: Selection;
}) {
  const t = useTranslations("pulse.operatingModel");
  const trpc = useTRPC();
  const cache = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const request = useRef<{ payload: string; id: string }>(undefined);
  const [registration, setRegistration] = useState(0);
  const register = useMutation(
    trpc.pulse.operatingModel.registerBatch.mutationOptions({
      onSuccess: async () => {
        formRef.current?.reset();
        request.current = undefined;
        setRegistration((number) => number + 1);
        await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
      },
    }),
  );
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (register.isPending) return;
    const form = new FormData(event.currentTarget);
    const policy = readPolicy(form);
    if (policy?.kind === "none" || policy?.kind === "inherit") return;
    const inputs = {
      ...selection,
      teamId: String(form.get("teamId") ?? "") || queue.teams[0]?.id,
      subject: String(form.get("subject")).trim(),
      arrivedAt: readInstant(form, "arrivedAt"),
      units: Number(form.get("units")),
      priority: Number(form.get("priority")),
      policy,
      reason: String(form.get("reason")).trim(),
    };
    if (!inputs.subject || !inputs.reason) return;
    const payload = JSON.stringify(inputs);
    if (request.current?.payload !== payload)
      request.current = { payload, id: crypto.randomUUID() };
    register.mutate({ ...inputs, requestId: request.current.id });
  };
  return (
    <Panel title={t("registerBatch")} description={t("batchScope")}>
      {queue.teams.length === 0 ? (
        <Notice>{t("noTeams")}</Notice>
      ) : (
        <form ref={formRef} className="space-y-4" onSubmit={submit}>
          <fieldset
            disabled={register.isPending}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            <Field label={t("subject")}>
              <Input name="subject" maxLength={160} pattern=".*\S.*" required />
            </Field>
            <Field label={t("units")}>
              <Input
                type="number"
                name="units"
                min={1}
                max={100000}
                step={1}
                required
              />
            </Field>
            <Field label={t("priority")}>
              <Input
                type="number"
                name="priority"
                min={0}
                max={100}
                step={1}
                defaultValue={50}
                required
              />
            </Field>
            <Field label={t("team")}>
              <select
                className={selectClass}
                name="teamId"
                defaultValue={
                  queue.teams.length === 1 ? queue.teams[0]?.id : ""
                }
                required
              >
                {queue.teams.length > 1 && (
                  <option disabled value="">
                    {t("chooseTeam")}
                  </option>
                )}
                {queue.teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("arrivedAtUtc")}>
              <Input name="arrivedAt" type="datetime-local" />
            </Field>
            <PolicyFields key={registration} batch />
            <Field label={t("intakeReason")}>
              <Input name="reason" maxLength={1000} pattern=".*\S.*" required />
            </Field>
          </fieldset>
          <Button type="submit" disabled={register.isPending}>
            {t(register.isPending ? "registering" : "registerBatch")}
          </Button>
          {register.error && <Notice error>{register.error.message}</Notice>}
          {register.isSuccess && <Notice>{t("batchRegistered")}</Notice>}
        </form>
      )}
    </Panel>
  );
}

function BatchDemand({
  batches,
  timezone,
}: {
  batches: Batch[];
  timezone: string;
}) {
  const t = useTranslations("pulse.operatingModel");
  const locale = useLocale();
  const date = useDates(timezone);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const groups = new Map<
    string,
    { deadline: Batch["deadline"]; remaining: number; count: number }
  >();
  for (const batch of batches) {
    if (batch.remainingUnits <= 0) continue;
    const key =
      batch.deadline.kind === "known"
        ? batch.deadline.dueAt
        : batch.deadline.kind;
    const group = groups.get(key);
    if (group) {
      group.remaining += batch.remainingUnits;
      group.count++;
    } else {
      groups.set(key, {
        deadline: batch.deadline,
        remaining: batch.remainingUnits,
        count: 1,
      });
    }
  }
  const label = (deadline: Batch["deadline"]) =>
    deadline.kind === "known"
      ? date(deadline.dueAt)
      : t(`deadline.${deadline.kind}`);
  return (
    <>
      <Panel
        title={t("demandByDeadline")}
        description={t("displayTimezone", { timezone })}
      >
        <Table
          headers={[t("deadlineLabel"), t("remaining"), t("batchesLabel")]}
          rows={[...groups.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([, bucket]) => [
              label(bucket.deadline),
              number.format(bucket.remaining),
              number.format(bucket.count),
            ])}
          emptyMessage={t("noDemand")}
        />
      </Panel>
      <Panel title={t("registeredBatches")}>
        <Table
          headers={[
            t("subject"),
            t("arrivedAt"),
            t("deadlineLabel"),
            t("priority"),
            t("units"),
            t("remaining"),
            t("sourceLabel"),
            t("versionLabel"),
          ]}
          rows={batches.map((batch) => [
            batch.subject,
            <time key="arrival" dateTime={batch.arrivedAt}>
              {date(batch.arrivedAt)}
            </time>,
            <Fragment key="deadline">
              {batch.deadline.kind === "known" ? (
                <time dateTime={batch.deadline.dueAt}>
                  {label(batch.deadline)}
                </time>
              ) : (
                label(batch.deadline)
              )}
              {batch.deadline.kind === "unresolved" && (
                <span className="mt-1 block text-amber-900">
                  {batch.deadline.reason}
                </span>
              )}
            </Fragment>,
            number.format(batch.priority),
            number.format(batch.units),
            number.format(batch.remainingUnits),
            batch.commitmentSource && t(`source.${batch.commitmentSource}`),
            batch.policyVersion,
          ])}
          emptyMessage={t("noBatches")}
        />
      </Panel>
    </>
  );
}

function CapacityPreview({
  selection,
  timezone,
}: {
  selection: Selection;
  timezone: string;
}) {
  const t = useTranslations("pulse.operatingModel");
  const trpc = useTRPC();
  const cache = useQueryClient();
  const date = useDates(timezone);
  const [windowError, setWindowError] = useState(false);
  const preview = useMutation({
    mutationFn: (window: { from: string; through: string }) =>
      cache.fetchQuery({
        ...trpc.pulse.operatingModel.previewCapacity.queryOptions({
          ...selection,
          ...window,
        }),
        staleTime: 0,
      }),
  });
  const validation = useMutation({
    mutationFn: (input: { from: string; through: string; token: string }) =>
      cache.fetchQuery({
        ...trpc.pulse.operatingModel.validateCapacity.queryOptions({
          ...selection,
          ...input,
        }),
        staleTime: 0,
      }),
  });
  const result = preview.data;
  const submitted = preview.variables;
  const pending = preview.isPending || validation.isPending;
  const calculate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const from = readInstant(form, "from");
    const through = readInstant(form, "through");
    const duration =
      from && through ? Date.parse(through) - Date.parse(from) : 0;
    if (!from || !through || duration <= 0 || duration > 14 * 86_400_000) {
      setWindowError(true);
      return;
    }
    setWindowError(false);
    validation.reset();
    preview.mutate({ from, through });
  };

  return (
    <Panel title={t("capacity.title")} description={t("capacity.scope")}>
      <div className="space-y-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={calculate}
          onChange={() => {
            preview.reset();
            validation.reset();
            setWindowError(false);
          }}
        >
          <Field label={t("capacity.from")}>
            <Input
              name="from"
              type="datetime-local"
              disabled={pending}
              required
            />
          </Field>
          <Field label={t("capacity.through")}>
            <Input
              name="through"
              type="datetime-local"
              disabled={pending}
              required
            />
          </Field>
          <Button type="submit" disabled={pending}>
            {t(
              preview.isPending ? "capacity.calculating" : "capacity.calculate",
            )}
          </Button>
        </form>
        {windowError && <Notice error>{t("capacity.invalidWindow")}</Notice>}
        {preview.error && <Notice error>{preview.error.message}</Notice>}
        {result && submitted && (
          <>
            <p className="text-sm text-slate-600">
              {t("capacity.coverage", result.coverage)}
            </p>
            {result.result.issues.length > 0 && (
              <Notice>
                {t("capacity.issues", { count: result.result.issues.length })}
              </Notice>
            )}
            <Table
              headers={[
                t("deadlineLabel"),
                t("workUnitLabel"),
                t("capacity.due"),
                t("capacity.onTime"),
                t("capacity.atRisk"),
              ]}
              rows={result.result.deadlineBuckets.map((bucket) => [
                date(bucket.dueAt),
                bucket.workUnit,
                bucket.dueUnits,
                bucket.projectedOnTimeUnits,
                bucket.unitsAtRisk ?? t("missing"),
              ])}
              emptyMessage={t("capacity.noDemand")}
            />
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() =>
                validation.mutate({ ...submitted, token: result.token })
              }
            >
              {t(validation.isPending ? "capacity.checking" : "capacity.check")}
            </Button>
            {validation.error && (
              <Notice error>{validation.error.message}</Notice>
            )}
            {validation.data && (
              <Notice error={!validation.data.fresh}>
                {t(validation.data.fresh ? "capacity.fresh" : "capacity.stale")}
              </Notice>
            )}
          </>
        )}
      </div>
    </Panel>
  );
}
