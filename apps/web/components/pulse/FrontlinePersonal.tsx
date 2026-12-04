"use client";

import type React from "react";
import { useLocale } from "next-intl";
import { PageLink } from "./PageLink";
import { Panel, Stat, StatGrid, Table } from "./ui";
import {
  ValueBadge,
  entryDetail,
  useFrontlineText,
  type Entry,
  type FrontlineBoard,
} from "./FrontlineActions";

type Props = { board: FrontlineBoard; operatingDate: string };

/** Records of the signed-in operator on the selected operating day. */
function personalEvidence(board: FrontlineBoard, operatingDate: string) {
  const self = board.workers[0]?.id;
  const mine = (entry: Entry) => entry.workerId === self;
  const reviews = board.entries.filter(
    (entry) =>
      entry.kind === "QA" &&
      mine(entry) &&
      entry.operatingDate === operatingDate,
  );
  const coaching = board.entries.filter(
    (entry) => entry.kind === "COACHING" && mine(entry),
  );
  const work = board.entries.filter(
    (entry) =>
      entry.kind === "WORK" &&
      mine(entry) &&
      entry.operatingDate === operatingDate,
  );
  const failed = reviews.filter((entry) => entry.status === "FAILED");
  const resolved = (review: Entry) =>
    coaching.some(
      (plan) => plan.sourceId === review.id && plan.status === "COMPLETED",
    );
  const day = board.personalDay;
  return {
    reviews,
    coaching,
    work,
    failed,
    open: failed.filter((review) => !resolved(review)),
    passRate: reviews.length
      ? ((reviews.length - failed.length) * 100) / reviews.length
      : null,
    productionMinutes: day?.productionMinutes ?? 0,
    velocity: day?.velocity ?? null,
    units: (day?.acceptedUnits ?? 0) + (day?.pendingUnits ?? 0),
    reworkUnits: day?.reworkUnits ?? 0,
    outputBlocks: day?.outputBlocks ?? 0,
    standard: day?.plannedRate ?? null,
    credential: day?.credential ?? null,
  };
}

function useNumber() {
  const locale = useLocale();
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return (value: number) => format.format(value);
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 p-5">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-xs text-slate-600">{body}</p>
    </div>
  );
}

const Footnote = ({ children }: { children: string }) => (
  <p className="mt-3 text-xs text-slate-500">{children}</p>
);

export function PersonalQuality({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    num = useNumber();
  const e = personalEvidence(board, operatingDate);
  const paceNote = e.reworkUnits
    ? t("personal.paceRework", {
        accepted: num(e.units),
        rework: num(e.reworkUnits),
        minutes: e.productionMinutes,
      })
    : t("personal.pacePartial", { minutes: e.productionMinutes });
  const coachingStatus = (review: Entry) => {
    const plan = e.coaching.find((row) => row.sourceId === review.id);
    if (!plan) return t("personal.coachingNone");
    if (plan.status === "COMPLETED") return t("personal.coachingResolved");
    if (plan.status === "AWAITING_FOLLOWUP")
      return t("personal.coachingVerifying");
    return t("personal.coachingPlanned");
  };
  return (
    <>
      <StatGrid>
        <Stat
          label={t("personal.reviewsRecorded")}
          value={e.reviews.length}
          note={t("personal.firstPassSampled", { count: e.reviews.length })}
        />
        <Stat
          label={t("personal.passRate")}
          value={
            e.passRate === null
              ? t("personal.notSampled")
              : `${num(e.passRate)}%`
          }
          note={
            e.reviews.length
              ? t("personal.smallSample")
              : t("personal.noReviewedWork")
          }
        />
        <Stat
          label={t("personal.velocity")}
          value={e.velocity === null ? "—" : `${num(e.velocity)} u/hr`}
          note={paceNote}
        />
        <Stat
          label={t("personal.defects")}
          value={t("personal.defectsValue", {
            open: e.open.length,
            total: e.failed.length,
          })}
          note={
            e.reviews.length
              ? e.open.length
                ? t("personal.defectsOpen")
                : t("personal.defectsClear")
              : t("personal.awaitingReview")
          }
        />
      </StatGrid>
      <Panel
        eyebrow={t("personal.reviewsEyebrow")}
        title={t("personal.reviewHistory")}
        action={
          e.reviews.length ? (
            <span className="rounded bg-slate-100 px-2 py-1 text-xs">
              {t("personal.reviewTally", {
                passed: e.reviews.length - e.failed.length,
                attention: e.failed.length,
              })}
            </span>
          ) : undefined
        }
      >
        {e.reviews.length ? (
          <Table
            headers={[
              t("personal.review"),
              t("personal.work"),
              t("personal.result"),
              t("personal.feedback"),
              t("rubric"),
            ]}
            rows={e.reviews.map((review) => [
              review.id.split(":").at(-1),
              review.subject,
              <ValueBadge key="result" value={review.status} />,
              entryDetail(review, "defect") || t("personal.noDefect"),
              entryDetail(review, "rubric"),
            ])}
          />
        ) : (
          <Empty
            title={t("personal.feedbackEmpty")}
            body={t("personal.feedbackEmptyBody")}
          />
        )}
        <Footnote>{t("personal.reviewsNote")}</Footnote>
      </Panel>
      {e.failed.length > 0 && (
        <Panel
          eyebrow={t("personal.focusEyebrow")}
          title={t("personal.focusTitle", {
            open: e.open.length,
            total: e.failed.length,
          })}
          description={t("personal.focusBody")}
        >
          <Table
            headers={[
              t("personal.reviewWork"),
              t("severity"),
              t("personal.finding"),
              t("rubric"),
              t("personal.coachingStatus"),
            ]}
            rows={e.failed.map((review) => [
              `${review.id.split(":").at(-1)} · ${review.subject}`,
              entryDetail(review, "severity"),
              entryDetail(review, "defect") || t("personal.findingLogged"),
              entryDetail(review, "rubric"),
              coachingStatus(review),
            ])}
          />
          <Footnote>{t("personal.focusNote")}</Footnote>
        </Panel>
      )}
      {e.failed.length === 0 && e.reviews.length > 0 && (
        <Panel
          eyebrow={t("personal.standingEyebrow")}
          title={t("personal.standingTitle", { count: e.reviews.length })}
        >
          <p className="text-xs text-slate-600">{t("personal.standingBody")}</p>
        </Panel>
      )}
      <Panel
        eyebrow={t("personal.capabilityEyebrow")}
        title={t("personal.capabilityTitle")}
      >
        <Table
          headers={[
            t("personal.dimension"),
            t("personal.evidenceColumn"),
            t("personal.assessment"),
          ]}
          rows={[
            [
              t("personal.dimQuality"),
              t("personal.reviewedRecords", { count: e.reviews.length }),
              e.passRate === null
                ? t("personal.notYetSampled")
                : t("personal.passedSmall", { rate: num(e.passRate) }),
            ],
            [
              t("personal.dimRate"),
              t("personal.productionMinutes", { minutes: e.productionMinutes }),
              e.velocity === null
                ? t("personal.insufficient")
                : t("personal.unitsPerHour", { rate: num(e.velocity) }),
            ],
            [
              t("personal.dimDomain"),
              t("personal.noCalibrated"),
              t("personal.insufficient"),
            ],
            [
              t("personal.dimComplexity"),
              t("personal.noCaseHistory"),
              t("personal.insufficient"),
            ],
            [
              t("personal.dimPeer"),
              t("personal.noCohort"),
              t("personal.unavailable"),
            ],
          ]}
        />
        <Footnote>{t("personal.capabilityNote")}</Footnote>
      </Panel>
    </>
  );
}

export function PersonalDevelopment({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    num = useNumber();
  const e = personalEvidence(board, operatingDate);
  const openPlans = e.coaching.filter((plan) => plan.status !== "COMPLETED");
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ?? "—";
  const credential = e.credential;
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Stat
          label={t("personal.credential")}
          value={credential?.queue ?? t("personal.noCredential")}
          note={
            credential
              ? t("personal.validThrough", { date: credential.validUntil })
              : undefined
          }
        />
        <Stat
          label={t("personal.outputBlocks")}
          value={e.outputBlocks}
          note={t("personal.outputNote", {
            units: num(e.units),
            minutes: e.productionMinutes,
          })}
        />
        <Stat
          label={t("personal.evidenceTile")}
          value={t("personal.evidenceValue", {
            reviews: e.reviews.length,
            plans: e.coaching.length,
          })}
          note={
            e.open.length
              ? t("personal.followUps", { count: e.open.length })
              : t("personal.noFollowUps")
          }
        />
      </div>
      <Panel
        eyebrow={t("personal.planEyebrow")}
        title={t("personal.planTitle", {
          open: openPlans.length,
          total: e.coaching.length,
        })}
      >
        {e.coaching.length ? (
          <>
            <p className="mb-3 text-xs text-slate-600">
              {t("personal.planLinked")}
            </p>
            <Table
              headers={[
                t("personal.planId"),
                t("personal.objective"),
                t("personal.ownerDue"),
                t("personal.sessionStatus"),
                t("personal.verification"),
              ]}
              rows={e.coaching.map((plan) => [
                <span key="id">
                  <b>{plan.id.split(":").at(-1)}</b>
                  <br />
                  <small className="text-slate-500">
                    {queueName(plan.workTypeId)}
                  </small>
                </span>,
                entryDetail(plan, "note"),
                t("personal.due", { date: plan.operatingDate }),
                <ValueBadge key="status" value={plan.status} />,
                plan.status === "COMPLETED"
                  ? t("personal.verified")
                  : t("personal.awaitingVerification"),
              ])}
            />
          </>
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-600">
              {t("personal.noPlans")}
            </p>
            <PageLink page="assigned-work">{t("personal.checkWork")}</PageLink>
          </>
        )}
      </Panel>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel
          eyebrow={t("personal.qualificationEyebrow")}
          title={credential?.queue ?? t("personal.noCredential")}
          action={
            credential ? (
              <span className="rounded bg-teal-100 px-2 py-1 text-xs text-teal-900">
                {t("personal.activeCredential")}
              </span>
            ) : undefined
          }
        >
          {credential && (
            <p className="mb-3 text-xs text-slate-600">
              {t("personal.eligibility", { date: credential.validUntil })}
            </p>
          )}
          <DataRows
            rows={[
              [
                t("personal.qualificationSource"),
                credential?.source === "board"
                  ? t("personal.sourceBoard")
                  : t("personal.sourceRecord"),
              ],
              [t("personal.expiration"), credential?.validUntil ?? "—"],
              [
                t("personal.queueTarget"),
                e.standard === null
                  ? "—"
                  : t("personal.acceptedPerHour", { rate: num(e.standard) }),
              ],
            ]}
          />
          <div className="mt-4">
            <PageLink page="my-day" primary>
              {t("personal.viewSchedule")}
            </PageLink>
          </div>
        </Panel>
        <Panel
          eyebrow={t("personal.observedEyebrow")}
          title={t("personal.observedTitle")}
        >
          <p className="mb-3 text-xs text-slate-600">
            {t("personal.observedBody")}
          </p>
          <DataRows
            rows={[
              [
                t("personal.workRecords"),
                t("personal.outputLogs", {
                  count: e.outputBlocks,
                  units: num(e.units),
                }),
              ],
              [
                t("personal.reviewedBlocks"),
                t("personal.qaReviews", { count: e.reviews.length }),
              ],
              [
                t("personal.measuredRate"),
                e.velocity === null
                  ? t("personal.awaitingMinutes")
                  : `${num(e.velocity)} u/hr`,
              ],
            ]}
          />
          <div className="mt-4">
            <PageLink page="my-quality">
              {t("personal.reviewFeedback")}
            </PageLink>
          </div>
        </Panel>
      </div>
      <Panel
        eyebrow={t("personal.agendaEyebrow")}
        title={t("personal.agendaTitle")}
        description={t("personal.agendaBody")}
      >
        <ol className="grid gap-3 md:grid-cols-3">
          {(["calibration", "renewal", "shadowing"] as const).map(
            (item, index) => (
              <li
                key={item}
                className="rounded-lg border border-slate-200 p-4 text-xs"
              >
                <strong className="block text-sm text-slate-900">
                  {`${index + 1}. ${t(`personal.agenda.${item}.title`)}`}
                </strong>
                <span className="mt-1 block text-slate-600">
                  {t(`personal.agenda.${item}.body`)}
                </span>
              </li>
            ),
          )}
        </ol>
      </Panel>
    </>
  );
}

export function PersonalWork({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    num = useNumber();
  const e = personalEvidence(board, operatingDate);
  const active = e.work.filter((entry) =>
    ["ASSIGNED", "IN_PROGRESS", "QUEUED"].includes(entry.status),
  );
  const rework = e.work.filter((entry) => entry.status === "REWORK");
  const blocked = e.work.filter((entry) => entry.status === "ESCALATED");
  const awaiting = e.work.filter((entry) => entry.status === "AWAITING_QA");
  const closed = e.work.filter((entry) => entry.status === "CLOSED");
  const remaining = [...active, ...rework, ...blocked].reduce(
    (sum, entry) =>
      sum +
      (Number(entryDetail(entry, "remaining")) ||
        Number(entryDetail(entry, "units")) ||
        0),
    0,
  );
  const openCoaching = e.coaching.filter((plan) => plan.status !== "COMPLETED");
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Stat
          label={t("personal.remaining")}
          value={num(remaining)}
          note={t("personal.remainingNote", {
            active: active.length,
            rework: rework.length,
            blocked: blocked.length,
          })}
        />
        <Stat
          label={t("personal.openCoaching")}
          value={openCoaching.length}
          note={t("personal.openCoachingNote")}
        />
        <Stat
          label={t("personal.acceptedOutput")}
          value={`${num(board.personalDay?.acceptedUnits ?? 0)} u`}
          note={t("personal.acceptedNote", {
            awaiting: awaiting.length,
            closed: closed.length,
          })}
        />
      </div>
      {e.work.length === 0 && (
        <Empty
          title={t("personal.noBatches")}
          body={t("personal.noBatchesBody")}
        />
      )}
      {openCoaching.length === 0 && (
        <Empty
          title={t("personal.noCoaching")}
          body={t("personal.noCoachingBody")}
        />
      )}
    </>
  );
}

function DataRows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 px-3 py-2">
          <dt className="text-slate-600">{label}</dt>
          <dd className="font-semibold text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** My day: tracked batches, or the prototype's resolved-blocks state, plus history. */
export function PersonalBatches({
  board,
  operatingDate,
  children,
}: Props & { children: React.ReactNode }) {
  const t = useFrontlineText();
  const e = personalEvidence(board, operatingDate);
  const history = board.personalDay?.shiftHistory ?? [];
  const queueName = (id: string) =>
    board.queues.find((queue) => queue.id === id)?.name ?? id;
  return (
    <>
      {e.work.length ? (
        children
      ) : (
        <Panel
          eyebrow={t("personal.batchesEyebrow")}
          title={t("day.canonicalBatches")}
          action={
            <span className="rounded bg-teal-100 px-2 py-1 text-xs text-teal-900">
              {t("personal.blocksResolved")}
            </span>
          }
        >
          <Empty
            title={t("personal.noBlock")}
            body={t("personal.noBlockBody")}
          />
        </Panel>
      )}
      <details className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
        <summary className="cursor-pointer font-semibold text-teal-800">
          {t("personal.historySummary", { count: history.length })}
        </summary>
        <p className="my-2 text-slate-600">{t("personal.historyBody")}</p>
        <Table
          headers={[
            t("date"),
            t("personal.historyQueue"),
            t("personal.historyWindow"),
            t("personal.historyOutput"),
            t("personal.historyAdherence"),
            t("personal.historyAudit"),
          ]}
          rows={history.map((day) => [
            day.date,
            day.queueIds.map(queueName).join(", "),
            t("personal.historyMinutes", { minutes: day.productionMinutes }),
            day.date === operatingDate
              ? t("personal.historyUnits", { units: e.units })
              : t("personal.historyNoOutput"),
            <strong key="adherence">{t("personal.notMeasured")}</strong>,
            <span
              key="audit"
              className="rounded bg-teal-100 px-2 py-1 text-teal-900"
            >
              {t("personal.recordedTime")}
            </span>,
          ])}
        />
        <p className="mt-2 text-slate-500">{t("personal.historyNote")}</p>
      </details>
    </>
  );
}
