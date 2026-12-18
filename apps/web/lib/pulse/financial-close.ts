import { z } from "zod";
import { periodBounds } from "./metrics";
import { reportingDate } from "./workspace-features";

// A controller's declaration, not an accounting-system reconciliation.
const text = z.string().trim().min(1).max(200);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => {
    const n = Date.parse(`${d}T00:00:00Z`);
    return Number.isFinite(n) && new Date(n).toISOString().startsWith(d);
  });
const currency = z.string().regex(/^[A-Z]{3}$/);
const scopeSchema = z.object({ accountId: text, teamId: text.nullable() });
// A POSTED flag cannot convert explicitly synthetic or projected data into actuals.
const unsupportedProvenance =
  /^(?:synthetic|modelled|modeled|projected|forecast)(?:$|[\s:_-])/i;
const postingSchema = z.object({
  id: text,
  sourceRef: text,
  kind: z.enum(["INVOICE", "COST", "CREDIT"]),
  accountId: text,
  teamId: text.nullable(),
  date,
  amountMinor: z.number().int().nonnegative().safe(),
  currency,
  invoiceId: text.optional(),
  provenance: z.string().optional(),
  status: z.literal("POSTED"),
  creditTreatment: z.string().optional(),
});
export const financialCloseEvidenceSchema = z.object({
  currency,
  minorUnitExponent: z.number().int().min(0).max(3),
  complete: z.literal(true),
  controller: text,
  reportingTimezone: text,
  source: text,
  closedAt: z.string().datetime({ offset: true }),
  window: z.object({ from: date, through: date }),
  scopes: z.array(scopeSchema).min(1).max(100),
  rows: z.array(postingSchema).min(1).max(50000),
});

/** Returns null for unsupported or incomplete evidence; never treats absence as zero. */
export function evaluateClosedFinancialEvidence(
  evidence: unknown,
): { grossMinor: number; contributionMinor: number } | null {
  const parsed = financialCloseEvidenceSchema.safeParse(evidence);
  if (!parsed.success) return null;
  const {
    currency: unit,
    window,
    scopes,
    rows,
    closedAt,
    reportingTimezone,
  } = parsed.data;
  let periodEnd: number;
  try {
    periodEnd = +periodBounds(window.from, window.through, reportingTimezone)
      .end;
  } catch {
    return null;
  }
  if (
    window.from > window.through ||
    Date.parse(closedAt) < periodEnd ||
    Date.parse(closedAt) > Date.now()
  )
    return null;
  if (
    scopes.some((scope, i) =>
      scopes.some(
        (other, j) =>
          i < j &&
          scope.accountId === other.accountId &&
          (!scope.teamId || !other.teamId || scope.teamId === other.teamId),
      ),
    )
  )
    return null;
  const matches = (
    row: (typeof rows)[number],
    scope: (typeof scopes)[number],
  ) =>
    row.accountId === scope.accountId &&
    (!scope.teamId || row.teamId === scope.teamId);
  if (
    new Set(rows.map((row) => row.id)).size !== rows.length ||
    new Set(
      rows.map((row) =>
        JSON.stringify([row.accountId, row.kind, row.sourceRef]),
      ),
    ).size !== rows.length ||
    rows.some(
      (row) =>
        row.currency !== unit ||
        unsupportedProvenance.test(row.provenance?.trim() ?? "") ||
        row.date < window.from ||
        row.date > window.through ||
        !scopes.some((scope) => matches(row, scope)) ||
        (row.kind === "INVOICE" && row.creditTreatment !== "SEPARATE"),
    ) ||
    scopes.some(
      (scope) =>
        !rows.some((row) => row.kind === "INVOICE" && matches(row, scope)) ||
        !rows.some((row) => row.kind === "COST" && matches(row, scope)),
    )
  )
    return null;
  const invoices = new Map(
    rows.filter((row) => row.kind === "INVOICE").map((row) => [row.id, row]),
  );
  if (
    rows.some((row) => {
      if (row.kind !== "CREDIT") return false;
      const invoice = row.invoiceId && invoices.get(row.invoiceId);
      return (
        !invoice ||
        invoice.accountId !== row.accountId ||
        invoice.teamId !== row.teamId
      );
    })
  )
    return null;
  const sum = (kind: "INVOICE" | "COST" | "CREDIT") =>
    rows
      .filter((row) => row.kind === kind)
      .reduce((total, row) => total + row.amountMinor, 0);
  const grossMinor = sum("INVOICE"),
    costs = sum("COST"),
    credits = sum("CREDIT");
  const contributionMinor = grossMinor - costs - credits;
  return [grossMinor, costs, credits, contributionMinor].every(
    Number.isSafeInteger,
  )
    ? { grossMinor, contributionMinor }
    : null;
}

export function compareFinancialEvidence(input: {
  baseline: unknown;
  observed: unknown;
  start: string;
  through: string;
  frozenAt: string;
  startAt: string;
}): {
  currency: string;
  minorUnitExponent: number;
  grossMinor: number;
  contributionChangeMinor: number;
} | null {
  const baseline = financialCloseEvidenceSchema.safeParse(input.baseline);
  const observed = financialCloseEvidenceSchema.safeParse(input.observed);
  const before = evaluateClosedFinancialEvidence(input.baseline);
  const after = evaluateClosedFinancialEvidence(input.observed);
  if (
    !baseline.success ||
    !observed.success ||
    !before ||
    !after ||
    !date.safeParse(input.start).success ||
    !date.safeParse(input.through).success
  )
    return null;
  const frozen = Date.parse(input.frozenAt);
  const start = Date.parse(input.startAt);
  const interval = (from: string, through: string) =>
    Date.parse(`${through}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  const keys = (scopes: typeof baseline.data.scopes) =>
    scopes.map((s) => `${s.accountId}\u0000${s.teamId ?? ""}`).sort();
  if (
    !Number.isFinite(frozen) ||
    !Number.isFinite(start) ||
    frozen < Date.parse(baseline.data.closedAt) ||
    frozen >= start ||
    baseline.data.window.through >= input.start ||
    observed.data.window.from !== input.start ||
    observed.data.window.through !== input.through ||
    baseline.data.currency !== observed.data.currency ||
    baseline.data.reportingTimezone !== observed.data.reportingTimezone ||
    baseline.data.minorUnitExponent !== observed.data.minorUnitExponent ||
    interval(baseline.data.window.from, baseline.data.window.through) !==
      interval(input.start, input.through) ||
    JSON.stringify(keys(baseline.data.scopes)) !==
      JSON.stringify(keys(observed.data.scopes))
  )
    return null;
  try {
    if (
      reportingDate(new Date(start), baseline.data.reportingTimezone) !==
      input.start
    )
      return null;
  } catch {
    return null;
  }
  const contributionChangeMinor =
    after.contributionMinor - before.contributionMinor;
  return Number.isSafeInteger(contributionChangeMinor)
    ? {
        currency: baseline.data.currency,
        minorUnitExponent: baseline.data.minorUnitExponent,
        grossMinor: after.grossMinor,
        contributionChangeMinor,
      }
    : null;
}
