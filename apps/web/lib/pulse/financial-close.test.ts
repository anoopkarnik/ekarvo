import { describe, expect, it } from "vitest";
import {
  compareFinancialEvidence,
  evaluateClosedFinancialEvidence,
} from "./financial-close";

const close = {
  currency: "USD",
  reportingTimezone: "UTC",
  minorUnitExponent: 2,
  complete: true,
  controller: "controller-1",
  source: "journal-1",
  closedAt: "2026-10-01T00:00:00.000Z",
  window: { from: "2026-09-01", through: "2026-09-30" },
  scopes: [{ accountId: "account", teamId: "team" }],
  rows: [
    {
      id: "invoice-1",
      sourceRef: "inv-1",
      kind: "INVOICE",
      status: "POSTED",
      accountId: "account",
      teamId: "team",
      date: "2026-09-03",
      amountMinor: 20000,
      currency: "USD",
      creditTreatment: "SEPARATE",
    },
    {
      id: "cost-1",
      sourceRef: "gl-1",
      kind: "COST",
      status: "POSTED",
      accountId: "account",
      teamId: "team",
      date: "2026-09-04",
      amountMinor: 8000,
      currency: "USD",
    },
    {
      id: "credit-1",
      sourceRef: "credit-1",
      kind: "CREDIT",
      accountId: "account",
      teamId: "team",
      date: "2026-09-05",
      amountMinor: 2000,
      currency: "USD",
      invoiceId: "invoice-1",
      status: "POSTED",
    },
  ],
} as const;

describe("controller-attested financial evidence", () => {
  it("calculates net contribution in cents from invoice, credit and cost", () => {
    expect(evaluateClosedFinancialEvidence(close)).toEqual({
      grossMinor: 20000,
      contributionMinor: 10000,
    });
  });
  it("rejects incomplete closes and missing scoped costs", () => {
    expect(
      evaluateClosedFinancialEvidence({ ...close, complete: false }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.filter((row) => row.kind !== "COST"),
      }),
    ).toBeNull();
  });
  it("requires a genuine closed timestamp after the evidence window", () => {
    expect(
      evaluateClosedFinancialEvidence({ ...close, closedAt: undefined }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        closedAt: "2026-09-10T00:00:00.000Z",
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        closedAt: "2099-01-01T00:00:00.000Z",
      }),
    ).toBeNull();
  });
  it("uses the local close boundary east and west of UTC, including DST", () => {
    const kolkata = {
      ...close,
      reportingTimezone: "Asia/Kolkata",
      closedAt: "2026-09-30T18:30:00Z",
    };
    expect(evaluateClosedFinancialEvidence(kolkata)).not.toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...kolkata,
        closedAt: "2026-09-30T18:29:59Z",
      }),
    ).toBeNull();
    const newYork = {
      ...close,
      reportingTimezone: "America/New_York",
      window: { from: "2026-03-01", through: "2026-03-08" },
      rows: close.rows.map((row) => ({ ...row, date: "2026-03-03" })),
      closedAt: "2026-03-09T04:00:00Z",
    };
    expect(evaluateClosedFinancialEvidence(newYork)).not.toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...newYork,
        closedAt: "2026-03-09T03:59:59Z",
      }),
    ).toBeNull();
  });
  it("rejects unlinked credits and duplicate source identifiers", () => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) =>
          row.kind === "CREDIT" ? { ...row, invoiceId: "other" } : row,
        ),
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: [...close.rows, close.rows[0]!],
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: [
          ...close.rows,
          { ...close.rows[0]!, id: "different-invoice-id" },
        ],
      }),
    ).toBeNull();
  });
  it("rejects unposted credits and ambiguous credit treatment", () => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) =>
          row.kind === "CREDIT" ? { ...row, status: "DRAFT" } : row,
        ),
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) =>
          row.kind === "INVOICE"
            ? { ...row, creditTreatment: "INCLUDED" }
            : row,
        ),
      }),
    ).toBeNull();
  });
  it("rejects invoices and costs without an explicit posted status", () => {
    for (const kind of ["INVOICE", "COST"] as const) {
      for (const status of [undefined, "DRAFT", "VOIDED"]) {
        expect(
          evaluateClosedFinancialEvidence({
            ...close,
            rows: close.rows.map((row) =>
              row.kind === kind ? { ...row, status } : row,
            ),
          }),
        ).toBeNull();
      }
    }
  });
  it("accepts one consistent currency and rejects mixed currencies", () => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        currency: "EUR",
        rows: close.rows.map((row) => ({ ...row, currency: "EUR" })),
      }),
    ).toEqual({ grossMinor: 20000, contributionMinor: 10000 });
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row, index) =>
          index === 0 ? { ...row, currency: "EUR" } : row,
        ),
      }),
    ).toBeNull();
  });
  it.each([
    "synthetic-demo-scene",
    "SYNTHETIC_FIXTURE",
    "modeled",
    "projected",
    "forecast",
  ])("rejects an explicitly %s posting even if marked posted", (provenance) => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) =>
          row.kind === "COST" ? { ...row, provenance } : row,
        ),
      }),
    ).toBeNull();
  });
  it("rejects synthetic, out-of-scope and non-integer monetary evidence", () => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) => ({ ...row, provenance: "synthetic" })),
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) => ({ ...row, provenance: " Synthetic " })),
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) => ({ ...row, teamId: "other" })),
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        rows: close.rows.map((row) => ({ ...row, amountMinor: 1.5 })),
      }),
    ).toBeNull();
  });
  it("rejects duplicate or overlapping account and team scopes", () => {
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        scopes: [close.scopes[0], close.scopes[0]],
      }),
    ).toBeNull();
    expect(
      evaluateClosedFinancialEvidence({
        ...close,
        scopes: [{ accountId: "account", teamId: null }, close.scopes[0]],
      }),
    ).toBeNull();
  });
});

describe("independent financial comparison", () => {
  const baseline = {
    ...close,
    closedAt: "2026-09-01T00:00:00.000Z",
    window: { from: "2026-08-02", through: "2026-08-31" },
    rows: close.rows.map((row) => ({
      ...row,
      date: row.date.replace("09-", "08-"),
    })),
  };
  const followUp = {
    ...close,
    closedAt: "2026-11-01T00:00:00.000Z",
    window: { from: "2026-10-01", through: "2026-10-30" },
    rows: close.rows.map((row) => ({
      ...row,
      date: row.date.replace("09-", "10-"),
    })),
  };
  const input = {
    baseline,
    observed: followUp,
    start: "2026-10-01",
    through: "2026-10-30",
    frozenAt: "2026-09-30T00:00:00.000Z",
    startAt: "2026-10-01T00:00:00.000Z",
  };
  it("computes a signed change only from comparable periods and scopes", () => {
    expect(compareFinancialEvidence(input)).toEqual({
      currency: "USD",
      minorUnitExponent: 2,
      grossMinor: 20000,
      contributionChangeMinor: 0,
    });
  });
  it("rejects a post-start baseline, nonmatching currency or scope", () => {
    expect(
      compareFinancialEvidence({
        ...input,
        frozenAt: "2026-10-02T00:00:00.000Z",
      }),
    ).toBeNull();
    expect(
      compareFinancialEvidence({
        ...input,
        observed: {
          ...followUp,
          currency: "EUR",
          rows: followUp.rows.map((row) => ({ ...row, currency: "EUR" })),
        },
      }),
    ).toBeNull();
    expect(
      compareFinancialEvidence({
        ...input,
        observed: { ...followUp, minorUnitExponent: 0 },
      }),
    ).toBeNull();
    expect(
      compareFinancialEvidence({
        ...input,
        observed: {
          ...followUp,
          scopes: [{ accountId: "different", teamId: "team" }],
        },
      }),
    ).toBeNull();
  });
  it("compares the freeze instant to the actual intervention start in its reporting timezone", () => {
    const eastern = {
      ...input,
      baseline: {
        ...baseline,
        reportingTimezone: "America/New_York",
        closedAt: "2026-09-01T04:00:00Z",
      },
      observed: { ...followUp, reportingTimezone: "America/New_York" },
      startAt: "2026-10-01T16:00:00Z",
      frozenAt: "2026-10-01T15:00:00Z",
    };
    expect(compareFinancialEvidence(eastern)).not.toBeNull();
    expect(
      compareFinancialEvidence({
        ...eastern,
        frozenAt: "2026-10-01T16:00:00Z",
      }),
    ).toBeNull();
    const kolkata = {
      ...eastern,
      baseline: { ...baseline, reportingTimezone: "Asia/Kolkata" },
      observed: { ...followUp, reportingTimezone: "Asia/Kolkata" },
      startAt: "2026-09-30T20:00:00Z",
      frozenAt: "2026-09-30T20:01:00Z",
    };
    expect(compareFinancialEvidence(kolkata)).toBeNull();
  });
});
