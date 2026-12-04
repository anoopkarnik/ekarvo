"use client";

import { useState } from "react";
import {
  Button,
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
  useFrontlineText,
  type FrontlineBoard,
  type SaveFrontline,
} from "./FrontlineActions";
import { orderedQueues } from "./FrontlineQa";
import { shiftClock, useScheduleSegments } from "./FrontlineSchedule";

type Props = {
  board: FrontlineBoard;
  operatingDate: string;
  save: SaveFrontline;
};

const minute = (clock: string) => {
  const [hours = 0, minutes = 0] = clock.split(":").map(Number);
  return hours * 60 + minutes - 540;
};

export function AllocationSummary({ board, operatingDate }: Props) {
  const t = useFrontlineText();
  const rows = useScheduleSegments(board, operatingDate);
  const total = (kinds: string[]) =>
    rows.reduce(
      (sum, row) =>
        sum +
        row.segments
          .filter((segment) => kinds.includes(segment.kind))
          .reduce((acc, segment) => acc + segment.to - segment.from, 0),
      0,
    );
  return (
    <StatGrid>
      <Stat
        label={t("allocation.scheduled")}
        value={t("qa.minutes", { minutes: rows.length * 480 })}
        note={t("allocation.perPerson")}
      />
      <Stat
        label={t("allocation.production")}
        value={t("qa.minutes", { minutes: total(["planned", "observed"]) })}
        note={t("allocation.productionNote")}
      />
      <Stat
        label={t("allocation.absence")}
        value={t("qa.minutes", { minutes: total(["leave"]) })}
        note={t("allocation.absenceNote")}
      />
      <Stat
        label={t("allocation.qa")}
        value={t("qa.minutes", { minutes: total(["qa"]) })}
        note={t("allocation.qaNote")}
      />
    </StatGrid>
  );
}

/** Split or move part of a published block onto another queue. */
export function AllocationEditor({ board, operatingDate, save }: Props) {
  const t = useFrontlineText();
  const people = useScheduleSegments(board, operatingDate).map(
    (row) => row.worker,
  );
  const queues = orderedQueues(board);
  const [person, setPerson] = useState(people[0]?.id ?? "");
  const [queue, setQueue] = useState(queues[0]?.id ?? "");
  const [from, setFrom] = useState("11:00");
  const [to, setTo] = useState("13:00");
  const [state, setState] = useState({
    saving: false,
    error: "",
    saved: false,
  });
  const role = (lead: boolean | null) =>
    lead === null ? "" : ` (${t(lead ? "roleSenior" : "roleOperator")})`;
  async function submit() {
    const shift = board.entries.find(
      (entry) =>
        entry.kind === "SHIFT" &&
        entry.status === "PUBLISHED" &&
        entry.operatingDate === operatingDate &&
        entry.workerId === person &&
        entry.startsAt &&
        entry.endsAt &&
        minuteOf(entry.startsAt, board.timezone) <= minute(from) &&
        minuteOf(entry.endsAt, board.timezone) >= minute(to),
    );
    if (!shift) {
      setState({ saving: false, saved: false, error: t("allocation.noBlock") });
      return;
    }
    setState({ saving: true, saved: false, error: "" });
    try {
      await save({
        action: "reallocate",
        entryId: shift.id,
        revision: shift.revision,
        workTypeId: queue,
        from,
        through: to,
        operatingDate,
      });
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
    <Panel
      eyebrow={t("allocation.editEyebrow")}
      title={t("allocation.editTitle")}
      description={t("allocation.editBody")}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t("schedule.member")}>
          <select
            className={selectClass}
            value={person}
            onChange={(event) => setPerson(event.target.value)}
          >
            {people.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {`${worker.name}${role(worker.lead)}`}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("allocation.queue")}>
          <select
            className={selectClass}
            value={queue}
            onChange={(event) => setQueue(event.target.value)}
          >
            {queues.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("start")}>
          <Input
            type="time"
            min="09:00"
            max="16:59"
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label={t("end")}>
          <Input
            type="time"
            min="09:01"
            max="17:00"
            value={to}
            onChange={(event) => setTo(event.target.value)}
          />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={state.saving || !person}
          onClick={submit}
        >
          {state.saving ? t("saving") : t("allocation.save")}
        </Button>
        {state.saved && (
          <span className="text-xs text-teal-800">{t("saved")}</span>
        )}
      </div>
      {state.error && (
        <div className="mt-3">
          <Notice error>{state.error}</Notice>
        </div>
      )}
    </Panel>
  );
}

const minuteOf = (value: string, timezone: string) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: timezone,
  }).formatToParts(new Date(value));
  return (
    60 * Number(parts.find(({ type }) => type === "hour")?.value ?? 0) +
    Number(parts.find(({ type }) => type === "minute")?.value ?? 0) -
    540
  );
};

export function AllocationMatrix({ board, operatingDate }: Props) {
  const t = useFrontlineText();
  const rows = useScheduleSegments(board, operatingDate);
  const minutes = (
    segments: (typeof rows)[number]["segments"],
    kinds: string[],
  ) =>
    segments
      .filter((segment) => kinds.includes(segment.kind))
      .reduce((sum, segment) => sum + segment.to - segment.from, 0);
  return (
    <Panel title={t("day.allocationMatrix")}>
      <Table
        headers={[
          t("schedule.person"),
          t("allocation.role"),
          t("allocation.intervals"),
          t("allocation.productionColumn"),
          t("allocation.timeOff"),
          t("allocation.other"),
          t("allocation.total"),
        ]}
        rows={rows.map(({ worker, segments }) => [
          worker.name,
          worker.lead === null
            ? "—"
            : t(worker.lead ? "roleSenior" : "roleOperator"),
          <span key="intervals" className="whitespace-pre-line">
            {segments
              .map(
                (segment) =>
                  `${shiftClock(segment.from)}–${shiftClock(segment.to)} · ${segment.label} · ${segment.status}`,
              )
              .join("\n")}
          </span>,
          t("qa.minutes", {
            minutes: minutes(segments, ["planned", "observed"]),
          }),
          t("qa.minutes", { minutes: minutes(segments, ["leave"]) }),
          t("qa.minutes", { minutes: minutes(segments, ["qa"]) }),
          t("qa.minutes", {
            minutes: segments.reduce(
              (sum, segment) => sum + segment.to - segment.from,
              0,
            ),
          }),
        ])}
      />
      <p className="mt-3 text-xs text-slate-500">
        {t("allocation.matrixNote")}
      </p>
    </Panel>
  );
}
