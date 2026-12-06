const DAY_MS = 86_400_000;

/** Shifts an ISO calendar date (`YYYY-MM-DD`) by a signed number of days. */
export function addPlanningDays(day: string, offset: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Validates whether a string is a canonical `YYYY-MM-DD` UTC calendar date. */
export function isPlanningDate(day: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(`${day}T00:00:00Z`)) &&
    addPlanningDays(day, 0) === day
  );
}

/** Returns the Monday (`YYYY-MM-DD`) of the UTC week containing `day`. */
export function planningMonday(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addPlanningDays(day, -((weekday + 6) % 7));
}

/** Returns the five weekday dates (`Mon..Fri`) for a Monday `week` key. */
export const planningWeekdays = (week: string): string[] =>
  Array.from({ length: 5 }, (_, index) => addPlanningDays(week, index));
