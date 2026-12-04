"use client";

import { useLocale } from "next-intl";
import { Panel, Table } from "./ui";
import { useFrontlineText, type FrontlineBoard } from "./FrontlineActions";

type Kind = "planned" | "observed" | "qa" | "leave";
type Span = { from: number; to: number };
export type Segment = Span & { kind: Kind; label: string; status: string };

const DAY = 480;
const tones: Record<Kind, string> = {
  planned: "bg-teal-200 text-teal-950",
  observed: "bg-cyan-300 text-cyan-950",
  qa: "bg-violet-200 text-violet-950",
  leave: "bg-amber-100 text-amber-950",
};

/** Remove the covered parts of `spans` from `base`. */
function subtract(base: Span[], spans: Span[]) {
  return spans.reduce<Span[]>(
    (rest, cut) =>
      rest.flatMap((span) =>
        cut.to <= span.from || cut.from >= span.to
          ? [span]
          : [
              ...(cut.from > span.from
                ? [{ from: span.from, to: cut.from }]
                : []),
              ...(cut.to < span.to ? [{ from: cut.to, to: span.to }] : []),
            ],
      ),
    base,
  );
}

/** Per-person day segments in minutes after 09:00, following the prototype. */
export function useScheduleSegments(
  board: FrontlineBoard,
  operatingDate: string,
) {
  const t = useFrontlineText();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: board.timezone,
  });
  const minute = (value: string) => {
    const parts = formatter.formatToParts(new Date(value));
    const at =
      60 * Number(parts.find(({ type }) => type === "hour")?.value ?? 0) +
      Number(parts.find(({ type }) => type === "minute")?.value ?? 0);
    return Math.max(0, Math.min(DAY, at - 540));
  };
  const span = (start: string | null, end: string | null) =>
    start && end ? { from: minute(start), to: minute(end) || DAY } : null;
  const day = board.entries.filter(
    (entry) => entry.operatingDate === operatingDate,
  );
  const shifts = day.filter(
    (entry) => entry.kind === "SHIFT" && entry.status === "PUBLISHED",
  );
  const order = [...new Set(shifts.map((entry) => entry.workerId))];
  const queueName = (id: string | null) =>
    board.queues.find((queue) => queue.id === id)?.name ?? t("scheduled");
  return order.flatMap((workerId) => {
    const worker = board.workers.find(({ id }) => id === workerId);
    if (!worker) return [];
    const leave = day
      .filter(
        (entry) =>
          entry.kind === "LEAVE" &&
          entry.status === "APPROVED" &&
          entry.workerId === workerId,
      )
      .flatMap((entry) => span(entry.startsAt, entry.endsAt) ?? []);
    const time = board.evidence.filter(
      (row) =>
        row.kind === "TIME_ENTRY" &&
        row.workerId === workerId &&
        row.start &&
        row.end,
    );
    const observed = time.flatMap((row) => {
      const window = span(row.start, row.end);
      return window
        ? [{ ...window, productive: row.activity === "PRODUCTIVE" }]
        : [];
    });
    const segments: Segment[] = [
      ...shifts
        .filter((entry) => entry.workerId === workerId)
        .flatMap((entry) => {
          const window = span(entry.startsAt, entry.endsAt);
          return window
            ? subtract([window], [...leave, ...observed]).map((part) => ({
                ...part,
                kind: "planned" as const,
                label: queueName(entry.workTypeId),
                status: t("schedule.planned"),
              }))
            : [];
        }),
      ...leave.map((part) => ({
        ...part,
        kind: "leave" as const,
        label: t("schedule.timeOff"),
        status: t("schedule.approved"),
      })),
      ...observed.map((part) => ({
        from: part.from,
        to: part.to,
        kind: part.productive ? ("observed" as const) : ("qa" as const),
        label: t(part.productive ? "day.recordedWork" : "day.nonProduction"),
        status: t("schedule.recorded"),
      })),
    ].sort((a, b) => a.from - b.from);
    return [{ worker, segments }];
  });
}

export const shiftClock = (value: number) => {
  const total = 540 + value;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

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
                  {["09:00", "11:00", "13:00", "15:00", "17:00"].map(
                    (label) => (
                      <span key={label}>{label}</span>
                    ),
                  )}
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
                          left: `${(segment.from * 100) / DAY}%`,
                          width: `${((segment.to - segment.from) * 100) / DAY}%`,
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
