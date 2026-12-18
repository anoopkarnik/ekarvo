"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { previewCoverage } from "@/lib/pulse/recovery-preview";
import { useTRPC } from "@/trpc/client";
import { PageLink } from "./PageLink";
import {
  Field,
  Input,
  Notice,
  Panel,
  Stat,
  StatGrid,
  Table,
  selectClass,
} from "./ui";
import {
  FrontlineForm,
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { orderedQueues as orderedQueuesFor } from "./FrontlineQa";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

const clock = (minute: number, anchorStart?: string, timezone?: string) => {
  if (anchorStart && timezone) {
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: timezone,
    }).format(new Date(Date.parse(anchorStart) + minute * 60_000));
  }
  const total = (((540 + minute) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

/** Production minutes on published shifts after approved leave on the day. */
export function staffedMinutes(board: FrontlineBoard, operatingDate: string) {
  const day = board.entries.filter(
    (entry) => entry.operatingDate === operatingDate,
  );
  const leave = day.filter(
    (entry) => entry.kind === "LEAVE" && entry.status === "APPROVED",
  );
  return day
    .filter((entry) => entry.kind === "SHIFT" && entry.status === "PUBLISHED")
    .reduce((sum, shift) => {
      if (!shift.startsAt || !shift.endsAt) return sum;
      const start = +new Date(shift.startsAt),
        end = +new Date(shift.endsAt);
      const blocked = leave
        .filter(
          (row) =>
            row.workerId === shift.workerId && row.startsAt && row.endsAt,
        )
        .reduce((total, row) => {
          const from = Math.max(start, +new Date(row.startsAt!));
          const to = Math.min(end, +new Date(row.endsAt!));
          return total + Math.max(0, to - from);
        }, 0);
      return sum + Math.max(0, end - start - blocked) / 60000;
    }, 0);
}

export function engagementGap(board: FrontlineBoard, operatingDate: string) {
  const plan = board.plan;
  if (!plan) return null;
  const supplyHours = staffedMinutes(board, operatingDate) / 60;
  const requiredHours = plan.volume / plan.rate;
  const gapHours = Math.max(0, requiredHours - supplyHours);
  return {
    plan,
    requiredHours,
    supplyHours,
    gapHours,
    gapUnits: Math.round(gapHours * plan.rate),
  };
}

export function TeamDayActions({ board }: Props) {
  const t = useFrontlineText();
  const pending = board.entries.filter(
    (entry) => entry.kind === "LEAVE" && entry.status === "PENDING",
  ).length;
  const work = board.entries.filter((entry) => entry.kind === "WORK");
  const tracked = work.filter((entry) =>
    ["QUEUED", "ASSIGNED", "IN_PROGRESS", "REWORK"].includes(entry.status),
  ).length;
  const rework = work.filter((entry) => entry.status === "REWORK").length;
  const awaiting = work.filter(
    (entry) => entry.status === "AWAITING_QA",
  ).length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <span>
        {t("teamDay.actionsSummary", { pending, tracked, rework, awaiting })}
      </span>
      <div className="flex flex-wrap gap-2">
        <PageLink page="work-coaching" primary>
          {t("teamDay.workCoaching")}
        </PageLink>
        <PageLink page="qa-desk">{t("teamDay.openQa")}</PageLink>
        <PageLink page="team-requests">{t("teamDay.reviewRequests")}</PageLink>
        <PageLink page="forecast-review">{t("teamDay.challenge")}</PageLink>
      </div>
    </div>
  );
}

export function TeamDayMetrics({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const gap = engagementGap(board, operatingDate);
  const work = board.entries.filter((entry) => entry.kind === "WORK");
  const reviewMinutes = board.entries
    .filter(
      (entry) =>
        (entry.kind === "AUDIT" || entry.kind === "QA") &&
        entry.operatingDate === operatingDate &&
        entry.startsAt &&
        entry.endsAt,
    )
    .reduce(
      (sum, entry) =>
        sum + (+new Date(entry.endsAt!) - +new Date(entry.startsAt!)) / 60000,
      0,
    );
  return (
    <StatGrid>
      <Stat
        label={t("teamDay.demand")}
        value={gap ? number.format(gap.plan.volume) : "—"}
        note={t("teamDay.demandNote")}
      />
      <Stat
        label={t("teamDay.uncovered")}
        value={gap ? number.format(gap.gapUnits) : "—"}
        note={t("teamDay.uncoveredNote")}
      />
      <Stat
        label={t("teamDay.active")}
        value={`${work.filter((entry) => entry.status !== "CLOSED").length} / ${
          work.filter((entry) => entry.status === "ASSIGNED" && !entry.sourceId)
            .length
        }`}
        note={t("teamDay.activeNote")}
      />
      <Stat
        label={t("teamDay.qaEffort")}
        value={t("qa.minutes", { minutes: Math.round(reviewMinutes) })}
        note={t("teamDay.qaEffortNote")}
      />
    </StatGrid>
  );
}

export function CoverageDecision({
  organizationId,
  accountId,
  operatingDate,
  save,
  recipientId,
}: {
  operatingDate: string;
  save: SaveFrontline;
  organizationId: string;
  accountId: string;
  recipientId?: string;
}) {
  const t = useFrontlineText(),
    recovery = useTranslations("pulse.recovery"),
    locale = useLocale(),
    trpc = useTRPC();
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("11:00");
  const [minimum, setMinimum] = useState("1");
  const [donorId, setDonorId] = useState<string | undefined>();
  const query = useQuery(
    trpc.pulse.workspace.recovery.queryOptions({
      organizationId,
      accountId,
      operatingDate,
      recipientId,
      donorId,
    }),
  );
  const data = query.data;
  const minute = (value: string) => {
    const [hours = 0, minutes = 0] = value.split(":").map(Number);
    const wallMinutes = hours * 60 + minutes;
    if (data?.anchorStart && data.timezone) {
      const parts = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: data.timezone,
      }).formatToParts(new Date(data.anchorStart));
      const ah = Number(parts.find((p) => p.type === "hour")?.value ?? 9);
      const am = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
      const anchorMinutes = ah * 60 + am;
      let diff = wallMinutes - anchorMinutes;
      if (diff < 0 && (data.windowMinutes ?? 480) > 480) diff += 1440;
      return diff;
    }
    return wallMinutes - 540;
  };
  const fromMin = minute(from);
  let toMin = minute(to);
  if (toMin <= fromMin && (data?.windowMinutes ?? 480) > 480) toMin += 1440;
  const result =
    data && from && to && minimum !== ""
      ? previewCoverage(data, {
          from: fromMin,
          to: toMin,
          minimumCoverage: Number(minimum),
        })
      : null;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const names = new Map(data?.people.map((person) => [person.id, person.name]));
  return (
    <Panel
      eyebrow={t("teamDay.reallocation")}
      title={t("teamDay.coverageTitle")}
      description={
        data
          ? t("teamDay.coverageBody", {
              donor: data.donor.name,
              recipient: data.recipient.name,
            })
          : undefined
      }
    >
      <FrontlineForm
        action="approveTransfer"
        label={t("teamDay.approve")}
        disabled={!result?.selected}
        save={async (input) => {
          try {
            await save(input);
          } catch (error) {
            await query.refetch();
            throw error;
          }
        }}
      >
        {data && (
          <Field label={t("teamDay.donorQueue")}>
            <select
              className={selectClass}
              value={data.donor.id}
              onChange={(event) => setDonorId(event.target.value)}
            >
              {data.donorOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {data && result?.selected && (
          <input
            type="hidden"
            name="payload"
            value={JSON.stringify({
              snapshot: data.snapshot,
              workerId: result.selected,
              donorId: data.donor.id,
              recipientId: data.recipient.id,
              from,
              through: to,
              minimumCoverage: Number(minimum),
            })}
          />
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={t("teamDay.moveStart")}>
            <Input
              type="time"
              name="from"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              required
            />
          </Field>
          <Field label={t("teamDay.moveEnd")}>
            <Input
              type="time"
              name="through"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              required
            />
          </Field>
          <Field label={t("teamDay.minimumCoverage")}>
            <Input
              type="number"
              name="minimumCoverage"
              min={0}
              max={10}
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
              required
            />
          </Field>
        </div>
        {query.isPending && <Notice>{t("loading")}</Notice>}
        {query.isError && <Notice error>{query.error.message}</Notice>}
        {data === null && <Notice>{recovery("unavailable")}</Notice>}
        {data?.synthetic && <Notice>{recovery("synthetic")}</Notice>}
        {data && !result && (
          <Notice error>{recovery("invalidInterval")}</Notice>
        )}
        {data && result && (
          <div className="space-y-3">
            <Table
              headers={[t("teamDay.candidate"), recovery("eligibility")]}
              rows={result.candidates.map(({ workerId, eligibility }) => [
                names.get(workerId),
                recovery(eligibility),
              ])}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              {(["donor", "recipient"] as const).map((side) => (
                <div
                  key={side}
                  className="rounded-lg bg-slate-100 p-4 text-slate-900"
                >
                  <p className="text-xs font-semibold uppercase text-slate-600">
                    {t("teamDay.uncoveredQueue", { queue: data[side].name })}
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {result.uncovered[side].before === null
                      ? recovery("insufficient")
                      : t("teamDay.units", {
                          before:
                            result.uncovered[side].before === null
                              ? recovery("insufficient")
                              : number.format(result.uncovered[side].before),
                          after:
                            result.uncovered[side].after === null
                              ? recovery("insufficient")
                              : number.format(result.uncovered[side].after),
                        })}
                  </p>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <p>
                {t("teamDay.impactBreakdown", {
                  before:
                    result.impact.recipientRiskBefore === null
                      ? recovery("insufficient")
                      : number.format(result.impact.recipientRiskBefore),
                  recovered: result.impact.recipientRecoveredUnitsKnown
                    ? number.format(result.impact.recipientRecoveredUnits)
                    : recovery("insufficient"),
                  residual:
                    result.impact.residualRecipientQueueRisk === null
                      ? recovery("insufficient")
                      : number.format(result.impact.residualRecipientQueueRisk),
                  consumed: number.format(result.impact.donorConsumedUnits),
                  headroom:
                    result.impact.donorHeadroomAfter === null
                      ? recovery("insufficient")
                      : number.format(result.impact.donorHeadroomAfter),
                  donorExposure:
                    result.impact.donorNewSlaExposure === null
                      ? recovery("insufficient")
                      : number.format(result.impact.donorNewSlaExposure),
                })}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {t("teamDay.projectedOnlyNote")}
              </p>
            </div>
            {(result.uncovered.recipient.before ?? 0) > 0 &&
              result.uncovered.recipient.after === 0 &&
              result.impact.laterCohortShortfall > 0 && (
                <Notice error>
                  {t("teamDay.residualCohortWarning", {
                    units: number.format(result.impact.laterCohortShortfall),
                  })}
                </Notice>
              )}
            {result.selected && (
              <Notice
                error={
                  result.uncovered.donor.before === null ||
                  (result.uncovered.donor.after ?? 0) >
                    (result.uncovered.donor.before ?? 0)
                }
              >
                {result.uncovered.donor.before === null
                  ? t("teamDay.impactUnknown")
                  : (result.uncovered.donor.after ?? 0) >
                      result.uncovered.donor.before
                    ? t("teamDay.donorRisk")
                    : t("teamDay.donorNoIncrease")}
              </Notice>
            )}
            <Notice error={!result.selected}>
              {result.selected
                ? t("teamDay.recommended", {
                    person: names.get(result.selected) ?? "",
                    from: clock(fromMin, data?.anchorStart, data?.timezone),
                    to: clock(toMin, data?.anchorStart, data?.timezone),
                  })
                : t("teamDay.noMove")}
            </Notice>
          </div>
        )}
      </FrontlineForm>
      <p className="mt-3 text-xs text-slate-500">{t("teamDay.coverageNote")}</p>
    </Panel>
  );
}

/** Per-queue lifecycle summary for the senior operator's queues. */
export function QueueAssignments({ board }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const work = board.entries.filter((entry) => entry.kind === "WORK");
  const units = (entry: (typeof work)[number], key: string) =>
    Number(entry.details[key]) || 0;
  const counts = {
    active: work.filter((entry) =>
      ["QUEUED", "ASSIGNED", "IN_PROGRESS"].includes(entry.status),
    ).length,
    awaiting: work.filter((entry) => entry.status === "AWAITING_QA").length,
    rework: work.filter((entry) => entry.status === "REWORK").length,
    closed: work.filter((entry) => entry.status === "CLOSED").length,
  };
  return (
    <>
      <p className="text-sm text-slate-600">
        {t("teamDay.queuesSummary", counts)}
      </p>
      <Table
        headers={[
          t("queue"),
          t("teamDay.activeBatches"),
          t("teamDay.assignedBlocks"),
          t("teamDay.netAccepted"),
          t("teamDay.awaitingRework"),
        ]}
        rows={orderedQueuesFor(board).map((queue) => {
          const items = work.filter((entry) => entry.workTypeId === queue.id);
          const attempted = items
            .filter((entry) =>
              ["AWAITING_QA", "CLOSED", "REWORK"].includes(entry.status),
            )
            .reduce((sum, entry) => sum + units(entry, "units"), 0);
          const accepted = items.reduce(
            (sum, entry) => sum + units(entry, "acceptedUnits"),
            0,
          );
          return [
            queue.name,
            t("teamDay.activeOf", {
              active: items.filter((entry) =>
                ["QUEUED", "ASSIGNED", "IN_PROGRESS"].includes(entry.status),
              ).length,
              total: items.length,
            }),
            items.filter((entry) => entry.startsAt && entry.endsAt).length,
            t("teamDay.acceptedOf", {
              accepted: number.format(accepted),
              attempted: number.format(attempted),
            }),
            t("teamDay.qaRework", {
              qa: items.filter((entry) => entry.status === "AWAITING_QA")
                .length,
              rework: items.filter((entry) => entry.status === "REWORK").length,
            }),
          ];
        })}
      />
      <Panel
        title={t("teamDay.allocateTitle")}
        description={t("teamDay.allocateBody")}
      >
        <div className="flex flex-wrap gap-2">
          <PageLink page="work-coaching" primary>
            {t("teamDay.openWork")}
          </PageLink>
          <PageLink page="team-day-board">{t("teamDay.openBoard")}</PageLink>
          <PageLink page="qa-desk">{t("teamDay.openQa")}</PageLink>
        </div>
      </Panel>
    </>
  );
}

/** Team execution summary shown above the work docket. */
export function WorkSummary({ board }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const work = board.entries.filter((entry) => entry.kind === "WORK");
  const by = (...statuses: string[]) =>
    work.filter((entry) => statuses.includes(entry.status));
  const remaining = by(
    "QUEUED",
    "ASSIGNED",
    "IN_PROGRESS",
    "REWORK",
    "ESCALATED",
  ).reduce(
    (sum, entry) =>
      sum +
      (Number(entry.details.remaining) || Number(entry.details.units) || 0),
    0,
  );
  const coaching = board.entries.filter(
    (entry) => entry.kind === "COACHING" && entry.status !== "COMPLETED",
  ).length;
  const accepted = work.reduce(
    (sum, entry) => sum + (Number(entry.details.acceptedUnits) || 0),
    0,
  );
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Stat
        label={t("personal.remaining")}
        value={number.format(remaining)}
        note={t("personal.remainingNote", {
          active: by("QUEUED", "ASSIGNED", "IN_PROGRESS").length,
          rework: by("REWORK").length,
          blocked: by("ESCALATED").length,
        })}
      />
      <Stat
        label={t("personal.openCoaching")}
        value={coaching}
        note={t("personal.openCoachingNote")}
      />
      <Stat
        label={t("personal.acceptedOutput")}
        value={`${number.format(accepted)} u`}
        note={t("personal.acceptedNote", {
          awaiting: by("AWAITING_QA").length,
          closed: by("CLOSED").length,
        })}
      />
    </div>
  );
}

/** Source-linked intake: batch the day's opening demand per queue. */
export function TrackedIntake({ board, operatingDate, save }: Props) {
  const t = useFrontlineText();
  const tracked = (queueId: string) =>
    board.entries
      .filter(
        (entry) =>
          entry.kind === "WORK" &&
          entry.workTypeId === queueId &&
          entry.operatingDate === operatingDate,
      )
      .reduce((sum, entry) => sum + (Number(entry.details.units) || 0), 0);
  const demand = new Map(board.dayQueues.map((row) => [row.id, row.demand]));
  const sources = orderedQueuesFor(board).flatMap((queue) => {
    const units = demand.get(queue.id);
    return units == null || !queue.teamIds[0] ? [] : [{ queue, units }];
  });
  return (
    <Panel
      eyebrow={t("workIntake.intakeEyebrow")}
      title={t("createWork")}
      description={t("workIntake.intakeBody", { date: operatingDate })}
    >
      {sources.length === 0 && (
        <p className="text-xs text-slate-600">{t("workIntake.noSources")}</p>
      )}
      <div className="divide-y divide-slate-100">
        {sources.map(({ queue, units }) => {
          const used = tracked(queue.id),
            available = Math.max(0, units - used);
          return (
            <details key={queue.id} className="py-2 text-sm">
              <summary className="cursor-pointer">
                {t("workIntake.notBatched", {
                  queue: queue.name,
                  units: available,
                })}
              </summary>
              <p className="my-2 text-xs text-slate-500">
                {t("workIntake.sourceNote", { units, used })}
              </p>
              {available > 0 ? (
                <FrontlineForm
                  action="createWork"
                  label={t("workIntake.create")}
                  save={save}
                >
                  <input type="hidden" name="teamId" value={queue.teamIds[0]} />
                  <input type="hidden" name="workTypeId" value={queue.id} />
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Field label={t("priority")}>
                      <select
                        name="priority"
                        defaultValue="NORMAL"
                        className="min-h-10 rounded-md border border-slate-300 bg-white px-3 py-2"
                      >
                        <option value="NORMAL">{t("values.NORMAL")}</option>
                        <option value="HIGH">{t("values.HIGH")}</option>
                        <option value="CRITICAL">{t("values.CRITICAL")}</option>
                      </select>
                    </Field>
                    <Field label={t("workIntake.trackingMode")}>
                      <select
                        name="caseMode"
                        defaultValue="BATCH"
                        className="min-h-10 rounded-md border border-slate-300 bg-white px-3 py-2"
                      >
                        <option value="BATCH">
                          {t("workIntake.batchMode")}
                        </option>
                        <option value="CASE">{t("workIntake.caseMode")}</option>
                      </select>
                    </Field>
                    <Field label={t("workIntake.units")}>
                      <Input
                        type="number"
                        name="units"
                        min={1}
                        max={available}
                        defaultValue={Math.min(20, available)}
                        required
                      />
                    </Field>
                    <Field label={t("workIntake.dueDate")}>
                      <Input
                        type="date"
                        name="dueDate"
                        defaultValue={operatingDate}
                        required
                      />
                    </Field>
                    <Field label={t("workIntake.caseIds")}>
                      <Input
                        name="identifiers"
                        maxLength={300}
                        placeholder={t("workIntake.caseIdsPlaceholder", {
                          queue: queue.externalId.toUpperCase(),
                        })}
                      />
                    </Field>
                    <Field label={t("workIntake.reason")}>
                      <Input name="note" maxLength={400} />
                    </Field>
                  </div>
                </FrontlineForm>
              ) : (
                <p className="text-xs text-slate-600">
                  {t("workIntake.allTracked")}
                </p>
              )}
            </details>
          );
        })}
      </div>
    </Panel>
  );
}
