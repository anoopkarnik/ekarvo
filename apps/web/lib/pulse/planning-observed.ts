import db from "@workspace/database/client";
import { pulsePrototype } from "@workspace/database/pulse-prototype";
import { currentRunSource } from "./frontline/scope";
import { data, periodBounds } from "./metrics";
import { addPlanningDays, planningMonday } from "./planning-model";
import { referenceAccount } from "./planning-reference";
import { planningRun, type PlanningAccess } from "./planning-scope";
import { reportingDate } from "./workspace-features";

type ObservedSource = "CLOSED_WEEK" | "CONNECTED_SHIFT" | "RECORDED_TIME";
type Observation = {
  source: ObservedSource;
  date: string;
  contributors: string[];
  workedHours: number;
  productionHours: number;
  supportHours: number;
};

export async function forecastObserved(
  access: PlanningAccess,
  through: string,
) {
  const from = addPlanningDays(through, -365);
  const { timezone } = access.bpo;
  const bounds = periodBounds(from, through, timezone);
  const records = await db.pulseRecord.findMany({
    where: {
      ...access.where,
      ...currentRunSource(planningRun(access)),
      kind: "TIME_ENTRY",
      occurredAt: { gte: bounds.start, lt: bounds.end },
    },
    select: {
      id: true,
      kind: true,
      teamId: true,
      workerId: true,
      source: true,
      occurredAt: true,
      payload: true,
    },
  });
  const observations: Observation[] = [];
  for (const record of records) {
    const payload = data(record);
    const hours = Number(payload.hours);
    const date = reportingDate(record.occurredAt, timezone);
    if (!Number.isFinite(hours) || hours < 0 || !isWeekday(date)) continue;
    const activity = String(
      payload.sourceActivity ?? payload.category,
    ).toLowerCase();
    const productive = ["production", "productive"].includes(activity);
    observations.push({
      source:
        record.source.startsWith("pulse-frontline:") ||
        record.source.startsWith("pulse-prototype:")
          ? "CONNECTED_SHIFT"
          : "RECORDED_TIME",
      date,
      contributors: productive && record.workerId ? [record.workerId] : [],
      workedHours: ["leave", "break"].includes(activity) ? 0 : hours,
      productionHours: productive ? hours : 0,
      supportHours: ["qa", "support", "training", "coaching"].includes(activity)
        ? hours
        : 0,
    });
  }
  const reference = referenceAccount(access);
  if (reference && !access.grant.teamIds.length) {
    for (const item of pulsePrototype.referenceObservations) {
      if (item.account !== reference.id) continue;
      const days: string[] = [];
      for (
        let day = item.from;
        day <= item.through;
        day = addPlanningDays(day, 1)
      )
        if (isWeekday(day)) days.push(day);
      for (const date of days) {
        if (date < from || date > through) continue;
        observations.push({
          date,
          source: item.source as ObservedSource,
          contributors: item.contributors,
          workedHours: item.workedHours / days.length,
          productionHours: item.productionHours / days.length,
          supportHours: item.supportHours / days.length,
        });
      }
    }
  }
  return observations;
}

function isWeekday(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return weekday !== 0 && weekday !== 6;
}

export function summarizeObserved(
  rows: Observation[],
  grain: "WEEK" | "MONTH",
) {
  const groups = new Map<
    string,
    {
      period: string;
      source: ObservedSource;
      dates: Set<string>;
      contributors: Set<string>;
      workedHours: number;
      productionHours: number;
      supportHours: number;
    }
  >();
  for (const row of rows) {
    const period =
      grain === "WEEK" ? planningMonday(row.date) : row.date.slice(0, 7);
    const key = `${row.source}:${period}`;
    if (!groups.has(key))
      groups.set(key, {
        period,
        source: row.source,
        dates: new Set(),
        contributors: new Set(),
        workedHours: 0,
        productionHours: 0,
        supportHours: 0,
      });
    const group = groups.get(key)!;
    group.dates.add(row.date);
    for (const person of row.contributors) group.contributors.add(person);
    group.workedHours += row.workedHours;
    group.productionHours += row.productionHours;
    group.supportHours += row.supportHours;
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        a.source.localeCompare(b.source) || a.period.localeCompare(b.period),
    )
    .map(({ dates, contributors, ...group }) => ({
      ...group,
      coveredDays: dates.size,
      contributorCount: contributors.size,
      workedFte: group.workedHours / (dates.size * 8),
      productionFte: group.productionHours / (dates.size * 8),
    }));
}
