import { isPlanningDate } from "./planning-dates";

export type DeadlinePolicy =
  | {
      kind: "relative";
      amount: number;
      unit: "minutes" | "hours" | "days";
      clock: "elapsed" | "business";
    }
  | { kind: "absolute"; dueAt: string }
  | {
      kind: "recurring";
      cadence: "daily" | "weekly";
      weekday?: number;
      cutoffTime: string;
      timezone?: string;
    }
  | { kind: "none" };

export type ResolvedDeadline =
  | { kind: "known"; dueAt: string }
  | { kind: "none" }
  | { kind: "unresolved"; reason: string };

export type ServiceCalendar = {
  timezone: string;
  /** Weekdays use Sunday = 0. Times are wall times in this calendar's time zone. */
  weeklyWindows: readonly { weekday: number; start: string; end: string }[];
  /** Each closure is a local calendar date, including the tail of an overnight window. */
  closures?: readonly string[];
  /** Contracted productive minutes represented by one business day. */
  businessDayMinutes?: number;
};

type Window = { start: number; end: number };

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const MAX_CALENDAR_DAYS = 366 * 10;
const ISO_INSTANT =
  /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

export function parseOperatingInstant(value: string): number | undefined {
  const date = ISO_INSTANT.exec(value)?.[1];
  if (!date || date.startsWith("0000") || !isPlanningDate(date))
    return undefined;
  const instant = Date.parse(value);
  return Number.isFinite(instant) ? instant : undefined;
}

function result(instant: number): ResolvedDeadline {
  const date = new Date(instant);
  if (
    !Number.isFinite(+date) ||
    date.getUTCFullYear() < 1 ||
    date.getUTCFullYear() > 9999
  ) {
    return {
      kind: "unresolved",
      reason: "Deadline is outside the supported date range.",
    };
  }
  return { kind: "known", dueAt: date.toISOString() };
}

function clockMinute(value: string, allowMidnight = false) {
  if (allowMidnight && value === "24:00") return 1440;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) throw new Error("Use an operating time from 00:00 to 23:59.");
  return Number(match[1]) * 60 + Number(match[2]);
}

function civilFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("en-CA-u-ca-iso8601", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
}

function civilTime(format: Intl.DateTimeFormat, instant: number) {
  const parts = Object.fromEntries(
    format.formatToParts(instant).map(({ type, value }) => [type, value]),
  );
  return Date.parse(
    `${parts.year?.padStart(4, "0")}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`,
  );
}

type OffsetWindow = Window & { offset: number };

function offsetWindows(
  format: Intl.DateTimeFormat,
  utcStart: number,
  utcEnd: number,
) {
  const offsetAt = (instant: number) => civilTime(format, instant) - instant;
  const windows: OffsetWindow[] = [];
  let start = utcStart;
  let offset = offsetAt(start);
  for (let probe = start; probe < utcEnd; ) {
    const next = Math.min(utcEnd, probe + 6 * 60 * MINUTE);
    const nextOffset = offsetAt(next);
    if (nextOffset !== offset) {
      // IANA transitions occur at integral seconds. Find the transition between probes.
      let left = probe / 1000;
      let right = next / 1000;
      while (right - left > 1) {
        const middle = Math.floor((left + right) / 2);
        if (offsetAt(middle * 1000) === offset) left = middle;
        else right = middle;
      }
      const transition = right * 1000;
      windows.push({ start, end: transition, offset });
      start = transition;
      offset = nextOffset;
    }
    probe = next;
  }
  windows.push({ start, end: utcEnd, offset });
  return windows;
}

function projectCivilWindow(
  { start, end, offset }: OffsetWindow,
  window: Window,
) {
  const overlapStart = Math.max(start, window.start - offset);
  const overlapEnd = Math.min(end, window.end - offset);
  return overlapStart < overlapEnd
    ? [{ start: overlapStart, end: overlapEnd }]
    : [];
}

function civilMidnight(date: string) {
  if (!isPlanningDate(date) || date.startsWith("0000"))
    throw new Error("An operating date must be a valid calendar date.");
  return Date.parse(`${date}T00:00:00Z`);
}

/**
 * Convert an effective-dated workforce shift to a continuous span. A repeated
 * start uses the first occurrence, a repeated end uses the last occurrence,
 * and nonexistent wall minutes contribute no availability.
 */
export function localOperatingWindow(
  date: string,
  from: string,
  to: string,
  timezone: string,
): Window {
  const midnight = civilMidnight(date);
  const startMinute = clockMinute(from);
  const endMinute = clockMinute(to, true);
  if (startMinute === endMinute)
    throw new Error("The operating window must have a nonzero duration.");
  const start = midnight + startMinute * MINUTE;
  const end =
    midnight + endMinute * MINUTE + (endMinute < startMinute ? DAY : 0);
  // A UTC day of padding on each side covers IANA offsets and date-line shifts.
  const spans = offsetWindows(
    civilFormatter(timezone),
    start - DAY,
    end + DAY,
  ).flatMap((offset) => projectCivilWindow(offset, { start, end }));
  const first = spans[0];
  const last = spans.at(-1);
  if (!first || !last)
    throw new Error(
      "This operating window does not exist in the selected time zone.",
    );
  return { start: first.start, end: last.end };
}

function normalizeCalendar(calendar: ServiceCalendar) {
  const format = civilFormatter(calendar.timezone);
  const closures = new Set(calendar.closures);
  if (
    [...closures].some(
      (date) => !isPlanningDate(date) || date.startsWith("0000"),
    )
  )
    throw new Error("Service-calendar closures must be valid local dates.");
  const weeklyWindows: Window[][] = Array.from({ length: 7 }, () => []);
  for (const { weekday, start, end } of calendar.weeklyWindows) {
    const startMinute = clockMinute(start);
    const endMinute = clockMinute(end, true);
    if (
      !Number.isInteger(weekday) ||
      weekday < 0 ||
      weekday > 6 ||
      startMinute === endMinute
    )
      throw new Error(
        "Service-calendar windows require a weekday and a nonzero duration.",
      );
    if (endMinute > startMinute) {
      weeklyWindows[weekday]!.push({ start: startMinute, end: endMinute });
    } else {
      weeklyWindows[weekday]!.push({ start: startMinute, end: 1440 });
      if (endMinute > 0)
        weeklyWindows[(weekday + 1) % 7]!.push({ start: 0, end: endMinute });
    }
  }
  if (weeklyWindows.every((windows) => windows.length === 0))
    throw new Error("The service calendar has no business windows.");
  return { format, closures, weeklyWindows };
}

function businessDueAt(
  arrival: number,
  duration: number,
  calendar: ServiceCalendar,
) {
  const { format, closures, weeklyWindows } = normalizeCalendar(calendar);
  const firstUtcDay = Math.floor(arrival / DAY) * DAY;
  let remaining = duration;
  let coveredThrough = arrival;
  for (let day = 0; day < MAX_CALENDAR_DAYS; day++) {
    const utcDay = firstUtcDay + day * DAY;
    const spans: Window[] = [];
    // Iterate in UTC order so a fold across local midnight can revisit the previous
    // weekday's schedule without skipping or replaying any elapsed minute.
    for (const window of offsetWindows(format, utcDay, utcDay + DAY)) {
      const firstLocalDay =
        Math.floor((window.start + window.offset) / DAY) * DAY;
      const lastLocalInstant = window.end + window.offset - 1;
      for (
        let localDay = firstLocalDay;
        localDay <= lastLocalInstant;
        localDay += DAY
      ) {
        const localDate = new Date(localDay);
        if (closures.has(localDate.toISOString().slice(0, 10))) continue;
        for (const { start, end } of weeklyWindows[localDate.getUTCDay()]!) {
          spans.push(
            ...projectCivilWindow(window, {
              start: localDay + start * MINUTE,
              end: localDay + end * MINUTE,
            }),
          );
        }
      }
    }
    spans.sort((a, b) => a.start - b.start || a.end - b.end);
    for (const span of spans) {
      const start = Math.max(coveredThrough, span.start);
      if (span.end <= start) continue;
      const available = span.end - start;
      if (available >= remaining) return start + remaining;
      remaining -= available;
      coveredThrough = span.end;
    }
  }
  throw new Error(
    "The service calendar cannot accrue the required time within ten years.",
  );
}

function recurringDueAt(
  arrival: number,
  policy: Extract<DeadlinePolicy, { kind: "recurring" }>,
  calendar?: ServiceCalendar,
) {
  const timezone = policy.timezone ?? calendar?.timezone;
  if (!timezone) {
    throw new Error("A service calendar or time zone is required for recurring cutoffs.");
  }
  const cutoffMinute = clockMinute(policy.cutoffTime);
  if (
    policy.cadence === "weekly" &&
    (!Number.isInteger(policy.weekday) ||
      policy.weekday! < 0 ||
      policy.weekday! > 6)
  ) {
    throw new Error("Weekly recurring cutoffs require a weekday from 0 to 6.");
  }
  const format = civilFormatter(timezone);
  const closures = new Set(calendar?.closures ?? []);
  for (const date of closures) {
    if (!isPlanningDate(date) || date.startsWith("0000")) {
      throw new Error("Service-calendar closures must be valid local dates.");
    }
  }
  // The cutoff weekday belongs to the contract zone. A closure belongs to
  // the service calendar, which can observe another date at the same instant.
  const closureFormat =
    calendar && closures.size ? civilFormatter(calendar.timezone) : undefined;
  const arrivalCivil = civilTime(format, arrival);
  const firstLocalDay = Math.floor(arrivalCivil / DAY) * DAY - DAY;
  for (let dayOffset = 0; dayOffset < MAX_CALENDAR_DAYS; dayOffset++) {
    const localDay = firstLocalDay + dayOffset * DAY;
    const localDate = new Date(localDay);
    if (
      policy.cadence === "weekly" &&
      localDate.getUTCDay() !== policy.weekday
    ) {
      continue;
    }
    const targetCivil = localDay + cutoffMinute * MINUTE;
    const spans = offsetWindows(
      format,
      localDay - DAY,
      localDay + 2 * DAY,
    ).flatMap((offset) =>
      projectCivilWindow(offset, {
        start: targetCivil,
        end: targetCivil + MINUTE,
      }),
    );
    const match = spans.find(({ start }) => {
      if (start < arrival) return false;
      if (!closureFormat) return true;
      const date = new Date(civilTime(closureFormat, start));
      return !closures.has(date.toISOString().slice(0, 10));
    });
    if (match) return match.start;
  }
  throw new Error("No recurring cutoff found within the supported horizon.");
}

export function resolveDeadline(
  policy: DeadlinePolicy | undefined,
  arrivedAt: string,
  calendar?: ServiceCalendar,
): ResolvedDeadline {
  if (!policy)
    return {
      kind: "unresolved",
      reason: "No service commitment policy is available.",
    };
  if (policy.kind === "none") return { kind: "none" };
  if (policy.kind === "absolute") {
    const instant = parseOperatingInstant(policy.dueAt);
    return instant === undefined
      ? {
          kind: "unresolved",
          reason: "Absolute deadline requires a valid date, time, and offset.",
        }
      : result(instant);
  }
  if (policy.kind === "recurring") {
    const arrival = parseOperatingInstant(arrivedAt);
    if (arrival === undefined)
      return {
        kind: "unresolved",
        reason: "Recurring cutoff requires a valid arrival instant.",
      };
    try {
      return result(recurringDueAt(arrival, policy, calendar));
    } catch (error) {
      return {
        kind: "unresolved",
        reason:
          error instanceof Error
            ? error.message
            : "The recurring cutoff policy is invalid.",
      };
    }
  }

  const arrival = parseOperatingInstant(arrivedAt);
  if (arrival === undefined)
    return {
      kind: "unresolved",
      reason: "Relative deadline requires a valid arrival instant.",
    };
  if (policy.clock === "business" && !calendar)
    return {
      kind: "unresolved",
      reason: "A service calendar is required for business time.",
    };
  const dayMinutes =
    policy.clock === "business" ? calendar?.businessDayMinutes : 1440;
  const unitMinutes = { minutes: 1, hours: 60, days: dayMinutes }[policy.unit];
  if (!unitMinutes || !Number.isFinite(unitMinutes) || unitMinutes <= 0)
    return {
      kind: "unresolved",
      reason: "The service calendar must define business-day minutes.",
    };
  const duration = policy.amount * unitMinutes * MINUTE;
  if (!Number.isSafeInteger(duration) || duration <= 0)
    return {
      kind: "unresolved",
      reason: "Relative deadline requires a supported positive duration.",
    };
  try {
    return result(
      calendar && policy.clock === "business"
        ? businessDueAt(arrival, duration, calendar)
        : arrival + duration,
    );
  } catch (error) {
    return {
      kind: "unresolved",
      reason:
        error instanceof Error
          ? error.message
          : "The service calendar is invalid.",
    };
  }
}
