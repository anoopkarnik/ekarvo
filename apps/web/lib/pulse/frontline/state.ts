import {
  calculateMetrics,
  periodBounds,
  ratio,
  type Period,
  type RawRecord,
  type WorkStandard,
} from "../metrics";

const operationsPages = [
  "operations-desk",
  "whole-day-allocations",
  "work-queues",
  "work-coaching",
  "leave-availability",
  "team-performance",
  "quality-coaching",
  "onboarding-tracker",
  "skills-readiness",
] as const;
const seniorPages = [
  "team-day-board",
  "forecast-review",
  "queue-assignments",
  "qa-desk",
  "team-requests",
  "work-coaching",
  "onboarding-tracker",
] as const;
const operatorPages = [
  "my-day",
  "assigned-work",
  "my-quality",
  "my-development",
  "my-requests",
] as const;

/** Read-only board views for leadership (no frontline actions). */
const leadershipPages = ["skills-readiness", "contract-margin"] as const;

export const frontlinePages = [
  ...operationsPages,
  ...leadershipPages,
  ...seniorPages,
  ...operatorPages,
] as const;
export type FrontlinePage = (typeof frontlinePages)[number];

type Grant = {
  role: string;
  workerId?: string | null;
  teamIds: readonly string[];
};
type ScopedEntry = { teamId: string; workerId?: string | null };
export const isOperationalLead = (role: string) => role === "OPS_MANAGER";
export const managesTeam = (role: string) =>
  isOperationalLead(role) || role === "TEAM_LEAD";

export function frontlinePageAllowed(page: string, role: string) {
  if (role === "COO_EXECUTIVE")
    return (leadershipPages as readonly string[]).includes(page);
  const pages: readonly string[] =
    role === "OPERATOR"
      ? operatorPages
      : role === "TEAM_LEAD"
        ? seniorPages
        : isOperationalLead(role)
          ? operationsPages
          : [];
  return pages.includes(page);
}

export function entryInScope(entry: ScopedEntry, grant: Grant) {
  if (grant.role === "OPERATOR")
    return Boolean(grant.workerId && grant.workerId === entry.workerId);
  if (grant.role === "TEAM_LEAD") return grant.teamIds.includes(entry.teamId);
  return isOperationalLead(grant.role);
}

type EntryState = ScopedEntry & { kind: string; status: string };
const WORK_MANAGER_TRANSITIONS: Record<string, Record<string, string>> = {
  assign: { QUEUED: "ASSIGNED", REWORK: "ASSIGNED", ASSIGNED: "ASSIGNED" },
  pass: { AWAITING_QA: "CLOSED" },
  fail: { AWAITING_QA: "REWORK" },
  requeue: { ESCALATED: "QUEUED" },
};
const WORK_OWNER_TRANSITIONS: Record<string, Record<string, string>> = {
  start: { ASSIGNED: "IN_PROGRESS" },
  complete: { IN_PROGRESS: "AWAITING_QA" },
  escalate: { ASSIGNED: "ESCALATED", IN_PROGRESS: "ESCALATED" },
};
export function entryTransition(
  entry: EntryState,
  action: string,
  grant: Grant,
): string | undefined {
  if (!entryInScope(entry, grant)) return;
  const manager = managesTeam(grant.role);
  switch (entry.kind) {
    case "WORK": {
      const transitions = manager
        ? WORK_MANAGER_TRANSITIONS
        : WORK_OWNER_TRANSITIONS;
      return transitions[action]?.[entry.status];
    }
    case "LEAVE":
      if (entry.status !== "PENDING") return;
      if (action === "withdraw" && grant.role === "OPERATOR")
        return "WITHDRAWN";
      if (manager && action === "approve") return "APPROVED";
      if (manager && action === "reject") return "REJECTED";
      return;
    case "INTAKE":
      if (
        grant.role === "OPERATOR" &&
        action === "recordIntake" &&
        ["DRAFT", "RETURNED"].includes(entry.status)
      )
        return "PENDING";
      if (!manager || entry.status !== "PENDING") return;
      if (action === "approveIntake") return "APPROVED";
      if (action === "returnIntake") return "RETURNED";
      return;
    case "SHIFT":
      if (!isOperationalLead(grant.role)) return;
      if (entry.status === "DRAFT" && action === "publish") return "PUBLISHED";
      if (entry.status === "PUBLISHED" && action === "reallocate")
        return "REPLACED";
      return;
    case "HANDOVER":
      return manager && entry.status === "OPEN" && action === "acknowledge"
        ? "ACKNOWLEDGED"
        : undefined;
    case "COACHING":
      if (!manager) return;
      if (entry.status === "PLANNED" && action === "recordSession")
        return "AWAITING_FOLLOWUP";
      if (entry.status === "AWAITING_FOLLOWUP" && action === "resolveCoaching")
        return "COMPLETED";
      return;
    case "CHALLENGE":
      if (!isOperationalLead(grant.role) || entry.status !== "OPEN") return;
      if (action === "acceptChallenge") return "ACCEPTED";
      if (action === "rejectChallenge") return "REJECTED";
      return;
    case "LESSON":
      if (action === "completeLesson")
        return grant.role === "OPERATOR" && entry.status === "PUBLISHED"
          ? "COMPLETED"
          : undefined;
      if (!manager) return;
      if (action === "approveLesson" && entry.status === "DRAFT")
        return "PUBLISHED";
      if (
        action === "withdrawLesson" &&
        ["DRAFT", "PUBLISHED"].includes(entry.status)
      )
        return "WITHDRAWN";
      return;
    case "CANDIDATE":
      if (!manager) return;
      if (action === "updateCandidate")
        return entry.status === "READY" ? undefined : entry.status;
      if (entry.status === "SCREENING" && action === "progress")
        return "TRAINING";
      if (entry.status === "TRAINING" && action === "clear") return "CLEARED";
      if (
        entry.status === "CLEARED" &&
        action === "activate" &&
        isOperationalLead(grant.role)
      )
        return "READY";
      return;
  }
}

export function intakeTotals(
  receipts: readonly { status: string; details: unknown }[],
) {
  let approvedUnits = 0;
  let unresolved = 0;
  for (const receipt of receipts) {
    if (receipt.status === "APPROVED") {
      const units = Number(
        (receipt.details as { units?: number } | null)?.units,
      );
      if (Number.isSafeInteger(units) && units > 0) approvedUnits += units;
    } else if (["DRAFT", "PENDING", "RETURNED"].includes(receipt.status)) {
      unresolved++;
    }
  }
  return { approvedUnits, unresolved };
}

type Window = { start: Date; end: Date };
export const overlaps = (a: Window, b: Window) =>
  a.start < b.end && b.start < a.end;

const clockParts = (hours: string) => {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hours))
    throw new Error("Enter a time between 00:00 and 23:59.");
  const [h, m] = hours.split(":").map(Number);
  return { hour: h!, minute: m! };
};
export function shiftWindow(
  date: string,
  from: string,
  through: string,
  timezone: string,
) {
  const day = periodBounds(date, date, timezone);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const toInstant = (value: string) => {
    if (value === "24:00") return day.end;
    const { hour, minute } = clockParts(value);
    const local = Date.parse(`${date}T${value}:00Z`);
    let utc = +day.start + (hour * 60 + minute) * 60_000;
    for (let i = 0; i < 4; i++) {
      const part = Object.fromEntries(
        formatter
          .formatToParts(new Date(utc))
          .map(({ type, value }) => [type, value]),
      );
      const actual = Date.parse(
        `${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}:00Z`,
      );
      if (actual === local) return new Date(utc);
      utc += local - actual;
    }
    throw new Error("This time is unavailable in the account's timezone.");
  };
  const start = toInstant(from),
    end = toInstant(through);
  if (start >= end || from === "24:00")
    throw new Error("End time must be after start time.");
  return { start, end };
}

export function frontlineMetrics(
  records: RawRecord[],
  standards: WorkStandard[],
  period: Period,
) {
  const metrics = calculateMetrics(records, standards, period);
  return {
    arrivals: metrics.arrivals,
    openingBacklog: metrics.openingBacklog,
    workCompleted: metrics.completions,
    backlog: metrics.backlog,
    sla: metrics.slaPct,
    qaPass: metrics.qaDefectPct === null ? null : 100 - metrics.qaDefectPct,
    utilization: ratio(metrics.productiveHours, metrics.paidHours),
    paidHours: metrics.paidHours,
    productiveHours: metrics.productiveHours,
    audited: metrics.audited,
    defects: metrics.defects,
  };
}
