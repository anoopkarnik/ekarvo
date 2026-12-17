"use client";

import { PageLink } from "./PageLink";
import { useOperationsModel } from "./FrontlineQueues";
import {
  CapacityAddons,
  StaffingReference,
  podReferenceFor,
} from "./CapacityAddons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import type { inferRouterOutputs } from "@trpc/server";
import {
  capacityDocket,
  selectCapacityQueue,
} from "@/lib/pulse/capacity-docket";
import {
  forecastWeek,
  isPlanningDate,
  planningMonday,
  type PlanningAmounts,
} from "@/lib/pulse/planning-model";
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
import { CoverageDecision } from "./FrontlineTeam";
import type { Submission } from "./FrontlineActions";
import { RecoveryReceipts } from "./FrontlineDay";

type Capacity = inferRouterOutputs<AppRouter>["pulse"]["planning"]["capacity"];
type Plan = Capacity["plans"][number] | Capacity["fixtures"][number];
type Queue = Capacity["queues"][number];
type Setup = { organizationId: string; accountId: string; week: string };
const numericFields = [
  "arrivals",
  "openingBacklog",
  "rework",
  "unitsPerHour",
  "grossHours",
  "leaveHours",
  "supportHours",
] as const;
type PlanningValues = Record<(typeof numericFields)[number], string>;

function PlanningRecoveryReceipts({
  organizationId,
  accountId,
  operatingDate,
}: {
  organizationId: string;
  accountId: string;
  operatingDate: string;
}) {
  const trpc = useTRPC();
  const board = useQuery(
    trpc.pulse.frontline.board.queryOptions({
      organizationId,
      accountId,
      operatingDate,
      from: operatingDate,
      through: operatingDate,
      page: "whole-day-allocations",
    }),
  );
  return board.data ? (
    <RecoveryReceipts
      board={board.data}
      accountId={accountId}
      operatingDate={operatingDate}
    />
  ) : null;
}

export default function PlanningCapacity({
  organizationId,
  accountId,
  operatingDate,
  page,
}: PlanningPageProps) {
  const t = useTranslations("pulsePlanning");
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const trpc = useTRPC(),
    search = useSearchParams(),
    router = useRouter(),
    pathname = usePathname();
  const rawWeek = search.get("week") || operatingDate;
  const week = planningMonday(
    isPlanningDate(rawWeek) ? rawWeek : operatingDate,
  );
  const setup = { organizationId, accountId, week };
  const cache = useQueryClient();
  const transfer = useMutation(trpc.pulse.frontline.change.mutationOptions());
  const pendingRequest = useRef<{ fingerprint: string; id: string } | null>(
    null,
  );
  const saveTransfer = async (input: Submission) => {
    const fingerprint = JSON.stringify({
      ...input,
      organizationId,
      accountId,
      operatingDate,
    });
    if (pendingRequest.current?.fingerprint !== fingerprint)
      pendingRequest.current = { fingerprint, id: crypto.randomUUID() };
    await transfer.mutateAsync({
      ...input,
      organizationId,
      accountId,
      operatingDate,
      requestId: pendingRequest.current.id,
    });
    pendingRequest.current = null;
    await cache.invalidateQueries({ queryKey: trpc.pulse.pathKey() });
  };
  const operations = useOperationsModel(organizationId, accountId, week);
  const query = useQuery(trpc.pulse.planning.capacity.queryOptions(setup));
  const queue =
    query.data &&
    selectCapacityQueue(
      query.data.queues,
      search.get("queue"),
      query.data.preferredQueueId,
    );
  const saved =
    query.data?.plans.filter((row) => row.queueId === queue?.id) ?? [];
  const fixtures =
    query.data?.fixtures.filter((row) => row.queueId === queue?.id) ?? [];
  const latest = saved[0];
  const reference = latest ?? fixtures[0];
  const reviewPage = page === "forecast-review";
  const docket = query.data
    ? capacityDocket<Plan, Queue>(query.data.queues, [
        ...query.data.plans,
        ...query.data.fixtures,
      ])
    : [];
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(search.toString());
    next.set(key, value);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };
  return (
    <div className="space-y-5">
      <Panel title={reviewPage ? t("forecastReview") : t("weeklyCapacity")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {reviewPage ? (
            <Field label={t("forecastWeek")}>
              <select
                className={selectClass}
                value={week}
                onChange={(event) => update("week", event.target.value)}
              >
                {reviewWeeks(operatingDate, week).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field label={t("weekStart")}>
              <Input
                type="date"
                min="1970-01-05"
                step={7}
                value={week}
                onChange={(event) => update("week", event.target.value)}
              />
            </Field>
          )}
          <Field
            label={
              reviewPage
                ? t("workQueueCount", { count: query.data?.queues.length ?? 0 })
                : t("queue")
            }
          >
            <select
              className={selectClass}
              value={queue?.id ?? ""}
              onChange={(event) => update("queue", event.target.value)}
              disabled={!query.data?.queues.length}
            >
              {!queue && <option value="">{t("unavailable")}</option>}
              {fixtureOrder(query.data?.queues ?? []).map((row) => {
                const plan = query.data?.plans.find(
                  (candidate) => candidate.queueId === row.id,
                );
                return (
                  <option key={row.id} value={row.id}>
                    {reviewPage
                      ? `${row.name} [${plan ? t(plan.status) : t("baselineTag")}]`
                      : row.name}
                  </option>
                );
              })}
            </select>
          </Field>
        </div>
      </Panel>
      {query.isPending && <Notice>{t("loading")}</Notice>}
      {query.error && <Notice error>{query.error.message}</Notice>}
      {query.data && !queue && (
        <Notice error>
          {t(search.has("queue") ? "requestedQueueUnavailable" : "emptyQueues")}
        </Notice>
      )}
      {queue && query.data && (
        <>
          {!reviewPage && query.data.role === "OPS_MANAGER" && (
            <>
              <PlanningRecoveryReceipts
                organizationId={organizationId}
                accountId={accountId}
                operatingDate={operatingDate}
              />
              <CoverageDecision
                key={`${accountId}:${operatingDate}:${queue.id}`}
                organizationId={organizationId}
                accountId={accountId}
                operatingDate={operatingDate}
                recipientId={queue.id}
                save={saveTransfer}
              />
            </>
          )}
          {reviewPage ? (
            <ReviewCapacity
              key={`${week}:${latest?.id}`}
              setup={setup}
              plan={latest}
              canReview={query.data.role === "TEAM_LEAD"}
            />
          ) : (
            query.data.role !== "TEAM_LEAD" && (
              <EditCapacity
                key={`${week}:${queue.id}:${latest?.id}:${latest?.status}`}
                setup={setup}
                queue={queue}
                latest={latest}
                reference={reference}
                podReference={podReferenceFor(operations, queue.externalId)}
              />
            )
          )}
          {!reviewPage && operations && (
            <StaffingReference
              model={operations}
              queueExternalId={queue.externalId}
              week={week}
            />
          )}
          <QueueReview plan={reference} queue={queue} />
          {(reference || reviewPage) && (
            <PlanFigures plan={reference} queue={queue} />
          )}
          <Panel title={t("reviewHistory")}>
            <p className="mb-3 text-sm text-slate-600">
              {t("queuePlanCount", {
                recorded: docket.filter((row) => row.plan).length,
                total: docket.length,
                week,
              })}
            </p>
            <Table
              headers={[
                t("queue"),
                t("status"),
                t("demandUnits"),
                t("plannedHours"),
                t("gapUnits"),
                t("action"),
              ]}
              rows={docket.map(({ queue: candidate, plan }) => {
                const figures = plan
                  ? estimateInputs(plan, candidate.launchUnits)
                  : estimateReference(candidate.defaults);
                const format = (value: number | null) =>
                  value === null ? t("unavailable") : number.format(value);
                return [
                  candidate.name,
                  plan ? t(plan.status) : t("baselineUnreviewed"),
                  format(figures.demand),
                  format(figures.plannedHours),
                  format(figures.gapUnits),
                  <Button
                    key={candidate.id}
                    variant="outline"
                    size="sm"
                    onClick={() => update("queue", candidate.id)}
                  >
                    {t("openQueue")}
                  </Button>,
                ];
              })}
            />
          </Panel>
          <Panel
            title={t(reviewPage ? "submittedChallenges" : "queuePlanHistory")}
          >
            <Table
              emptyMessage={t(
                reviewPage || query.data.role === "TEAM_LEAD"
                  ? "awaitingQueuePlan"
                  : "startQueuePlan",
              )}
              headers={[t("version"), t("status"), t("source"), t("reviews")]}
              rows={[...saved, ...fixtures].map((plan) => [
                plan.modeled
                  ? t("demoVersion", { version: plan.version })
                  : plan.version,
                t(plan.status),
                plan.source,
                plan.reviews.length ? (
                  <ul key={plan.id} className="space-y-1">
                    {plan.reviews.map((row) => (
                      <li key={row.id}>
                        <strong>{t(row.status)}</strong>
                        {" · "}
                        {row.evidence}
                        {row.proposedArrivals !== null && (
                          <span>
                            {" · "}
                            {t("proposalQuantity", {
                              units: row.proposedArrivals,
                            })}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  t("unreviewed")
                ),
              ])}
            />
          </Panel>
          {!reviewPage && (
            <CapacityAddons
              organizationId={organizationId}
              accountId={accountId}
              operatingDate={operatingDate}
              model={operations}
              selectedId={queue.id}
              onSelect={(queueId) => update("queue", queueId)}
            />
          )}
        </>
      )}
    </div>
  );
}

const naturalId = (value: string) => {
  const match = /^[a-z]+(\d+)$/i.exec(value);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};
/** Queues in prototype fixture order (q1, q2, …) where external IDs allow it. */
function fixtureOrder<T extends { externalId: string; name: string }>(
  rows: T[],
) {
  return rows
    .slice()
    .sort(
      (a, b) =>
        naturalId(a.externalId) - naturalId(b.externalId) ||
        a.name.localeCompare(b.name),
    );
}
/** The operating week and the three following Mondays, keeping any chosen week. */
function reviewWeeks(operatingDate: string, selected: string) {
  const start = planningMonday(operatingDate);
  const weeks = Array.from({ length: 4 }, (_, index) => {
    const date = new Date(`${start}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index * 7);
    return date.toISOString().slice(0, 10);
  });
  return weeks.includes(selected) ? weeks : [selected, ...weeks];
}

/** Prototype queue detail: baseline inputs, plan status and FTE requirement. */
function QueueReview({ plan, queue }: { plan?: Plan; queue: Queue }) {
  const t = useTranslations("pulsePlanning");
  const locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const estimate = plan
    ? estimateInputs(plan, queue.launchUnits)
    : estimateReference(queue.defaults);
  const rate = queue.defaults.unitsPerHour;
  const fte =
    estimate.requiredHours === null ? null : estimate.requiredHours / 40;
  const format = (value: number | null) =>
    value === null ? t("unavailable") : number.format(value);
  return (
    <Panel
      title={t("queueReviewTitle", {
        queue: queue.name,
        status: plan ? t(plan.status) : t("baselineUnreviewed"),
      })}
      description={t("queueReviewBody", {
        archetype: queue.archetype ?? queue.name,
        rate: format(rate),
      })}
    >
      <dl className="mb-4 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
        {(
          [
            [
              "baselineInflow",
              t("unitsPerWeek", { units: format(queue.defaults.arrivals) }),
            ],
            [
              "baselineBacklog",
              t("unitsValue", { units: format(queue.referenceBacklog) }),
            ],
            [
              "requiredWorkload",
              t("hoursFte", {
                hours: format(estimate.requiredHours),
                fte: format(fte),
              }),
            ],
            ["planStatus", plan ? t(plan.status) : t("baselineOnly")],
          ] as const
        ).map(([key, value]) => (
          <div key={key} className="flex justify-between gap-4 px-3 py-2">
            <dt className="text-slate-600">{t(key)}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {!plan && (
        <p className="mb-3 text-xs text-slate-600">{t("noQueuePlan")}</p>
      )}
      {plan && plan.launchUnitsAtSave !== queue.launchUnits && (
        <div className="mb-3">
          <Notice>
            {t("forecastPlanningBasis")}{" "}
            {t("signedIntakeAtSave", {
              units: number.format(queue.launchUnits),
            })}
          </Notice>
        </div>
      )}
      <Table
        headers={[t("requirement"), t("quantity")]}
        rows={[
          [t("productionFte"), t("fteHours", { fte: format(fte) })],
          [
            t("plannedHours"),
            estimate.plannedHours === null
              ? t("awaitingEstimate")
              : number.format(estimate.plannedHours),
          ],
          [
            t("expectedCompletions"),
            format(
              estimate.gapUnits === null || estimate.demand === null
                ? null
                : estimate.demand - estimate.gapUnits,
            ),
          ],
        ]}
      />
      <div className="mt-3">
        <PageLink page="capacity-planning" params={{ queue: queue.id }}>
          {t("openCapacity")}
        </PageLink>
      </div>
    </Panel>
  );
}

function PlanFigures({ plan, queue }: { plan?: Plan; queue: Queue }) {
  const t = useTranslations("pulsePlanning");
  const estimate = plan
    ? estimateInputs(plan, queue.launchUnits)
    : estimateReference(queue.defaults);
  return (
    <Panel title={t("demandAgainstSupply")}>
      {!plan && (
        <p className="mb-3 text-sm text-slate-600">{t("baselineUnreviewed")}</p>
      )}
      {plan && plan.launchUnitsAtSave !== queue.launchUnits && (
        <div className="mb-3">
          <Notice>{t("forecastPlanningBasis")}</Notice>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label={t("demandUnits")} value={estimate.demand} />
        <Metric label={t("requiredHours")} value={estimate.requiredHours} />
        <Metric label={t("plannedHours")} value={estimate.plannedHours} />
        <Metric label={t("gapUnits")} value={estimate.gapUnits} dark />
      </div>
    </Panel>
  );
}

function estimateReference(defaults: Queue["defaults"]) {
  return forecastWeek({
    baselineArrivals: defaults.arrivals,
    baselineHours:
      defaults.grossHours === null
        ? null
        : defaults.grossHours - defaults.leaveHours - defaults.supportHours,
    backlog: defaults.openingBacklog,
    baselineRework: defaults.rework ?? undefined,
    unitsPerHour: defaults.unitsPerHour ?? 0,
    approvedUnits: 0,
    source: "INSUFFICIENT",
    plan: null,
  });
}

const estimateInputs = (
  amounts: PlanningAmounts & { launchUnitsAtSave?: number },
  approvedUnits = 0,
) =>
  forecastWeek({
    baselineArrivals: null,
    baselineHours: null,
    backlog: null,
    unitsPerHour: 0,
    approvedUnits,
    source: "INSUFFICIENT",
    plan: { ...amounts, launchUnitsAtSave: amounts.launchUnitsAtSave ?? 0 },
  });

function EditCapacity({
  setup,
  queue,
  latest,
  reference,
  podReference,
}: {
  setup: Setup;
  queue: Queue;
  latest?: Plan;
  reference?: Plan;
  /** Roster reference hours for the queue's pods (prototype pre-fill). */
  podReference?: { gross: number; leave: number; support: number; net: number };
}) {
  const t = useTranslations("pulsePlanning"),
    locale = useLocale();
  const trpc = useTRPC(),
    client = useQueryClient();
  const refresh = () =>
    client.invalidateQueries({ queryKey: trpc.pulse.planning.pathKey() });
  const save = useMutation(
    trpc.pulse.planning.saveCapacity.mutationOptions({ onSuccess: refresh }),
  );
  const publish = useMutation(
    trpc.pulse.planning.publishCapacity.mutationOptions({ onSuccess: refresh }),
  );
  const startingValues = () => {
    const starting = reference ?? queue.defaults;
    return Object.fromEntries(
      numericFields.map((field) => [field, String(starting[field] ?? "")]),
    ) as PlanningValues;
  };
  const [values, setValues] = useState<PlanningValues>(startingValues);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const complete = numericFields.every(
    (field) =>
      values[field].trim() !== "" && Number.isFinite(Number(values[field])),
  );
  const amounts = Object.fromEntries(
    numericFields.map((field) => [field, Number(values[field])]),
  ) as PlanningAmounts;
  const entryValid =
    complete &&
    amounts.arrivals >= queue.launchUnits &&
    amounts.unitsPerHour > 0 &&
    amounts.leaveHours + amounts.supportHours <= amounts.grossHours;
  const preview = entryValid
    ? estimateInputs(
        { ...amounts, launchUnitsAtSave: queue.launchUnits },
        queue.launchUnits,
      )
    : null;
  const intakeBelowApproved =
    complete && amounts.arrivals < queue.launchUnits;
  const intakeDrifted =
    latest !== undefined && latest.launchUnitsAtSave !== queue.launchUnits;
  const blocked = latest?.reviews.some((row) => row.status === "CHALLENGED");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!entryValid) return;
    const fields = new FormData(event.currentTarget);
    save.mutate({
      ...setup,
      ...amounts,
      queueId: queue.id,
      expectedVersion: latest?.version ?? 0,
      source: [
        String(fields.get("source")),
        String(fields.get("owner") ?? "").trim(),
      ]
        .filter(Boolean)
        .join(" · "),
    });
  };
  return (
    <Panel title={t("demandAgainstSupply")}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {numericFields.map((field) => (
            <Field key={field} label={t(field)}>
              <Input
                type="number"
                min={field === "unitsPerHour" ? "0.01" : "0"}
                step="any"
                required
                value={values[field]}
                onChange={(event) =>
                  setValues({ ...values, [field]: event.target.value })
                }
              />
            </Field>
          ))}
        </div>
        {podReference && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              setValues({
                ...values,
                grossHours: String(podReference.gross),
                leaveHours: String(podReference.leave),
                supportHours: String(podReference.support),
              })
            }
          >
            {t("prefillPod", { hours: number.format(podReference.net) })}
          </Button>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("assumptionSource")}>
            <Input
              name="source"
              maxLength={1800}
              required
              defaultValue={reference?.source ?? ""}
            />
          </Field>
          <Field label={t("assumptionOwner")}>
            <Input name="owner" maxLength={160} />
          </Field>
        </div>
        {intakeDrifted && <Notice>{t("forecastPlanningBasis")}</Notice>}
        <Notice error={intakeBelowApproved}>
          {t("signedIntakeAtSave", { units: number.format(queue.launchUnits) })}
        </Notice>
        {preview && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">
            {t("capacityPreview", {
              required: number.format(preview.requiredHours ?? 0),
              planned: number.format(preview.plannedHours ?? 0),
              gap: number.format(preview.gapUnits ?? 0),
            })}
          </div>
        )}
        {blocked && <Notice>{t("challengeBeforePublish")}</Notice>}
        {(save.error || publish.error) && (
          <Notice error>{save.error?.message ?? publish.error?.message}</Notice>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            disabled={save.isPending || publish.isPending || !entryValid}
          >
            {t(latest ? "sendRevisedPlan" : "requestSeniorReview")}
          </Button>
          {latest?.status === "DRAFT" && (
            <Button
              type="button"
              variant="outline"
              disabled={!!blocked || save.isPending || publish.isPending}
              onClick={() =>
                publish.mutate({
                  organizationId: setup.organizationId,
                  accountId: setup.accountId,
                  planId: latest.id,
                })
              }
            >
              {t("publishPlan")}
            </Button>
          )}
          <Button
            type="reset"
            variant="outline"
            onClick={() => setValues(startingValues())}
          >
            {t("discardCapacityDraft")}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function ReviewCapacity({
  setup,
  plan,
  canReview,
}: {
  setup: Setup;
  plan?: Plan;
  canReview: boolean;
}) {
  const t = useTranslations("pulsePlanning"),
    trpc = useTRPC(),
    client = useQueryClient();
  const [status, setStatus] = useState<"ENDORSED" | "CHALLENGED">("CHALLENGED");
  const review = useMutation(
    trpc.pulse.planning.reviewCapacity.mutationOptions({
      onSuccess: () =>
        client.invalidateQueries({ queryKey: trpc.pulse.planning.pathKey() }),
    }),
  );
  if (!plan || plan.status !== "DRAFT" || !canReview)
    return <Notice>{t("noDraftForReview")}</Notice>;
  return (
    <Panel title={t("reviewShiftForecast")}>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          review.mutate({
            organizationId: setup.organizationId,
            accountId: setup.accountId,
            planId: plan.id,
            status,
            proposedArrivals:
              status === "CHALLENGED"
                ? Number(fields.get("proposedArrivals"))
                : undefined,
            evidence: String(fields.get("evidence")),
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t("reviewDecision")}>
            <select
              className={selectClass}
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value === "ENDORSED" ? "ENDORSED" : "CHALLENGED",
                )
              }
            >
              <option value="CHALLENGED">{t("challenge")}</option>
              <option value="ENDORSED">{t("endorse")}</option>
            </select>
          </Field>
          {status === "CHALLENGED" && (
            <Field label={t("proposedArrivals")}>
              <Input
                name="proposedArrivals"
                type="number"
                min={0}
                step="any"
                defaultValue={plan.arrivals}
                required
              />
            </Field>
          )}
        </div>
        <Field label={t("reviewEvidence")}>
          <textarea
            name="evidence"
            className={selectClass}
            maxLength={2000}
            required
          />
        </Field>
        {review.error && <Notice error>{review.error.message}</Notice>}
        {review.isSuccess && <Notice>{t("reviewSaved")}</Notice>}
        <Button type="submit" disabled={review.isPending}>
          {t("submitReview")}
        </Button>
      </form>
    </Panel>
  );
}
