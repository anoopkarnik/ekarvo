import { describe, expect, it } from "vitest";
import {
  authorizeAccount,
  canTransition,
  canVerifyOutcome,
  hasFinancialAttestation,
  hasFinancials,
  redactFinancials,
  overtimeLimit,
  persistedDuties,
  resolveGrantDuties,
} from "./policy";

describe("Pulse authorization boundaries", () => {
  it("fails closed for conflicting or duplicated persisted duties", () => {
    expect(persistedDuties(["FINANCE_CONTROLLER", "OUTCOME_REVIEWER"])).toEqual([]);
    expect(persistedDuties(["OUTCOME_REVIEWER", "OUTCOME_REVIEWER"])).toEqual([]);
  });
  const grants = [
    { accountId: "a", role: "TEAM_LEAD" as const, teamIds: ["t"] },
  ];
  it("rejects unassigned clients and teams without falling back to a broader scope", () => {
    expect(() => authorizeAccount(grants, "b")).toThrow();
    expect(() => authorizeAccount(grants, "a", ["other"])).toThrow();
    expect(authorizeAccount(grants, "a").teamIds).toEqual(["t"]);
  });
  it("removes commercial fields rather than returning hidden client values", () => {
    expect(
      redactFinancials(
        { arrivals: 5, finance: { revenue: 100 }, laborCost: 50 },
        "TEAM_LEAD",
      ),
    ).toEqual({ arrivals: 5 });
  });
  it("enforces role-specific overtime limits and lifecycle transitions", () => {
    expect(
      ["TEAM_LEAD", "OPS_MANAGER", "COO_EXECUTIVE"].map((r) =>
        overtimeLimit(r),
      ),
    ).toEqual([40, 140, 220]);
    expect(canTransition("PROPOSED", "VERIFIED", "COO_EXECUTIVE", true)).toBe(
      false,
    );
    expect(canTransition("COMPLETED", "VERIFIED", "TEAM_LEAD", true)).toBe(
      false,
    );
    expect(canTransition("COMPLETED", "VERIFIED", "OPS_MANAGER", true)).toBe(
      false,
    );
    expect(canTransition("COMPLETED", "VERIFIED", "COO_EXECUTIVE", false)).toBe(
      false,
    );
    expect(canTransition("APPROVED", "IN_PROGRESS", "TEAM_LEAD", false)).toBe(
      false,
    );
  });

  it("separates Finance Controller attestation and independent Outcome Reviewer verification duties and never grants them implicitly", () => {
    expect(hasFinancials("OPS_MANAGER")).toBe(true);
    expect(hasFinancialAttestation("OPS_MANAGER")).toBe(false);
    expect(hasFinancialAttestation("COO_EXECUTIVE")).toBe(false);
    expect(hasFinancialAttestation("COO_EXECUTIVE", [])).toBe(false);
    expect(hasFinancialAttestation("COO_EXECUTIVE", ["FINANCE_CONTROLLER"])).toBe(true);
    expect(hasFinancialAttestation("COO_EXECUTIVE", ["OUTCOME_REVIEWER"])).toBe(false);
    expect(hasFinancialAttestation("OPS_MANAGER", ["FINANCE_CONTROLLER"])).toBe(false);

    expect(
      canVerifyOutcome("COO_EXECUTIVE", undefined, {
        isOwner: false,
        isApprover: false,
      }),
    ).toBe(false);
    expect(
      canVerifyOutcome("OPS_MANAGER", undefined, {
        isOwner: false,
        isApprover: false,
      }),
    ).toBe(false);
    expect(
      canVerifyOutcome("COO_EXECUTIVE", ["OUTCOME_REVIEWER"], {
        isOwner: false,
        isApprover: false,
      }),
    ).toBe(true);
    expect(
      canVerifyOutcome("COO_EXECUTIVE", ["OUTCOME_REVIEWER"], {
        isOwner: true,
        isApprover: false,
      }),
    ).toBe(false);
    expect(
      canVerifyOutcome("COO_EXECUTIVE", ["OUTCOME_REVIEWER"], {
        isOwner: false,
        isApprover: true,
      }),
    ).toBe(false);
    expect(
      canVerifyOutcome("COO_EXECUTIVE", ["OUTCOME_REVIEWER"], {
        isOwner: false,
        isApprover: false,
        isProposer: true,
      }),
    ).toBe(false);
    expect(
      canVerifyOutcome("COO_EXECUTIVE", ["FINANCE_CONTROLLER"], {
        isOwner: false,
        isApprover: false,
      }),
    ).toBe(false);
  });

  it("resolves effective-dated normalized duty grants and fails closed on expired, revoked, or conflicting rows", () => {
    const now = new Date("2026-12-14T12:00:00Z");
    expect(
      resolveGrantDuties(
        {
          dutyGrants: [
            {
              duty: "OUTCOME_REVIEWER",
              effectiveFrom: new Date("2026-12-01T00:00:00Z"),
              effectiveUntil: null,
              revokedAt: null,
            },
          ],
        },
        now,
      ),
    ).toEqual(["OUTCOME_REVIEWER"]);
    expect(
      resolveGrantDuties(
        {
          dutyGrants: [
            {
              duty: "OUTCOME_REVIEWER",
              effectiveFrom: new Date("2026-12-20T00:00:00Z"),
              effectiveUntil: null,
              revokedAt: null,
            },
          ],
          duties: ["FINANCE_CONTROLLER"],
        },
        now,
      ),
    ).toEqual([]);
    expect(
      resolveGrantDuties(
        {
          dutyGrants: [
            {
              duty: "OUTCOME_REVIEWER",
              effectiveFrom: new Date("2026-12-01T00:00:00Z"),
              effectiveUntil: new Date("2026-12-10T00:00:00Z"),
              revokedAt: null,
            },
          ],
        },
        now,
      ),
    ).toEqual([]);
    expect(
      resolveGrantDuties(
        {
          dutyGrants: [
            {
              duty: "OUTCOME_REVIEWER",
              effectiveFrom: new Date("2026-12-01T00:00:00Z"),
              effectiveUntil: null,
              revokedAt: new Date("2026-12-05T00:00:00Z"),
            },
          ],
        },
        now,
      ),
    ).toEqual([]);
    expect(
      resolveGrantDuties(
        {
          dutyGrants: [
            {
              duty: "OUTCOME_REVIEWER",
              effectiveFrom: new Date("2026-12-01T00:00:00Z"),
            },
            {
              duty: "FINANCE_CONTROLLER",
              effectiveFrom: new Date("2026-12-01T00:00:00Z"),
            },
          ],
        },
        now,
      ),
    ).toEqual([]);
  });
});
