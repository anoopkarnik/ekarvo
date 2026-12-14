import type { PulseRole } from "./policy";

export const pulseRolePages = {
  COO_EXECUTIVE: [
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
  ],
  OPS_MANAGER: [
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
  ],
  TEAM_LEAD: [
    "team-day-board",
    "work-coaching",
    "queue-assignments",
    "qa-desk",
    "forecast-review",
    "onboarding-tracker",
    "team-requests",
  ],
  OPERATOR: [
    "my-day",
    "assigned-work",
    "my-quality",
    "my-development",
    "my-requests",
  ],
} as const satisfies Record<PulseRole, readonly string[]>;

/** Pages a role reaches through in-page links but not the sidebar (prototype `routes`). */
export const pulseHiddenRoutes: Partial<Record<PulseRole, readonly string[]>> =
  {
    OPS_MANAGER: ["quality-coverage"],
  };

export const pulseSuites = [
  "command",
  "decision",
  "plan",
  "perform",
  "develop",
  "actions",
  "config",
] as const;
export const pulseAdminSections = [
  "members",
  "clients",
  "structure",
  "imports",
  "mapping",
] as const;
export type PulseSuite = (typeof pulseSuites)[number];
export type PulseAdminSection = (typeof pulseAdminSections)[number];
export type PulsePage =
  (typeof pulseRolePages)[keyof typeof pulseRolePages][number];
const legacyPages: Record<PulseRole, Partial<Record<PulseSuite, PulsePage>>> = {
  COO_EXECUTIVE: {
    command: "portfolio",
    decision: "decision-lab",
    plan: "forecast",
    perform: "quality-coverage",
    develop: "capability-radar",
    actions: "decision-history",
    config: "workspace-settings",
  },
  OPS_MANAGER: {
    command: "operations-desk",
    decision: "recovery-options",
    plan: "capacity-planning",
    perform: "team-performance",
    develop: "skills-readiness",
    actions: "decision-history",
  },
  TEAM_LEAD: {
    command: "team-day-board",
    plan: "forecast-review",
    perform: "qa-desk",
  },
  OPERATOR: {},
};
export function resolvePulsePage(
  role: PulseRole,
  page: string | null,
  legacy: string | null,
): PulsePage | PulseSuite {
  const tabs: readonly PulsePage[] = pulseRolePages[role];
  if (page)
    return tabs.includes(page as PulsePage) ||
      pulseHiddenRoutes[role]?.includes(page)
      ? (page as PulsePage)
      : tabs[0]!;
  if (
    legacy &&
    role !== "OPERATOR" &&
    pulseSuites.includes(legacy as PulseSuite)
  )
    return legacyPages[role][legacy as PulseSuite] ?? (legacy as PulseSuite);
  return tabs[0]!;
}
export function resolvePulseAccount<T extends { id: string; role: PulseRole }>(
  accounts: readonly T[],
  selectedId: string | null,
) {
  const leadership = accounts.find(
    (account) => account.role === "COO_EXECUTIVE",
  );
  if (selectedId === "all" || selectedId === null) {
    return { account: leadership ?? accounts[0], portfolio: !!leadership };
  }
  return {
    account:
      accounts.find((account) => account.id === selectedId) ?? accounts[0],
    portfolio: false,
  };
}
export const selectedSuite = (value: string | null): PulseSuite =>
  pulseSuites.includes(value as PulseSuite) ? (value as PulseSuite) : "command";
export const selectedAdminSection = (
  value: string | null,
): PulseAdminSection =>
  pulseAdminSections.includes(value as PulseAdminSection)
    ? (value as PulseAdminSection)
    : "members";
export function selectPulseOrganization<T extends { id: string }>(
  organizations: T[],
  activeId: string | null,
) {
  return organizations.find((o) => o.id === activeId);
}
