import { z } from "zod";

/** Service target snapshot for one queue and service date (prototype parity). */
const clock = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM in India time.");
const text = z.string().trim().min(1).max(250);

export const commitmentItem = z.object({
  id: text,
  due: clock,
  projected: clock.optional(),
  actual: clock.optional(),
  exclusion: text.optional(),
  pauseMinutes: z.number().int().min(0).max(1440).optional(),
  pauseRef: text.optional(),
});

export const commitmentInput = z.object({
  date: z.iso.date(),
  reference: text,
  owner: text,
  source: text,
  asOf: z.string().regex(/(Z|[+-]\d\d:\d\d)$/, "Invalid source timestamp."),
  threshold: z.number().gt(0).max(100),
  refreshMinutes: z.number().int().min(1).max(525_600),
  exclusionRules: z.array(text).max(50),
  items: z.array(commitmentItem).min(1).max(2_500),
});
export type Commitment = z.infer<typeof commitmentInput>;
export type CommitmentRecord = Commitment & {
  version: number;
  recordedAt: string;
};

const minuteOfDay = (value: string) => {
  const [hour = 0, minute = 0] = value.split(":").map(Number);
  return hour * 60 + minute;
};

/** Validate the business rules the prototype enforces before saving. */
export function validateCommitment(input: Commitment, now = new Date()) {
  const asOf = Date.parse(input.asOf);
  if (!Number.isFinite(asOf) || asOf > +now)
    throw new Error("Invalid source timestamp.");
  const rules = [...new Set(input.exclusionRules)];
  const midnight = Date.parse(`${input.date}T00:00:00+05:30`);
  const ids = new Set<string>();
  for (const item of input.items) {
    if (ids.has(item.id)) throw new Error("Invalid duplicate item ID.");
    ids.add(item.id);
    if (item.actual && midnight + minuteOfDay(item.actual) * 60_000 > asOf)
      throw new Error("Invalid future observed completion.");
    if (item.exclusion && !rules.includes(item.exclusion))
      throw new Error("Invalid exclusion. Cite a declared contract rule.");
    if (item.pauseMinutes && !item.pauseRef)
      throw new Error("Enter a pause authorization reference.");
  }
  return {
    ...input,
    exclusionRules: rules,
    asOf: new Date(asOf).toISOString(),
  };
}

export function sourceHealth(
  snapshot: Pick<Commitment, "asOf" | "refreshMinutes">,
  now = new Date(),
) {
  const age = +now - Date.parse(snapshot.asOf);
  if (!Number.isFinite(age) || age < 0) return "Unavailable" as const;
  return age > snapshot.refreshMinutes * 60_000
    ? ("Stale" as const)
    : ("Current" as const);
}

/** On-time outcome per case and attainment against the target. */
export function commitmentStatus(snapshot: Commitment, now = new Date()) {
  const rows = snapshot.items.map((item) => {
    const deadline = minuteOfDay(item.due) + (item.pauseMinutes ?? 0);
    const finish = item.actual || item.projected;
    const outcome = item.exclusion
      ? "Excluded"
      : !finish
        ? "Unknown"
        : minuteOfDay(finish) <= deadline
          ? "On time"
          : "Late";
    return {
      ...item,
      deadline,
      outcome,
      basis: item.actual
        ? "Recorded finish"
        : item.projected
          ? "Projected finish"
          : "Unavailable",
    };
  });
  const excluded = rows.filter((row) => row.outcome === "Excluded").length;
  const unknown = rows.filter((row) => row.outcome === "Unknown").length;
  const eligible = rows.length - excluded;
  const onTime = rows.filter((row) => row.outcome === "On time").length;
  const attainment = eligible && !unknown ? (100 * onTime) / eligible : null;
  const actualAttainment =
    eligible && rows.every((row) => row.exclusion || row.actual)
      ? attainment
      : null;
  const freshness = sourceHealth(snapshot, now);
  let risk = "Insufficient evidence";
  if (attainment !== null) {
    if (actualAttainment !== null)
      risk = attainment < snapshot.threshold ? "Below target" : "Target met";
    else if (freshness !== "Current") risk = "Stale estimate";
    else risk = attainment < snapshot.threshold ? "At risk" : "On track";
  }
  return {
    rows,
    excluded,
    eligible,
    onTime,
    unknown,
    attainment,
    actualAttainment,
    risk,
    freshness,
  };
}

/** Paste format: reference | due | expected | recorded | exclusion | pause | pause ref. */
export function parseCommitmentLines(text: string) {
  const fields = [
    "id",
    "due",
    "projected",
    "actual",
    "exclusion",
    "pauseMinutes",
    "pauseRef",
  ] as const;
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const cells = line.split("|").map((cell) => cell.trim());
      if (cells.length < 2 || cells.length > fields.length)
        throw new Error(
          "Enter one case per line with at least a reference and due time.",
        );
      const row: Record<string, string | number> = {};
      cells.forEach((cell, index) => {
        if (cell) row[fields[index]!] = cell;
      });
      if (row.pauseMinutes !== undefined)
        row.pauseMinutes = Number(row.pauseMinutes);
      return row;
    });
}
