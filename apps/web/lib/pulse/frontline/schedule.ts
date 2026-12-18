import { localOperatingWindow } from "../operating-deadlines";
import { addPlanningDays } from "../planning-dates";

const minute = 60_000;
const precedence = ["leave", "qa", "observed", "planned"] as const;
export type ScheduleBlock = {
  from: number;
  to: number;
  kind: (typeof precedence)[number];
  label?: string;
};

/** Elapsed minutes on the UTC timeline keep overnight and DST shifts intact. */
export function scheduleSpan(start: string | null, end: string | null) {
  if (!start || !end) return null;
  const from = Date.parse(start) / minute;
  const to = Date.parse(end) / minute;
  return from < to ? { from, to } : null;
}

/** Each scheduled minute belongs to one category, even with overlapping imports. */
export function partitionSchedule(blocks: readonly ScheduleBlock[]) {
  const points = [
    ...new Set(blocks.flatMap(({ from, to }) => [from, to])),
  ].sort((a, b) => a - b);
  const segments: ScheduleBlock[] = [];
  for (const [index, from] of points.entries()) {
    const to = points[index + 1];
    if (to === undefined) break;
    const active = blocks.filter(
      (block) => block.from <= from && block.to >= to,
    );
    if (!active.some((block) => block.kind === "planned")) continue;
    const top = active.sort(
      (a, b) => precedence.indexOf(a.kind) - precedence.indexOf(b.kind),
    )[0]!;
    const last = segments.at(-1);
    if (
      last &&
      last.to === from &&
      last.kind === top.kind &&
      last.label === top.label
    ) {
      last.to = to;
    } else {
      segments.push({ ...top, from, to });
    }
  }
  return segments;
}

export function scheduleClock(timezone: string, day: string) {
  const format = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (value: number) => {
    const parts = Object.fromEntries(
      format
        .formatToParts(Math.round(value) * minute)
        .map(({ type, value }) => [type, value]),
    );
    const date = `${parts.year}-${parts.month}-${parts.day}`;
    return `${parts.hour}:${parts.minute}${date > day ? " (+1)" : ""}`;
  };
}

/** An overnight shift keeps its original operating date after the midnight split. */
export function allocationWindow(
  block: { start: Date; end: Date },
  day: string,
  from: string,
  through: string,
  timezone: string,
) {
  for (const offset of [0, 1]) {
    try {
      const span = localOperatingWindow(
        addPlanningDays(day, offset),
        from,
        through,
        timezone,
      );
      if (span.start >= +block.start && span.end <= +block.end)
        return { start: new Date(span.start), end: new Date(span.end) };
    } catch {
      // Invalid or nonexistent civil times cannot select this block.
    }
  }
  return null;
}
