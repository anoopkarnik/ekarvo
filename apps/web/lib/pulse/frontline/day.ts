type Window = { start: Date; end: Date };
type Shift = Window & { rate: number | null };
type Output = { status: string; units: number };

const minute = 60_000;

export function buildShiftPacing({
  bounds,
  shifts,
  unavailable,
  productiveHours,
  output,
}: {
  bounds: Window;
  shifts: Shift[];
  unavailable: Window[];
  productiveHours: number;
  output: Output[];
}) {
  const boundaries = [
    ...new Set(
      [bounds, ...shifts, ...unavailable].flatMap(({ start, end }) => [
        Math.max(+bounds.start, Math.min(+start, +bounds.end)),
        Math.max(+bounds.start, Math.min(+end, +bounds.end)),
      ]),
    ),
  ].sort((a, b) => a - b);
  let plannedMinutes = 0;
  let plannedUnits = 0;
  let measuredMinutes = 0;
  for (const [index, start] of boundaries.entries()) {
    const end = boundaries[index + 1];
    if (end === undefined) break;
    const covering = shifts.filter(
      (shift) => +shift.start <= start && +shift.end >= end,
    );
    if (
      !covering.length ||
      unavailable.some((window) => +window.start < end && +window.end > start)
    )
      continue;
    const duration = (end - start) / minute;
    plannedMinutes += duration;
    const rate = covering[0]!.rate;
    if (rate && covering.every((shift) => shift.rate === rate)) {
      plannedUnits += (duration / 60) * rate;
      measuredMinutes += duration;
    }
  }
  const sum = (status: string) =>
    output
      .filter((row) => row.status === status)
      .reduce((total, row) => total + row.units, 0);
  const acceptedUnits = sum("CLOSED");
  const pendingUnits = sum("AWAITING_QA");
  const total = acceptedUnits + pendingUnits;
  const targetUnits =
    measuredMinutes && measuredMinutes === plannedMinutes
      ? Math.round(plannedUnits * 10) / 10
      : null;
  return {
    plannedMinutes,
    targetUnits,
    plannedRate:
      targetUnits !== null ? (plannedUnits * 60) / plannedMinutes : null,
    acceptedUnits,
    pendingUnits,
    reworkUnits: sum("REWORK"),
    productionMinutes: Math.round(productiveHours * 60),
    velocity:
      productiveHours > 0 && output.length > 0 ? total / productiveHours : null,
    pacingPercent:
      targetUnits && targetUnits > 0
        ? Math.min(100, Math.round((total * 100) / targetUnits))
        : null,
  };
}
