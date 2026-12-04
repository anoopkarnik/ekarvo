/**
 * Weekly onboarding capacity for the launch register (prototype
 * `launchCohortWeeks`). Each planned starter contributes a full 8-hour paid
 * weekday from their target start; classroom time is training, supervised
 * nesting counts at 50%, and background verification adds nothing yet. Dated
 * site closures reduce usable hours but not paid hours.
 * Qualified (live) hours need an allocated, assessed starter, which the demo
 * roster does not record, so they stay at zero here as in the prototype.
 */
export type RegisterStage =
  | "Background Verification"
  | "Classroom Training"
  | "Supervised Nesting"
  | "Live Certified";
export type RegisterStarter = {
  queue: string;
  cohort: string;
  stage: RegisterStage;
  targetStart: string;
};

const weekdays = (monday: string) =>
  Array.from({ length: 5 }, (_, index) => {
    const date = new Date(`${monday}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });

export type RegisterClosure = { date: string; from: number; to: number };

export function cohortWeeks(
  starters: RegisterStarter[],
  weeks: string[],
  closures: readonly RegisterClosure[] = [],
) {
  const rows = new Map<
    string,
    {
      week: string;
      queue: string;
      cohort: string;
      paidHours: number;
      trainingHours: number;
      supervisedHours: number;
      qualifiedHours: number;
    }
  >();
  for (const week of weeks)
    for (const starter of starters) {
      const key = JSON.stringify([week, starter.queue, starter.cohort]);
      const row = rows.get(key) ?? {
        week,
        queue: starter.queue,
        cohort: starter.cohort,
        paidHours: 0,
        trainingHours: 0,
        supervisedHours: 0,
        qualifiedHours: 0,
      };
      for (const day of weekdays(week)) {
        if (
          day < starter.targetStart ||
          starter.stage === "Background Verification"
        )
          continue;
        // Paid time is the full shift; a dated closure removes usable hours.
        row.paidHours += 8;
        const closed = closures
          .filter((closure) => closure.date === day)
          .reduce(
            (sum, closure) =>
              sum +
              Math.max(
                0,
                Math.min(480, closure.to) - Math.max(0, closure.from),
              ),
            0,
          );
        const hours = Math.max(0, 480 - closed) / 60;
        if (starter.stage === "Classroom Training") row.trainingHours += hours;
        if (starter.stage === "Supervised Nesting")
          row.supervisedHours += hours * 0.5;
      }
      rows.set(key, row);
    }
  return [...rows.values()];
}
