"use client";

import { useLocale } from "next-intl";
import { intakeTotals } from "@/lib/pulse/frontline/state";
import {
  EntryActions,
  FrontlineForm,
  NoteField,
  SelectField,
  ValueBadge,
  entryDetail,
  useFrontlineText,
  type Entry,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { Field, Input, Notice, Panel, Table } from "./ui";
import { orderedQueues } from "./FrontlineQa";

type IntakeProps = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

function ReceiptForm({
  board,
  operatingDate,
  save,
  entry,
}: IntakeProps & { entry?: Entry }) {
  const t = useFrontlineText();
  const worker = board.workers[0];
  const queues = orderedQueues(board).filter(
    ({ teamIds }) => worker && teamIds.includes(worker.teamId),
  );
  const scheduled = board.entries.find(
    ({ kind, operatingDate: date, status }) =>
      kind === "SHIFT" && date === operatingDate && status === "PUBLISHED",
  );
  const count = entry ? entryDetail(entry, "units") : undefined;
  return (
    <FrontlineForm
      action="recordIntake"
      label={t("intake.submit")}
      entry={entry}
      save={save}
      secondary={{ action: "saveIntakeDraft", label: t("intake.saveDraft") }}
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Field label={t("intake.businessDate")}>
          <Input
            name="operatingDate"
            type="date"
            value={operatingDate}
            readOnly
          />
        </Field>
        <Field label={t("intake.reference")}>
          <Input
            name="subject"
            defaultValue={entry?.subject}
            required
            maxLength={160}
          />
        </Field>
        <Field label={t("intake.declared")}>
          <Input
            name="declaredUnits"
            type="number"
            min={1}
            max={50000}
            defaultValue={count}
            required
          />
        </Field>
        <SelectField
          name="workTypeId"
          label={t("intake.queue")}
          defaultValue={
            entry?.workTypeId ?? scheduled?.workTypeId ?? queues[0]?.id
          }
          placeholder={false}
          options={queues.map(({ id, name, externalId }) => [
            id,
            `${name} (${externalId})`,
          ])}
        />
        <Field label={t("intake.count")}>
          <Input
            name="units"
            type="number"
            min={1}
            max={50000}
            defaultValue={count}
            required
          />
        </Field>
        <NoteField
          label={t("intake.notes")}
          required={false}
          defaultValue={entry && entryDetail(entry, "note")}
        />
      </div>
    </FrontlineForm>
  );
}

export function OperatorIntake(props: IntakeProps) {
  const t = useFrontlineText();
  const { board, operatingDate } = props;
  const receipts = board.entries.filter(
    (entry) => entry.kind === "INTAKE" && entry.operatingDate === operatingDate,
  );
  return (
    <div id="intake-receipts">
      <Panel title={t("intake.record")}>
        <p className="mb-4 text-sm text-slate-600">
          {t("intake.reviewBoundary")}
        </p>
        <ReceiptForm {...props} />
        {receipts.length > 0 && (
          <div className="mt-5 space-y-3">
            <h3 className="text-sm font-semibold">{t("intake.yours")}</h3>
            <Table
              headers={[
                t("intake.reference"),
                t("queue"),
                t("intake.declared"),
                t("status"),
                t("intake.reviewNote"),
                "",
              ]}
              rows={receipts.map((entry) => [
                entry.subject,
                board.queues.find(({ id }) => id === entry.workTypeId)?.name,
                entryDetail(entry, "units"),
                <ValueBadge key="status" value={entry.status} />,
                entryDetail(entry, "reviewNote"),
                ["DRAFT", "RETURNED"].includes(entry.status) && (
                  <details key={entry.revision} className="min-w-64">
                    <summary className="cursor-pointer font-medium">
                      {t("intake.edit")}
                    </summary>
                    <div className="mt-3">
                      <ReceiptForm {...props} entry={entry} />
                    </div>
                  </details>
                ),
              ])}
            />
          </div>
        )}
      </Panel>
    </div>
  );
}

export function IntakeReview({ board, operatingDate, save }: IntakeProps) {
  const t = useFrontlineText();
  const receipts = board.entries.filter(
    (entry) =>
      entry.kind === "INTAKE" &&
      entry.operatingDate === operatingDate &&
      entry.status === "PENDING",
  );
  return (
    <Panel title={t("intake.pending")}>
      {receipts.length === 0 ? (
        <Notice>{t("intake.nonePending")}</Notice>
      ) : (
        <Table
          headers={[
            t("intake.reference"),
            t("worker"),
            t("queue"),
            t("intake.declared"),
            t("intake.notes"),
            "",
          ]}
          rows={receipts.map((entry) => [
            entry.subject,
            board.workers.find(({ id }) => id === entry.workerId)?.name,
            board.queues.find(({ id }) => id === entry.workTypeId)?.name,
            entryDetail(entry, "units"),
            entryDetail(entry, "note"),
            <EntryActions
              key={entry.id}
              entry={entry}
              board={board}
              save={save}
              operatingDate={operatingDate}
            />,
          ])}
        />
      )}
    </Panel>
  );
}

export function QueueIntakeClose({ board, operatingDate, save }: IntakeProps) {
  const t = useFrontlineText();
  const format = new Intl.NumberFormat(useLocale(), {
    maximumFractionDigits: 1,
  });
  const day = board.entries.filter(
    (entry) => entry.operatingDate === operatingDate,
  );
  return (
    <Panel title={t("intake.ledger", { date: operatingDate })}>
      <p className="mb-4 text-sm text-slate-600">
        {t("intake.signOffBoundary")}
      </p>
      {(() => {
        const headers = [
          t("queue"),
          t("intake.standardRate"),
          t("intake.approvedUnits"),
          t("intake.closeStatus"),
          t("intake.signOff"),
        ];
        const rows = orderedQueues(board)
          .filter(({ teamIds }) => teamIds.length > 0)
          .map((queue) => {
            const related = day.filter(
              ({ workTypeId }) => workTypeId === queue.id,
            );
            const close = related.find(
              ({ kind, status }) =>
                kind === "QUEUE_CLOSE" && status === "CLOSED",
            );
            const { approvedUnits, unresolved } = intakeTotals(
              related.filter(({ kind }) => kind === "INTAKE"),
            );
            const action = close
              ? "amendQueueClose"
              : approvedUnits
                ? "closeQueue"
                : "attestZero";
            const label = t(`intake.${action}`);
            return [
              `${queue.name} (${queue.externalId})`,
              queue.standardMinutes > 0
                ? t("intake.rateValue", {
                    rate: format.format(60 / queue.standardMinutes),
                  })
                : "—",
              format.format(approvedUnits),
              close
                ? t("intake.closed", {
                    units: Number(entryDetail(close, "units")),
                    revision: Number(entryDetail(close, "closeRevision")),
                  })
                : unresolved
                  ? t("intake.unresolved", { count: unresolved })
                  : t("intake.missingClose"),
              !unresolved && (
                <details
                  key={`${queue.id}:${close?.id ?? ""}`}
                  className="min-w-52"
                >
                  <summary className="cursor-pointer font-medium">
                    {label}
                  </summary>
                  <div className="mt-3">
                    <FrontlineForm
                      action={action}
                      label={label}
                      entry={close}
                      save={save}
                    >
                      <input
                        type="hidden"
                        name="teamId"
                        value={queue.teamIds[0]}
                      />
                      <input type="hidden" name="workTypeId" value={queue.id} />
                      {close && (
                        <Field label={t("intake.amendedUnits")}>
                          <Input
                            name="units"
                            type="number"
                            min={0}
                            max={50000}
                            defaultValue={entryDetail(close, "units")}
                            required
                          />
                        </Field>
                      )}
                      <NoteField label={t("intake.signOffReason")} />
                    </FrontlineForm>
                  </div>
                </details>
              ),
            ];
          });
        return (
          <>
            <Table headers={headers} rows={rows.slice(0, 10)} />
            {rows.length > 10 && (
              <details className="mt-3 text-xs">
                <summary className="cursor-pointer text-teal-800">
                  {t("intake.remaining", { count: rows.length - 10 })}
                </summary>
                <div className="mt-2">
                  <Table headers={headers} rows={rows.slice(10)} />
                </div>
              </details>
            )}
          </>
        );
      })()}
    </Panel>
  );
}
