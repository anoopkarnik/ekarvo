import type { PulseRole } from "@/lib/pulse/policy";

export interface DecisionInboxItem {
  readonly id: string;
  readonly organizationId: string;
  readonly accountId: string;
  readonly accountName: string;
  readonly accountCode: string;
  readonly scenarioName: string;
  readonly workflow: string;
  readonly status: string;
  readonly ownerId: string;
  readonly isOwner: boolean;
  readonly canApprove: boolean;
  readonly updatedAt: string;
  readonly baselineSummary: string;
  readonly resultSummary: string;
}

export interface NotificationItem {
  readonly id: string;
  readonly severity: "action" | "info" | "warning";
  readonly title: string;
  readonly detail: string;
  readonly href: string;
  readonly timestamp: string;
}

export interface TwinAccountNode {
  readonly accountId: string;
  readonly code: string;
  readonly name: string;
  readonly vertical: string;
  readonly targetSla: number;
  readonly fenced: boolean;
  readonly role: PulseRole;
  readonly activeInterventions: number | null;
  readonly verifiedOutcomes: number | null;
}

export interface EnterpriseWorkspaceSnapshot {
  readonly userId: string;
  readonly userEmail: string;
  readonly userName: string;
  readonly hasPulseAccess: boolean;
  readonly isSeededDemo: boolean;
  readonly isAdmin: boolean;
  readonly accounts: readonly TwinAccountNode[];
  readonly decisionInbox: readonly DecisionInboxItem[];
  readonly replayTimeline: readonly DecisionInboxItem[];
  readonly notifications: readonly NotificationItem[];
}

export interface CommandPaletteEntry {
  readonly id: string;
  readonly label: string;
  readonly category: "Navigation" | "Decision" | "Studio" | "Capability";
  readonly href: string;
  readonly hint: string;
  readonly requiresNonGuest?: boolean;
}

export function decisionHref(decision: Pick<DecisionInboxItem, "accountId" | "id" | "status">) {
  const params = new URLSearchParams({ account: decision.accountId, page: "decision-history" });
  if (!["PROPOSED", "APPROVED"].includes(decision.status)) params.set("observation", decision.id);
  return `/pulse?${params}`;
}

/** Builds permission-filtered command palette destinations. */
export function buildAuthorizedCommands(
  snapshot: Pick<
    EnterpriseWorkspaceSnapshot,
    "hasPulseAccess" | "isAdmin" | "accounts" | "decisionInbox"
  >,
): CommandPaletteEntry[] {
  const entries: CommandPaletteEntry[] = [
    {
      id: "nav-workspace",
      label: "Enterprise Home",
      category: "Navigation",
      href: "/workspace",
      hint: "Unified overview, Decision Inbox & Digital Twin",
    },
    {
      id: "nav-studio",
      label: "Experience Studio",
      category: "Studio",
      href: "/studio",
      hint: "Configure Tier 2 synthetic journeys & mint scoped invites",
      requiresNonGuest: true,
    },
  ];

  if (snapshot.hasPulseAccess) {
    entries.push({
      id: "nav-pulse",
      label: "Open Ekarvo Pulse Operating Desk",
      category: "Navigation",
      href: "/pulse",
      hint: "Planning, Staffing, Leave, QA & Controller desks",
    });
  }

  for (const acc of snapshot.accounts) {
    entries.push({
      id: `acc-${acc.accountId}`,
      label: `Open ${acc.name} (${acc.code})`,
      category: "Capability",
      href: `/pulse?account=${encodeURIComponent(acc.accountId)}`,
      hint: `SLA target ${acc.targetSla}% · Role ${acc.role}`,
    });
  }

  for (const dec of snapshot.decisionInbox) {
    entries.push({
      id: `dec-${dec.id}`,
      label: `Decision: ${dec.scenarioName}`,
      category: "Decision",
      href: decisionHref(dec),
      hint: `${dec.accountCode} · ${dec.status}`,
    });
  }

  if (snapshot.isAdmin) {
    entries.push({
      id: "nav-admin-bpos",
      label: "Platform BPO Tenant Provisioning",
      category: "Navigation",
      href: "/admin/bpos",
      hint: "Admin-only tenant provisioning",
    });
  }

  return entries;
}

export function filterCommandItems(
  entries: readonly CommandPaletteEntry[],
  query: string,
): CommandPaletteEntry[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [...entries];
  return entries.filter(
    (item) =>
      item.label.toLowerCase().includes(trimmed) ||
      item.hint.toLowerCase().includes(trimmed) ||
      item.category.toLowerCase().includes(trimmed),
  );
}

/**
 * Grounded Ask Ekarvo responder: answers strictly from real accessible snapshot records
 * with zero fabricated extrapolations.
 */
export function answerGroundedWorkspaceQuery(
  snapshot: Pick<
    EnterpriseWorkspaceSnapshot,
    "accounts" | "decisionInbox" | "replayTimeline" | "isSeededDemo"
  >,
  rawQuestion: string,
): { answer: string; citations: string[]; links?: string[] } {
  const q = rawQuestion.trim().toLowerCase();
  const accounts = snapshot.accounts.filter(a =>
    q.includes(a.name.toLowerCase()) || q.split(/\s+/).includes(a.code.toLowerCase()));
  const scope = accounts.length ? accounts : snapshot.accounts;
  const scoped = snapshot.decisionInbox.filter(d => scope.some(a => a.accountId === d.accountId));
  const verification = /verif|review/.test(q);
  const approval = /approv|authorization/.test(q);
  if (/pending|inbox|decision|intervention|returned|evidence/.test(q) || verification || approval) {
    if (!scope.some(a => a.activeInterventions !== null))
      return { answer: "Decision history is unavailable in your current scope.", citations: [] };
    const matching = scoped.filter(d => {
      if (verification && !approval) return d.status === "COMPLETED";
      if (approval && !verification) return d.status === "PROPOSED";
      if (/returned|evidence/.test(q)) return ["INSUFFICIENT_EVIDENCE", "RETURNED"].includes(d.status);
      return true;
    });
    const cited = matching.slice(0, 5);
    const counts = [
      ["PROPOSED", "awaiting approval"], ["APPROVED", "approved"],
      ["IN_PROGRESS", "in progress"], ["COMPLETED", "awaiting independent verification"],
      ["RETURNED", "returned"], ["INSUFFICIENT_EVIDENCE", "needing evidence"],
    ].flatMap(([status, label]) => {
      const count = matching.filter(d => d.status === status).length;
      return count ? [`${count} ${label}`] : [];
    });
    return {
      answer: matching.length
        ? `${matching.length} matching decisions. ${counts.join(", ")}. Open Decision history to inspect eligibility and evidence.`
        : "No open decisions match this question in your visible ledger.",
      citations: cited.map(d => `${d.accountCode}: ${d.scenarioName} [${d.status}]`),
      links: cited.map(decisionHref),
    };
  }
  if (/account|sla|target/.test(q) && !/breach|actual|miss|risk/.test(q)) {
    return {
      answer: scope.length
        ? "These are contractual targets. Actual performance requires dated operating evidence."
        : "No Pulse accounts are visible in the selected organization.",
      citations: scope.map(a => `${a.name} · ${a.targetSla}% SLA target`),
      links: scope.map(a => `/pulse?account=${encodeURIComponent(a.accountId)}`),
    };
  }
  return {
    answer: "This lookup covers open decisions and account SLA targets. Use Pulse for dated actuals, simulations and approvals.",
    citations: [],
  };
}
