import { expect, it } from "vitest";
import { frontlineChangeInput } from "./input";
import { batchProgress } from "./state";

it("reconciles pending review, accepted work and reopened batch balances", () => {
  const progress = { units: 40, remaining: 40 };
  expect(batchProgress("AWAITING_QA", progress)).toEqual({ remaining: 0 });
  expect(batchProgress("CLOSED", progress)).toEqual({ remaining: 0 });
  expect(batchProgress("REWORK", { ...progress, remaining: 0 }, true)).toEqual({
    remaining: 40,
  });
  expect(batchProgress("IN_PROGRESS", { ...progress, remaining: 23 })).toEqual({
    remaining: 23,
  });
  expect(batchProgress("CLOSED", {})).toEqual({});
});

it("requires an explicit audit outcome even if the counts suggest a failure", () => {
  const audit = {
    accountId: "account-a",
    organizationId: "organization-a",
    requestId: "e16a1001-10aa-42c7-98bc-0ad1e1235021",
    operatingDate: "2026-11-09",
    action: "recordAudit",
    units: 2,
    failedCases: 1,
  };
  expect(frontlineChangeInput.safeParse(audit).success).toBe(false);
  expect(
    frontlineChangeInput.safeParse({ ...audit, outcome: "FAIL" }).success,
  ).toBe(false);
  expect(
    frontlineChangeInput.safeParse({
      ...audit,
      outcome: "FAIL",
      defect: "missing",
      severity: "MAJOR",
    }).success,
  ).toBe(true);
});
