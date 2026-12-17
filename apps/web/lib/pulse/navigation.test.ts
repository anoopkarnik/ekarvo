import { expect, it } from "vitest";
import {
  selectPulseOrganization,
  selectedSuite,
  selectedAdminSection,
  pulseRolePages,
  resolvePulsePage,
  resolvePulseAccount,
} from "./navigation";
it("uses the sidebar's active workspace without falling back to another BPO", () => {
  const organizations = [
    { id: "bpo-a", isItAdmin: true },
    { id: "bpo-b", isItAdmin: false },
  ];
  expect(selectPulseOrganization(organizations, "bpo-b")).toEqual(
    organizations[1],
  );
  expect(
    selectPulseOrganization(organizations, "personal-workspace"),
  ).toBeUndefined();
  expect(selectPulseOrganization(organizations, null)).toBeUndefined();
});
it("uses the prototype role homes and keeps the full sidebar order", () => {
  expect(pulseRolePages.COO_EXECUTIVE).toEqual([
    "portfolio",
    "forecast",
    "pipeline-starts",
    "contract-margin",
    "portfolio-economics",
    "quality-coverage",
    "capability-radar",
    "work-redesign",
    "decision-lab",
    "decision-history",
    "data-foundation",
    "workspace-settings",
    "operating-model",
    "enterprise-dataset",
  ]);
  expect(pulseRolePages.OPS_MANAGER).toEqual([
    "operations-desk",
    "forecast",
    "capacity-planning",
    "work-coaching",
    "whole-day-allocations",
    "work-queues",
    "operating-model",
    "leave-availability",
    "team-performance",
    "quality-coaching",
    "onboarding-tracker",
    "skills-readiness",
    "work-redesign",
    "recovery-options",
    "decision-history",
    "enterprise-dataset",
  ]);
  expect(pulseRolePages.TEAM_LEAD).toEqual([
    "team-day-board",
    "work-coaching",
    "queue-assignments",
    "qa-desk",
    "forecast-review",
    "onboarding-tracker",
    "team-requests",
  ]);
  expect(pulseRolePages.OPERATOR).toEqual([
    "my-day",
    "assigned-work",
    "my-quality",
    "my-development",
    "my-requests",
  ]);
  expect(resolvePulsePage("OPERATOR", "decision-lab", null)).toBe("my-day");
  expect(resolvePulsePage("OPS_MANAGER", null, "plan")).toBe(
    "capacity-planning",
  );
  expect(resolvePulsePage("COO_EXECUTIVE", null, "actions")).toBe(
    "decision-history",
  );
  expect(resolvePulsePage("TEAM_LEAD", null, "actions")).toBe("actions");
  // In-page drill links reach a hidden route without adding a sidebar tab.
  expect(resolvePulsePage("OPS_MANAGER", "quality-coverage", null)).toBe(
    "quality-coverage",
  );
  expect(resolvePulsePage("TEAM_LEAD", "quality-coverage", null)).toBe(
    "team-day-board",
  );
});
it("derives account entitlements from membership, including the Leadership portfolio", () => {
  const accounts = [
    { id: "a", role: "OPERATOR" },
    { id: "b", role: "COO_EXECUTIVE" },
  ] as const;
  expect(resolvePulseAccount(accounts, "all")).toEqual({
    account: accounts[1],
    portfolio: true,
  });
  expect(resolvePulseAccount(accounts, "a")).toEqual({
    account: accounts[0],
    portfolio: false,
  });
  expect(resolvePulseAccount([accounts[0]], "all")).toEqual({
    account: accounts[0],
    portfolio: false,
  });
  expect(resolvePulseAccount(accounts, "foreign")).toEqual({
    account: undefined,
    portfolio: false,
  });
});
it("resolves supported deep links and safe default sections", () => {
  expect(selectedSuite("perform")).toBe("perform");
  expect(selectedSuite("unknown")).toBe("command");
  expect(selectedAdminSection("imports")).toBe("imports");
  expect(selectedAdminSection(null)).toBe("members");
});

it("opens operating model configuration only for account leadership and operations managers", () => {
  expect(resolvePulsePage("COO_EXECUTIVE", "operating-model", null)).toBe("operating-model");
  expect(resolvePulsePage("OPS_MANAGER", "operating-model", null)).toBe("operating-model");
  expect(resolvePulsePage("TEAM_LEAD", "operating-model", null)).toBe("team-day-board");
  expect(resolvePulsePage("OPERATOR", "operating-model", null)).toBe("my-day");
});
