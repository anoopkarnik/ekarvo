"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, type ReactNode, useState } from "react";
import type { FrontlineChangeInput } from "@/lib/pulse/frontline/input";
import type { getFrontlineBoard } from "@/lib/pulse/frontline/queries";
import { isTransferredBlock } from "@/lib/pulse/frontline/transfer-dispatch";
import { entryTransition } from "@/lib/pulse/frontline/state";
import { Button, Field, Input, Notice, selectClass } from "./ui";

export type FrontlineBoard = Awaited<ReturnType<typeof getFrontlineBoard>>;
export type Entry = FrontlineBoard["entries"][number];
type Action = FrontlineChangeInput["action"];
export type Submission = Omit<
  FrontlineChangeInput,
  "organizationId" | "accountId" | "requestId" | "operatingDate"
> & { operatingDate?: string };
export type SaveFrontline = (input: Submission) => Promise<void>;

export function useFrontlineText() {
  const t = useTranslations("pulseFrontline");
  return (key: string, values?: Record<string, string | number>) =>
    t(key as never, values as never);
}

export function entryDetail(entry: Entry, key: string) {
  return entry.details[key] ?? "";
}

export function ValueBadge({ value }: { value: string }) {
  const t = useFrontlineText();
  const tone = [
    "PUBLISHED",
    "PASSED",
    "APPROVED",
    "CLOSED",
    "READY",
    "COMPLETED",
  ].includes(value)
    ? "bg-teal-100 text-teal-900"
    : [
          "FAILED",
          "REWORK",
          "ESCALATED",
          "REJECTED",
          "CRITICAL",
          "HIGH",
        ].includes(value)
      ? "bg-amber-100 text-amber-950"
      : "bg-slate-100 text-slate-700";
  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${tone}`}
    >
      {t(`values.${value}`)}
    </span>
  );
}

export function SelectField({
  name,
  label,
  options,
  required = true,
  defaultValue = "",
  placeholder = true,
}: {
  name: string;
  label: string;
  options: readonly (readonly [string, string])[];
  required?: boolean;
  defaultValue?: string;
  placeholder?: boolean;
}) {
  const t = useFrontlineText();
  return (
    <Field label={label}>
      <select
        name={name}
        required={required}
        className={selectClass}
        defaultValue={defaultValue}
      >
        {placeholder && <option value="">{t("choose")}</option>}
        {options.map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function TimeFields({
  required = true,
  from,
  through,
}: {
  required?: boolean;
  from?: string;
  through?: string;
}) {
  const t = useFrontlineText();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <Field label={t("start")}>
        <Input
          type="time"
          name="from"
          required={required}
          defaultValue={from}
        />
      </Field>
      <Field label={t("end")}>
        <Input
          type="time"
          name="through"
          required={required}
          defaultValue={through}
        />
      </Field>
    </div>
  );
}

export function NoteField({
  label,
  name = "note",
  required = true,
  defaultValue,
}: {
  label: string;
  name?: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <Field label={label}>
      <textarea
        name={name}
        required={required}
        maxLength={4000}
        defaultValue={defaultValue}
        rows={2}
        className={selectClass}
      />
    </Field>
  );
}

const statusActions = [
  "assign",
  "start",
  "complete",
  "escalate",
  "requeue",
  "pass",
  "fail",
  "approve",
  "reject",
  "withdraw",
  "publish",
  "reallocate",
  "acknowledge",
  "recordSession",
  "resolveCoaching",
  "progress",
  "clear",
  "activate",
  "approveIntake",
  "returnIntake",
] as const;

const formFields = [
  "entryId",
  "subject",
  "teamId",
  "workerId",
  "workTypeId",
  "sourceId",
  "note",
  "from",
  "through",
  "priority",
  "leaveType",
  "defect",
  "severity",
  "rubric",
  "cohort",
  "operatingDate",
  "dueDate",
  "caseMode",
  "identifiers",
  "stage",
  "payload",
] as const;

export function FrontlineForm({
  action,
  label,
  entry,
  children,
  save,
  secondary,
  disabled = false,
}: {
  action: Action;
  label: string;
  entry?: Entry;
  children?: ReactNode;
  save: SaveFrontline;
  secondary?: { action: Action; label: string };
  disabled?: boolean;
}) {
  const t = useFrontlineText();
  const [state, setState] = useState({
    saving: false,
    saved: false,
    error: "",
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state.saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    setState({ saving: true, saved: false, error: "" });
    try {
      const strings = Object.fromEntries(
        formFields.flatMap((key) => {
          const value = data.get(key);
          return typeof value === "string" && value.trim()
            ? [[key, value]]
            : [];
        }),
      );
      const attachment = data.get("csv");
      const csv =
        attachment instanceof File && attachment.size > 0
          ? await attachment.text()
          : undefined;
      const units = data.get("units");
      const failedCases = data.get("failedCases");
      const minimumCoverage = data.get("minimumCoverage");
      const declaredUnits = data.get("declaredUnits");
      await save({
        ...strings,
        action:
          secondary && submitter?.getAttribute("value") === secondary.action
            ? secondary.action
            : action,
        entryId: entry?.id,
        revision: entry?.revision,
        csv,
        units:
          typeof units === "string" && units.trim() ? Number(units) : undefined,
        declaredUnits:
          typeof declaredUnits === "string" && declaredUnits.trim()
            ? Number(declaredUnits)
            : undefined,
        prerequisitesVerified: data.has("prerequisitesVerified") || undefined,
        failedCases:
          typeof failedCases === "string" && failedCases.trim()
            ? Number(failedCases)
            : undefined,
        minimumCoverage:
          typeof minimumCoverage === "string" && minimumCoverage.trim()
            ? Number(minimumCoverage)
            : undefined,
        outcome:
          data.get("outcome") === "PASS" || data.get("outcome") === "FAIL"
            ? (data.get("outcome") as "PASS" | "FAIL")
            : undefined,
      });
      if (!entry) form.reset();
      setState({ saving: false, saved: true, error: "" });
    } catch (error) {
      setState({
        saving: false,
        saved: false,
        error: error instanceof Error ? error.message : t("unavailable"),
      });
    }
  }
  return (
    <form className="space-y-3" onSubmit={submit}>
      {children}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={state.saving || disabled}>
          {state.saving ? t("saving") : label}
        </Button>
        {secondary && (
          <Button
            type="submit"
            value={secondary.action}
            disabled={state.saving}
            variant="outline"
          >
            {secondary.label}
          </Button>
        )}
      </div>
      {state.error && <Notice error>{state.error}</Notice>}
      {state.saved && (
        <p role="status" className="text-xs font-medium text-teal-700">
          {t("saved")}
        </p>
      )}
    </form>
  );
}

function ActionFields({
  action,
  entry,
  board,
  operatingDate,
}: {
  action: Action;
  entry: Entry;
  board: FrontlineBoard;
  operatingDate: string;
}) {
  const t = useFrontlineText();
  const visitors = new Set<string>();
  if (action === "assign") {
    for (const block of board.entries) {
      if (block.kind !== "SHIFT" || !block.sourceId || !block.workerId ||
          block.operatingDate !== operatingDate || block.workTypeId !== entry.workTypeId) continue;
      const parent = board.entries.find(({ id }) => id === block.sourceId);
      if (isTransferredBlock(block, parent)) visitors.add(block.workerId);
    }
  }
  const workers = board.workers
    .filter((worker) => worker.teamId === entry.teamId || visitors.has(worker.id))
    .map(({ id, name }) => [id, name] as const);
  if (action === "assign" || action === "activate")
    return (
      <>
        <SelectField label={t("worker")} name="workerId" options={workers} />
        <Field label={t("date")}>
          <Input
            type="date"
            name="operatingDate"
            defaultValue={operatingDate}
            required
          />
        </Field>
        <TimeFields />
      </>
    );
  if (action === "reallocate")
    return (
      <>
        <SelectField
          name="workTypeId"
          label={t("queue")}
          options={board.queues
            .filter((queue) => queue.teamIds.includes(entry.teamId))
            .map(({ id, name }) => [id, name])}
        />
        <TimeFields />
      </>
    );
  if (action === "fail" || action === "pass")
    return (
      <>
        {action === "fail" && (
          <>
            <Field label={t("defect")}>
              <Input name="defect" maxLength={160} required />
            </Field>
            <SelectField
              label={t("severity")}
              name="severity"
              options={["MINOR", "MAJOR", "CRITICAL"].map((v) => [
                v,
                t(`values.${v}`),
              ])}
            />
          </>
        )}
        <Field label={t("rubric")}>
          <Input name="rubric" maxLength={80} defaultValue="1" required />
        </Field>
        <NoteField label={t("notes")} required={false} />
      </>
    );
  if (action === "recordSession")
    return (
      <>
        <TimeFields />
        <NoteField label={t("evidence")} />
      </>
    );
  if (action === "resolveCoaching")
    return (
      <SelectField
        label={t("followup")}
        name="sourceId"
        options={board.entries
          .filter(
            (row) =>
              row.kind === "QA" &&
              row.status === "PASSED" &&
              row.workerId === entry.workerId &&
              row.workTypeId === entry.workTypeId,
          )
          .map((row) => [row.id, `${row.subject} · ${row.operatingDate}`])}
      />
    );
  if (action === "clear")
    return (
      <>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="prerequisitesVerified" required />
          {t("verified")}
        </label>
        <NoteField label={t("clearance")} />
      </>
    );
  if (action === "complete") return <NoteField label={t("output")} />;
  if (action === "returnIntake")
    return <NoteField label={t("intake.returnReason")} />;
  if (action === "escalate" || action === "requeue")
    return <NoteField label={t("reason")} />;
  if (action === "approve" || action === "reject")
    return <NoteField label={t("notes")} required={false} />;
  return null;
}

export function EntryActions({
  entry,
  board,
  save,
  operatingDate,
}: {
  entry: Entry;
  board: FrontlineBoard;
  save: SaveFrontline;
  operatingDate: string;
}) {
  const t = useFrontlineText();
  const actions = statusActions.filter((action) =>
    entryTransition(entry, action, {
      role: board.role,
      workerId: entry.workerId,
      teamIds: [entry.teamId],
    }),
  );
  return actions.length ? (
    <div className="flex min-w-36 flex-col items-start gap-2">
      {actions.map((action) => (
        <details
          key={action}
          className="group w-full rounded-lg border border-slate-200 bg-white"
        >
          <summary className="cursor-pointer p-2 text-xs font-semibold text-teal-800 hover:text-teal-950">
            {t(`actions.${action}`)}
          </summary>
          <div className="w-56 max-w-[68vw] p-3 pt-1">
            <FrontlineForm
              action={action}
              label={t(`actions.${action}`)}
              entry={entry}
              save={save}
            >
              <ActionFields
                action={action}
                entry={entry}
                board={board}
                operatingDate={operatingDate}
              />
            </FrontlineForm>
          </div>
        </details>
      ))}
    </div>
  ) : null;
}
