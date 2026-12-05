import db from "@workspace/database/client";
import { canTransition, hasFinancials } from "@/lib/pulse/policy";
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
  readonly canVerify: boolean;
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
  readonly activeInterventions: number;
  readonly verifiedOutcomes: number;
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

function summarizeJson(value: unknown): string {
  if (!value || typeof value !== "object") return "No canonical summary recorded";
  const record = value as Record<string, unknown>;
  const entries = Object.entries(record)
    .filter(([, v]) => typeof v === "number" || typeof v === "string")
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v)}`);
  return entries.length ? entries.join(" · ") : "Structured canonical snapshot";
}

export async function getEnterpriseWorkspaceSnapshot(input: {
  userId: string;
  email: string;
  name: string;
  platformRole?: string | null;
}): Promise<EnterpriseWorkspaceSnapshot> {
  const memberships = await db.member.findMany({
    where: { userId: input.userId, user: { banned: false } },
    include: {
      organization: { include: { bpo: true } },
      pulseGrants: {
        include: {
          account: {
            select: {
              id: true,
              organizationId: true,
              code: true,
              name: true,
              vertical: true,
              targetSla: true,
              fenced: true,
              archived: true,
            },
          },
        },
      },
    },
  });

  const activeGrants = memberships.flatMap((m) =>
    m.organization.bpo && !m.organization.bpo.suspended
      ? m.pulseGrants
          .filter((g) => !g.account.archived)
          .map((g) => ({
            organizationId: g.organizationId,
            isSeeded: m.organization.bpo!.seeded,
            role: g.role as PulseRole,
            account: g.account,
          }))
      : [],
  );

  const isSeededDemo = memberships.some((m) => Boolean(m.organization.bpo?.seeded));
  const accountIds = Array.from(new Set(activeGrants.map((g) => g.account.id)));

  const interventions = accountIds.length
    ? await db.pulseIntervention.findMany({
        where: { accountId: { in: accountIds } },
        orderBy: { updatedAt: "desc" },
        take: 14,
        include: {
          account: { select: { id: true, name: true, code: true } },
          scenario: {
            select: { name: true, workflow: true, baseline: true, result: true },
          },
        },
      })
    : [];

  const roleByAccount = new Map(activeGrants.map((g) => [g.account.id, g.role]));
  const countsByAccount = new Map<string, { active: number; verified: number }>();

  for (const row of interventions) {
    const c = countsByAccount.get(row.accountId) ?? { active: 0, verified: 0 };
    if (row.status === "VERIFIED") c.verified += 1;
    else c.active += 1;
    countsByAccount.set(row.accountId, c);
  }

  const mappedDecisions: DecisionInboxItem[] = interventions.map((row) => {
    const role = roleByAccount.get(row.accountId) ?? "OPERATOR";
    const isOwner = row.ownerId === input.userId;
    return {
      id: row.id,
      organizationId: row.organizationId,
      accountId: row.accountId,
      accountName: row.account.name,
      accountCode: row.account.code,
      scenarioName: row.scenario.name,
      workflow: row.scenario.workflow,
      status: row.status,
      ownerId: row.ownerId,
      isOwner,
      canApprove:
        row.status === "PROPOSED" &&
        hasFinancials(role) &&
        canTransition(row.status, "APPROVED", role, isOwner),
      canVerify:
        row.status === "COMPLETED" &&
        canTransition(row.status, "VERIFIED", role, isOwner),
      updatedAt: row.updatedAt.toISOString(),
      baselineSummary: summarizeJson(row.scenario.baseline),
      resultSummary: summarizeJson(row.scenario.result),
    };
  });

  const decisionInbox = mappedDecisions.filter(
    (d) => d.status === "PROPOSED" || d.status === "COMPLETED" || d.status === "ACTIVE",
  );

  const notifications: NotificationItem[] = decisionInbox.slice(0, 5).map((d) => ({
    id: `notif-${d.id}`,
    severity: d.status === "COMPLETED" ? "action" : "warning",
    title:
      d.status === "COMPLETED"
        ? `${d.accountCode}: Outcome verification pending`
        : `${d.accountCode}: ${d.scenarioName} (${d.status})`,
    detail:
      d.status === "COMPLETED" && d.isOwner
        ? "Completed by you — requires an independent reviewer to verify completion."
        : `Workflow ${d.workflow} awaiting ${d.status === "PROPOSED" ? "authorization" : "next gate"}.`,
    href: `/pulse?accountId=${encodeURIComponent(d.accountId)}`,
    timestamp: d.updatedAt,
  }));

  const accounts: TwinAccountNode[] = activeGrants.map((g) => {
    const counts = countsByAccount.get(g.account.id) ?? { active: 0, verified: 0 };
    return {
      accountId: g.account.id,
      code: g.account.code,
      name: g.account.name,
      vertical: g.account.vertical,
      targetSla: g.account.targetSla,
      fenced: g.account.fenced,
      role: g.role,
      activeInterventions: counts.active,
      verifiedOutcomes: counts.verified,
    };
  });

  return {
    userId: input.userId,
    userEmail: input.email,
    userName: input.name,
    hasPulseAccess: accounts.length > 0,
    isSeededDemo,
    isAdmin: input.platformRole === "admin",
    accounts,
    decisionInbox,
    replayTimeline: mappedDecisions.slice(0, 8),
    notifications,
  };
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
      label: `Inspect Twin Node: ${acc.name} (${acc.code})`,
      category: "Capability",
      href: `/pulse?accountId=${encodeURIComponent(acc.accountId)}`,
      hint: `SLA target ${acc.targetSla}% · Role ${acc.role}`,
    });
  }

  for (const dec of snapshot.decisionInbox.slice(0, 5)) {
    entries.push({
      id: `dec-${dec.id}`,
      label: `Decision: ${dec.scenarioName}`,
      category: "Decision",
      href: `/pulse?accountId=${encodeURIComponent(dec.accountId)}`,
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
): { answer: string; citations: string[] } {
  const q = rawQuestion.trim().toLowerCase();
  if (!q) {
    return {
      answer:
        "Ask about pending decisions, SLA targets across your authorized accounts, or separation-of-duties verification state.",
      citations: [],
    };
  }

  if (q.includes("pending") || q.includes("inbox") || q.includes("verify") || q.includes("decision")) {
    const awaitingVerify = snapshot.decisionInbox.filter((d) => d.status === "COMPLETED");
    const awaitingApproval = snapshot.decisionInbox.filter((d) => d.status === "PROPOSED");
    return {
      answer: `${snapshot.decisionInbox.length} active item(s) in Decision Inbox: ${awaitingApproval.length} awaiting authorization (PROPOSED) and ${awaitingVerify.length} awaiting independent empirical verification (COMPLETED). Self-verification by an action owner is blocked by policy.`,
      citations: snapshot.decisionInbox
        .slice(0, 3)
        .map((d) => `${d.accountCode}: ${d.scenarioName} [${d.status}]`),
    };
  }

  if (q.includes("account") || q.includes("sla") || q.includes("twin") || q.includes("queue")) {
    if (!snapshot.accounts.length) {
      return {
        answer:
          "No active Pulse accounts are assigned to your membership yet. Open Experience Studio to preview synthetic Meridian workflows or request an account grant.",
        citations: ["Scope check: 0 assigned ClientAccount grants"],
      };
    }
    return {
      answer: `You have access to ${snapshot.accounts.length} account(s): ${snapshot.accounts
        .map((a) => `${a.name} (${a.targetSla}% SLA target, ${a.activeInterventions} active)`)
        .join("; ")}.`,
      citations: snapshot.accounts.map(
        (a) => `${a.code} · ${a.vertical} · ${a.fenced ? "Fenced" : `Role: ${a.role}`}`,
      ),
    };
  }

  return {
    answer: `Grounded status across ${snapshot.accounts.length} authorized account(s) and ${snapshot.replayTimeline.length} traceable decision record(s)${
      snapshot.isSeededDemo ? " (Seeded Demo Environment)" : ""
    }. Ask about "pending decisions" or "account SLAs" for source-cited specifics.`,
    citations: snapshot.replayTimeline
      .slice(0, 2)
      .map((r) => `Replay: ${r.scenarioName} (${r.status})`),
  };
}
