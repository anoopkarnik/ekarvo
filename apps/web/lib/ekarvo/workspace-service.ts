import db from "@workspace/database/client";
import { decisionHref } from "./workspace-helpers";
import { canTransition, hasFinancials, visiblePulseAccount } from "@/lib/pulse/policy";
import type {
  DecisionInboxItem,
  EnterpriseWorkspaceSnapshot,
  NotificationItem,
  TwinAccountNode,
} from "./workspace-helpers";

export * from "./workspace-helpers";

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
  organizationId: string | null;
  email: string;
  name: string;
  platformRole?: string | null;
}): Promise<EnterpriseWorkspaceSnapshot> {
  // Match Pulse's live session scope. Never fall back to another membership.
  const member = input.organizationId ? await db.member.findUnique({
    where: {
      organizationId_userId: { organizationId: input.organizationId, userId: input.userId },
      user: { banned: false },
    },
    select: {
      bpoAdmin: true,
      organization: { select: { bpo: true } },
      pulseGrants: {
        include: {
          teams: true,
          account: { select: {
            id: true, organizationId: true, code: true, name: true,
            vertical: true, targetSla: true, fenced: true, archived: true, demoTier: true,
          } },
        },
      },
    },
  }) : null;
  const bpo = member?.organization.bpo;
  const activeGrants = member && bpo && !bpo.suspended && !member.bpoAdmin
    ? member.pulseGrants.filter(g =>
        g.organizationId === input.organizationId &&
        g.account.organizationId === input.organizationId &&
        visiblePulseAccount(g.account, bpo) &&
        (g.role !== "TEAM_LEAD" || g.teams.length > 0) &&
        (g.role !== "OPERATOR" || !!g.workerId))
    : [];
  const isSeededDemo = Boolean(bpo?.seeded);
  // Decision history is only available to Operations and Leadership. Avoid
  // fetching financial snapshots for frontline users, even for hidden panels.
  const ledgerGrants = activeGrants.filter(g => hasFinancials(g.role));
  const scope = ledgerGrants.map(g => ({
    organizationId: g.organizationId, accountId: g.account.id,
    scenario: { organizationId: g.organizationId, accountId: g.account.id, demoRun: bpo!.demoRun },
  }));
  const openStatuses = ["PROPOSED", "APPROVED", "IN_PROGRESS", "COMPLETED", "RETURNED", "INSUFFICIENT_EVIDENCE"];
  const select = {
    id: true, accountId: true, organizationId: true, ownerId: true, status: true, updatedAt: true,
    account: { select: { name: true, code: true } },
    scenario: { select: { name: true, workflow: true, baseline: true, result: true } },
  } as const;
  // The recent replay is a sample. Inbox and account totals must not inherit its limit.
  const verifiedCounts = () => db.pulseIntervention.groupBy({
      by: ["accountId"], where: { OR: scope, status: "VERIFIED" }, _count: { _all: true },
    });
  const [open, recent, verified] = scope.length ? await db.$transaction([
    db.pulseIntervention.findMany({
      where: { OR: scope, status: { in: openStatuses } },
      orderBy: [{updatedAt: "desc"}, {id: "asc"}], select,
    }),
    db.pulseIntervention.findMany({
      where: { OR: scope }, orderBy: [{updatedAt: "desc"}, {id: "asc"}], take: 8, select,
    }),
    verifiedCounts(),
  ], { isolationLevel: "RepeatableRead" }) : [[], [], []];
  const roleByAccount = new Map(activeGrants.map((g) => [g.account.id, g.role]));
  const countsByAccount = new Map<string, { active: number; verified: number }>();

  for (const row of verified)
    countsByAccount.set(row.accountId, {active: 0, verified: row._count._all});
  for (const row of open) {
    const c = countsByAccount.get(row.accountId) ?? { active: 0, verified: 0 };
    c.active += 1;
    countsByAccount.set(row.accountId, c);
  }

  const mapDecision = (row: (typeof open)[number]): DecisionInboxItem => {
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
      updatedAt: row.updatedAt.toISOString(),
      baselineSummary: summarizeJson(row.scenario.baseline),
      resultSummary: summarizeJson(row.scenario.result),
    };
  };
  const decisionInbox = open.map(mapDecision);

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
    href: decisionHref(d),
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
      activeInterventions: hasFinancials(g.role) ? counts.active : null,
      verifiedOutcomes: hasFinancials(g.role) ? counts.verified : null,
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
    replayTimeline: recent.map(mapDecision),
    notifications,
  };
}
