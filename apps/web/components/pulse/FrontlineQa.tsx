"use client";

import { useLocale } from "next-intl";
import { Field, Input, Panel, Stat, StatGrid, Table, selectClass } from "./ui";
import {
  FrontlineForm,
  entryDetail,
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { PageLink } from "./PageLink";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

/** Defect reasons offered by the prototype's RCM audit workbench. */
const defectReasons = [
  "Missing Payer Prior Authorization Reference",
  "Mismatched Subscriber Policy ID",
  "Untimely Filing Limit Risk",
  "Incorrect Diagnosis Code (ICD-10 Non-covered)",
  "Unverified Secondary Payer COB",
  "Missing NPI / Attending Provider Identifier",
  "Duplicate Claim Submission",
  "Disallowed Contractual Modifier",
] as const;

const naturalId = (value: string) => {
  const match = /^[a-z]+(\d+)$/i.exec(value);
  return match ? Number(match[1]) : Number.POSITIVE_INFINITY;
};
/** Queues in fixture order (q1, q2, …) where external IDs allow it. */
export function orderedQueues(board: FrontlineBoard) {
  return board.queues
    .slice()
    .sort(
      (a, b) =>
        naturalId(a.externalId) - naturalId(b.externalId) ||
        a.name.localeCompare(b.name),
    );
}

export function QaDeskSummary({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const day = (kind: string) =>
    board.entries.filter(
      (entry) => entry.kind === kind && entry.operatingDate === operatingDate,
    );
  const awaiting = board.entries.filter(
    (entry) => entry.kind === "WORK" && entry.status === "AWAITING_QA",
  ).length;
  const reviews = day("QA");
  const passed = reviews.filter((entry) => entry.status === "PASSED").length;
  const rework = board.entries.filter(
    (entry) => entry.kind === "WORK" && entry.status === "REWORK",
  ).length;
  const disputes = board.entries.filter(
    (entry) => entry.kind === "DISPUTE" && entry.status === "OPEN",
  ).length;
  return (
    <StatGrid>
      <Stat
        label={t("qa.awaiting")}
        value={awaiting}
        note={t("qa.awaitingNote")}
      />
      <Stat
        label={t("qa.passRate")}
        value={
          reviews.length
            ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format((passed * 100) / reviews.length)}%`
            : t("personal.notSampled")
        }
        note={t("qa.sampled", { count: reviews.length })}
      />
      <Stat label={t("qa.rework")} value={rework} note={t("qa.reworkNote")} />
      <Stat
        label={t("qa.disputes")}
        value={disputes}
        note={t("qa.disputesNote")}
      />
    </StatGrid>
  );
}

export function AuditWorkbench({ board, operatingDate, save }: Props) {
  const t = useFrontlineText();
  const practitioners = board.workers
    .filter((worker) => worker.lead !== true)
    .sort((a, b) => naturalId(a.externalId) - naturalId(b.externalId));
  const queues = orderedQueues(board);
  return (
    <>
      <Panel
        eyebrow={t("qa.workbenchEyebrow")}
        title={t("qa.workbenchTitle", {
          count: queues.length,
          account: board.accountName,
        })}
        description={t("qa.workbenchBody")}
      >
        <FrontlineForm action="recordAudit" label={t("qa.save")} save={save}>
          <div className="grid gap-3 md:grid-cols-3">
            <Field
              label={t("qa.practitioner", { count: practitioners.length })}
            >
              <select name="workerId" required className={selectClass}>
                {practitioners.map((worker) => (
                  <option key={worker.id} value={worker.id}>
                    {`${worker.name} (${worker.externalId})`}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("qa.queue", { count: queues.length })}>
              <select name="workTypeId" required className={selectClass}>
                {queues.map((queue) => (
                  <option key={queue.id} value={queue.id}>
                    {queue.requiredSkill
                      ? `${queue.name} · ${queue.requiredSkill}`
                      : queue.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("qa.cases")}>
              <Input
                type="number"
                name="units"
                min={1}
                max={50}
                defaultValue={5}
                required
              />
            </Field>
            <Field label={t("qa.outcome")}>
              <select
                name="outcome"
                defaultValue="PASS"
                className={selectClass}
              >
                <option value="PASS">{t("qa.outcomePass")}</option>
                <option value="FAIL">{t("qa.outcomeFail")}</option>
              </select>
            </Field>
            <Field label={t("qa.reason")}>
              <select name="defect" defaultValue="" className={selectClass}>
                <option value="">{t("qa.noDefect")}</option>
                {defectReasons.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("qa.severity")}>
              <select name="severity" defaultValue="" className={selectClass}>
                <option value="">{t("qa.severityNone")}</option>
                <option value="MINOR">{t("qa.severityMinor")}</option>
                <option value="MAJOR">{t("qa.severityMajor")}</option>
                <option value="CRITICAL">{t("qa.severityCritical")}</option>
              </select>
            </Field>
            <Field label={t("qa.reference")}>
              <Input
                name="subject"
                maxLength={100}
                placeholder={t("qa.referencePlaceholder")}
                required
              />
            </Field>
            <Field label={t("qa.rubric")}>
              <Input
                name="rubric"
                defaultValue="QA v1"
                maxLength={80}
                required
              />
            </Field>
            <Field label={t("qa.failedCases")}>
              <Input
                type="number"
                name="failedCases"
                min={0}
                max={50}
                defaultValue={0}
                required
              />
            </Field>
            <Field label={t("qa.reviewStart")}>
              <Input type="time" name="from" defaultValue="14:30" required />
            </Field>
            <Field label={t("qa.reviewEnd")}>
              <Input type="time" name="through" defaultValue="14:50" required />
            </Field>
          </div>
        </FrontlineForm>
        <p className="mt-3 text-xs text-slate-500">{t("qa.workbenchNote")}</p>
      </Panel>
      <Panel eyebrow={t("qa.savedEyebrow")} title={t("qa.savedTitle")}>
        <AuditTable board={board} operatingDate={operatingDate} />
      </Panel>
    </>
  );
}

export function AuditTable({
  board,
  operatingDate,
}: Pick<Props, "board" | "operatingDate">) {
  const t = useFrontlineText();
  const audits = board.entries.filter(
    (entry) => entry.kind === "AUDIT" && entry.operatingDate <= operatingDate,
  );
  const workerName = (id: string | null) =>
    board.workers.find((worker) => worker.id === id)?.name ?? "—";
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ?? "—";
  const minutes = (start: string | null, end: string | null) =>
    start && end ? Math.round((+new Date(end) - +new Date(start)) / 60000) : 0;
  return (
    <>
      {audits.length ? (
        <Table
          headers={[
            t("qa.dateReference"),
            t("qa.practitionerColumn"),
            t("qa.queueColumn"),
            t("qa.casesDefects"),
            t("qa.outcome"),
            t("qa.reasonRubric"),
            t("qa.effort"),
          ]}
          rows={audits.map((audit) => [
            `${audit.operatingDate} · ${audit.subject}`,
            workerName(audit.workerId),
            queueName(audit.workTypeId),
            `${entryDetail(audit, "cases")} / ${entryDetail(audit, "failedCases")}`,
            audit.status === "PASSED"
              ? t("qa.passed")
              : t("qa.needsCorrection"),
            `${entryDetail(audit, "defect") || t("qa.noDefect")} · ${entryDetail(audit, "rubric")}`,
            t("qa.minutes", {
              minutes: minutes(audit.startsAt, audit.endsAt),
            }),
          ])}
        />
      ) : (
        <p className="text-xs text-slate-600">{t("qa.noAudits")}</p>
      )}
    </>
  );
}

/** Operations lead: native output review coverage and error triage. */
export function DeliveryQuality({ board, operatingDate }: Props) {
  const t = useFrontlineText(),
    locale = useLocale();
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const outputs = board.entries.filter(
    (entry) =>
      entry.kind === "WORK" &&
      entry.operatingDate === operatingDate &&
      ["AWAITING_QA", "CLOSED", "REWORK"].includes(entry.status),
  );
  const reviews = board.entries.filter(
    (entry) => entry.kind === "QA" && entry.operatingDate === operatingDate,
  );
  const reviewed = outputs.filter((entry) =>
    reviews.some((review) => review.sourceId === entry.id),
  );
  const failures = reviews.filter((review) => review.status === "FAILED");
  const passed = reviews.length - failures.length;
  const workers = new Set(outputs.map((entry) => entry.workerId));
  const reviewedWorkers = new Set(reviewed.map((entry) => entry.workerId));
  const rework = board.entries.filter(
    (entry) => entry.kind === "WORK" && entry.status === "REWORK",
  ).length;
  const workerName = (id: string | null) =>
    board.workers.find((worker) => worker.id === id)?.name ?? "—";
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ?? "—";
  return (
    <>
      <StatGrid>
        <Stat
          label={t("qa.passRate")}
          value={
            reviews.length
              ? `${number.format((passed * 100) / reviews.length)}%`
              : t("personal.notSampled")
          }
          note={t("qa.firstPassNote", { count: reviews.length })}
        />
        <Stat
          label={t("qa.coverage")}
          value={`${reviewedWorkers.size} / ${workers.size}`}
          note={t("qa.coverageNote")}
        />
        <Stat
          label={t("qa.recordsReviewed")}
          value={`${reviewed.length} / ${outputs.length}`}
          note={t("qa.recordsNote")}
        />
        <Stat
          label={t("qa.followUp")}
          value={`${failures.length} / ${rework}`}
          note={t("qa.followUpNote")}
        />
      </StatGrid>
      <Panel
        eyebrow={t("qa.triageEyebrow")}
        title={t("qa.triageTitle")}
        description={t("qa.triageBody")}
      >
        {failures.length ? (
          <Table
            headers={[
              t("qa.operatorWork"),
              t("qa.errorReason"),
              t("severity"),
              t("qa.reviewEvidence"),
            ]}
            rows={failures.map((review) => [
              `${workerName(review.workerId)} · ${review.subject}`,
              entryDetail(review, "defect") || t("qa.reasonMissing"),
              entryDetail(review, "severity") || t("qa.notCaptured"),
              `${entryDetail(review, "rubric")} · ${queueName(review.workTypeId)}`,
            ])}
          />
        ) : (
          <div>
            <p className="text-sm font-semibold">{t("qa.noFailures")}</p>
            <p className="mt-1 text-xs text-slate-600">
              {t("qa.noFailuresBody")}
            </p>
          </div>
        )}
      </Panel>
      <Panel title={t("qa.batchEvidence")}>
        <AuditTable board={board} operatingDate={operatingDate} />
        <p className="mt-3 text-xs text-slate-500">{t("qa.batchNote")}</p>
      </Panel>
      <Panel
        title={t("qa.closedWeekTitle")}
        description={t("qa.closedWeekBody")}
      >
        <PageLink page="quality-coverage">{t("qa.openClosedWeek")}</PageLink>
      </Panel>
    </>
  );
}
