type Interval = { workerId: string; from: number; to: number };
type Kind = "qa" | "training";
type Protection = Interval & { kind: Kind };
type Policy = {
  protectedQaMinutesPerShift?: number;
  protectedTrainingMinutesPerShift?: number;
};

/**
 * A policy gives a duration, not a booked appointment. Reserve the earliest
 * remaining minutes as a conservative planning assumption. Credit recorded
 * activity first, excluding leave and conflicting assignments. Inputs use
 * elapsed minutes on a common axis, so overnight shifts need no special case.
 */
export function additionalProtection(
  shifts: readonly Interval[],
  unavailable: readonly (Interval & { kind?: Kind })[],
  policy: Policy,
): Protection[] {
  const qa = Math.ceil(policy.protectedQaMinutesPerShift ?? 0);
  const training = Math.ceil(policy.protectedTrainingMinutesPerShift ?? 0);
  if (!qa && !training) return [];
  const merged: Interval[] = [];
  for (const row of [...shifts].sort(
    (a, b) => a.workerId.localeCompare(b.workerId) || a.from - b.from,
  )) {
    const previous = merged.at(-1);
    if (
      previous &&
      previous.workerId === row.workerId &&
      row.from < previous.to
    ) {
      previous.to = Math.max(previous.to, row.to);
    } else {
      merged.push({ ...row });
    }
  }
  const reserved: Protection[] = [];
  for (const { workerId, from, to } of merged) {
    const occupied = unavailable.filter(
      (row) => row.workerId === workerId && row.from < to && from < row.to,
    );
    const edges = [
      ...new Set([
        from,
        to,
        ...occupied.flatMap((row) => [
          Math.max(from, row.from),
          Math.min(to, row.to),
        ]),
      ]),
    ].sort((a, b) => a - b);
    const needed = { qa, training };
    const available: Interval[] = [];
    for (let i = 1; i < edges.length; i++) {
      const start = edges[i - 1]!;
      const end = edges[i]!;
      const active = occupied.filter((row) => row.from < end && start < row.to);
      if (!active.length) {
        available.push({ workerId, from: start, to: end });
      } else if (active.every((row) => row.kind)) {
        // A duplicated or overlapping record can only satisfy one reservation.
        let duration = end - start;
        for (const kind of ["qa", "training"] as const) {
          if (!active.some((row) => row.kind === kind)) continue;
          const credited = Math.min(needed[kind], duration);
          needed[kind] -= credited;
          duration -= credited;
        }
      }
    }
    for (const span of available) {
      for (const kind of ["qa", "training"] as const) {
        const duration = Math.min(needed[kind], span.to - span.from);
        if (duration <= 0) continue;
        reserved.push({ ...span, to: span.from + duration, kind });
        span.from += duration;
        needed[kind] -= duration;
      }
    }
  }
  return reserved;
}
