"use client";

import { useLocale } from "next-intl";
import { Panel, Table } from "./ui";
import { useFrontlineText, type FrontlineBoard } from "./FrontlineActions";

import {
  partitionSchedule,
  scheduleClock,
  scheduleSpan,
  type ScheduleBlock,
} from "@/lib/pulse/frontline/schedule";

type Kind = ScheduleBlock["kind"];
export type Segment = ScheduleBlock & { label: string; status: string };

const tones: Record<Kind, string> = {
  planned: "bg-teal-200 text-teal-950",
  observed: "bg-cyan-300 text-cyan-950",
  qa: "bg-violet-200 text-violet-950",
  leave: "bg-amber-100 text-amber-950",
};

export function useScheduleSegments(
  board: FrontlineBoard,
  operatingDate: string,
) {
  const t = useFrontlineText();
  const blocks = new Map<string, ScheduleBlock[]>();
  function add(
    worker: string | null,
    start: string | null,
    end: string | null,
    kind: Kind,
    label?: string,
  ) {
    const span = scheduleSpan(start, end);
    if (!span || !worker) return;
    const rows = blocks.get(worker) ?? [];
    rows.push({ ...span, kind, label });
    blocks.set(worker, rows);
  }
  const queueNames = new Map(
    board.queues.map((queue) => [queue.id, queue.name]),
  );
  for (const entry of board.entries) {
    if (
      entry.kind === "SHIFT" &&
      entry.status === "PUBLISHED" &&
      entry.operatingDate === operatingDate
    ) {
      add(
        entry.workerId,
        entry.startsAt,
        entry.endsAt,
        "planned",
        queueNames.get(entry.workTypeId ?? "") ?? t("scheduled"),
      );
    } else if (entry.kind === "LEAVE" && entry.status === "APPROVED") {
      add(entry.workerId, entry.startsAt, entry.endsAt, "leave");
    }
  }
  for (const row of board.evidence)
    if (row.kind === "TIME_ENTRY")
      add(
        row.workerId,
        row.start,
        row.end,
        row.activity === "PRODUCTIVE" ? "observed" : "qa",
      );

  const labels = {
    planned: t("scheduled"),
    leave: t("schedule.timeOff"),
    observed: t("day.recordedWork"),
    qa: t("day.nonProduction"),
  };
  const statuses = {
    planned: t("schedule.planned"),
    leave: t("schedule.approved"),
    observed: t("schedule.recorded"),
    qa: t("schedule.recorded"),
  };
  const workers = new Map(board.workers.map((worker) => [worker.id, worker]));
  return Array.from(blocks).flatMap(([id, rows]) => {
    const worker = workers.get(id);
    if (!worker) return [];
    const segments: Segment[] = partitionSchedule(rows).map((part) => ({
      ...part,
      label: part.label ?? labels[part.kind],
      status: statuses[part.kind],
    }));
    return segments.length ? [{ worker, segments }] : [];
  });
}

export function ShiftTimeline({
  board,
  operatingDate,
}: {
  board: FrontlineBoard;
  operatingDate: string;
}) {
  const t = useFrontlineText(),
    locale = useLocale();
  const rows = useScheduleSegments(board, operatingDate);
  const shiftClock = scheduleClock(board.timezone, operatingDate);
  const start = Math.min(...rows.map((row) => row.segments[0]!.from));
  const end = Math.max(...rows.map((row) => row.segments.at(-1)!.to));
  const duration = end - start;
  const personal = board.role === "OPERATOR";
  const date = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${operatingDate}T00:00:00Z`));
  const role = (lead: boolean | null) =>
    lead === null ? "" : t(lead ? "roleSenior" : "roleOperator");
  return (
    <Panel
      eyebrow={t(personal ? "schedule.yourEyebrow" : "schedule.teamEyebrow")}
      title={t(personal ? "day.atAGlance" : "day.teamAllocation")}
      action={
        <span className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
          {t("schedule.badge", { date })}
        </span>
      }
    >
      {rows.length === 0 ? (
        <p className="text-xs text-slate-600">{t("scheduleEmpty")}</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <div className="min-w-[40rem] space-y-2">
              <div className="grid grid-cols-[11rem_1fr] gap-4 border-b border-slate-200 pb-1 text-xs text-slate-500">
                <span>{t("schedule.member")}</span>
                <div className="flex justify-between tabular-nums">
                  {[0, 1, 2, 3, 4].map((index) => (
                    <span key={index}>
                      {shiftClock(start + (duration * index) / 4)}
                    </span>
                  ))}
                </div>
              </div>
              {rows.map(({ worker, segments }) => (
                <div
                  key={worker.id}
                  className="grid grid-cols-[11rem_1fr] items-center gap-4"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-slate-900 text-[10px] font-semibold text-white">
                      {worker.name
                        .split(" ")
                        .map((part) => part[0])
                        .join("")}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate text-xs">
                        {worker.name}
                      </strong>
                      <small className="block text-[11px] text-slate-500">
                        {role(worker.lead)}
                      </small>
                    </div>
                  </div>
                  <div className="relative h-11 rounded-md bg-slate-100">
                    {segments.map((segment, index) => (
                      <div
                        key={index}
                        title={`${segment.label} · ${shiftClock(segment.from)}–${shiftClock(segment.to)} · ${segment.status}`}
                        style={{
                          left: `${((segment.from - start) * 100) / duration}%`,
                          width: `${((segment.to - segment.from) * 100) / duration}%`,
                        }}
                        className={`absolute inset-y-0.5 overflow-hidden rounded px-2 py-0.5 text-[11px] leading-tight ${tones[segment.kind]}`}
                      >
                        <span className="block truncate font-semibold">
                          {segment.label}
                        </span>
                        <small className="block truncate">
                          {`${shiftClock(segment.from)}–${shiftClock(segment.to)} · ${segment.status}`}
                        </small>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
            {(["planned", "observed", "qa", "leave"] as const).map((kind) => (
              <span key={kind} className="inline-flex items-center gap-1.5">
                <i className={`inline-block size-3 rounded ${tones[kind]}`} />
                {t(`schedule.legend.${kind}`)}
              </span>
            ))}
          </div>
          <details className="mt-3 text-xs">
            <summary className="cursor-pointer text-teal-800">
              {t("schedule.asTable")}
            </summary>
            <div className="mt-2">
              <Table
                headers={[
                  t("schedule.person"),
                  t("schedule.time"),
                  t("schedule.activity"),
                  t("status"),
                ]}
                rows={rows.flatMap(({ worker, segments }) =>
                  segments.map((segment) => [
                    worker.name,
                    `${shiftClock(segment.from)}–${shiftClock(segment.to)}`,
                    segment.label,
                    segment.status,
                  ]),
                )}
              />
            </div>
          </details>
        </>
      )}
    </Panel>
  );
}
