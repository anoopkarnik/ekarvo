import db from "@workspace/database/client";
import { canTransition, hasFinancials } from "@/lib/pulse/policy";
import type { PulseRole } from "@/lib/pulse/policy";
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
