import { randomBytes } from "node:crypto";
import { TRPCError } from "@trpc/server";
import db from "@workspace/database/client";
import { sendInvitationEmail } from "@workspace/auth/better-auth/organization";
import {
  audit,
  json,
  requireIt,
  serial,
  assertPlatformAdmin,
  type Tx,
} from "./access";
import {
  PULSE_DUTIES,
  persistedDuties,
  resolveGrantDuties,
  type AccountGrant,
  type PulseDuty,
} from "./policy";
export async function validateGrants(
  tx: Tx,
  organizationId: string,
  grants: AccountGrant[],
  memberId?: string,
) {
  if (new Set(grants.map((g) => g.accountId)).size !== grants.length)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Duplicate client assignment.",
    });
  for (const g of grants) {
    if (g.duties?.length && (g.role !== "COO_EXECUTIVE" || new Set(g.duties).size !== g.duties.length || g.duties.length > 1))
      throw new TRPCError({ code: "BAD_REQUEST", message: "Reviewer and controller duties must be assigned separately to leadership." });
    if (
      !(await tx.clientAccount.findFirst({
        where: { id: g.accountId, organizationId, archived: false },
      }))
    )
      throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid client." });
    if (g.role === "TEAM_LEAD" && !g.teamIds.length)
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Senior Operators need assigned teams.",
      });
    if (g.role !== "TEAM_LEAD" && g.teamIds.length)
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Only Senior Operators have team assignments.",
      });
    if (g.role === "OPERATOR") {
      if (!g.workerId || !(await tx.pulseWorker.findFirst({
        where: { id: g.workerId, organizationId, accountId: g.accountId, active: true },
        select: { id: true },
      }))) throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Choose an active worker belonging to this client for the Operator.",
      });
      if (memberId && await tx.pulseAccountGrant.findFirst({
        where: { organizationId, accountId: g.accountId, workerId: g.workerId, memberId: { not: memberId } },
        select: { id: true },
      })) throw new TRPCError({ code: "CONFLICT", message: "This worker already has an Operator login." });
    } else if (g.workerId) throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Worker links are only available for Operators.",
    });
    if (
      new Set(g.teamIds).size !== g.teamIds.length ||
      (await tx.pulseTeam.count({
        where: {
          organizationId,
          accountId: g.accountId,
          id: { in: g.teamIds },
        },
      })) !== g.teamIds.length
    )
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Invalid team assignments.",
      });
  }
}
export async function writeGrants(
  tx: Tx,
  memberId: string,
  organizationId: string,
  grants: AccountGrant[],
  actorId = "system",
) {
  if (
    grants.length &&
    (await tx.bpoAdminGrant.findUnique({ where: { memberId } }))
  )
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "IT Admin cannot hold operational roles in this BPO.",
    });
  await validateGrants(tx, organizationId, grants, memberId);
  const existing = await tx.pulseAccountGrant.findMany({
    where: { memberId, organizationId, account: { archived: false } },
    include: {
      dutyGrants: { where: { revokedAt: null }, orderBy: { effectiveFrom: "desc" } },
    },
  });
  const now = new Date();
  const nextAccountIds = new Set(grants.map((g) => g.accountId));

  // Audit and remove grants no longer assigned to non-archived accounts.
  for (const prev of existing) {
    if (nextAccountIds.has(prev.accountId)) continue;
    for (const activeDuty of prev.dutyGrants) {
      await audit(tx, organizationId, actorId, "DUTY_REVOKED", activeDuty.id, {
        grantId: prev.id,
        accountId: prev.accountId,
        duty: activeDuty.duty,
        reason: "Account assignment removed",
      });
    }
    await tx.pulseAccountGrant.delete({ where: { id: prev.id } });
  }

  for (const g of grants) {
    const previous = existing.find((item) => item.accountId === g.accountId);
    const duties =
      g.duties ??
      (previous?.role === g.role ? resolveGrantDuties(previous, now) : []);
    if (previous) {
      await tx.pulseTeamGrant.deleteMany({ where: { grantId: previous.id } });
      await tx.pulseAccountGrant.update({
        where: { id: previous.id },
        data: {
          role: g.role,
          duties: [...duties],
          workerId: g.workerId ?? null,
          teams: { create: g.teamIds.map((teamId) => ({ teamId })) },
        },
      });
      const targetDuties =
        g.role === "COO_EXECUTIVE" ? new Set<PulseDuty>(duties) : new Set<PulseDuty>();
      const prevDutyGrants = previous.dutyGrants ?? [];
      for (const activeDuty of prevDutyGrants) {
        if (!targetDuties.has(activeDuty.duty as PulseDuty)) {
          await tx.pulseAccountDutyGrant.update({
            where: { id: activeDuty.id },
            data: {
              revokedAt: now,
              revokedBy: actorId,
              reason: "Updated via account assignment",
            },
          });
          await audit(tx, organizationId, actorId, "DUTY_REVOKED", activeDuty.id, {
            grantId: previous.id,
            accountId: g.accountId,
            duty: activeDuty.duty,
            reason: "Updated via account assignment",
          });
        }
      }
      const existingActiveSet = new Set(
        prevDutyGrants.map((row) => row.duty as PulseDuty),
      );
      for (const duty of targetDuties) {
        if (!existingActiveSet.has(duty)) {
          const createdDuty = await tx.pulseAccountDutyGrant.create({
            data: {
              grantId: previous.id,
              organizationId,
              accountId: g.accountId,
              duty,
              effectiveFrom: now,
              grantedBy: actorId,
              reason: "Explicit account duty assignment",
            },
          });
          await audit(tx, organizationId, actorId, "DUTY_GRANTED", createdDuty.id, {
            grantId: previous.id,
            accountId: g.accountId,
            duty,
            effectiveFrom: now.toISOString(),
          });
        }
      }
      continue;
    }

    const createdGrant = await tx.pulseAccountGrant.create({
      data: {
        memberId,
        organizationId,
        accountId: g.accountId,
        role: g.role,
        duties: [...duties],
        ...(g.workerId ? { workerId: g.workerId } : {}),
        teams: { create: g.teamIds.map((teamId) => ({ teamId })) },
        ...(g.role === "COO_EXECUTIVE" && duties.length
          ? {
              dutyGrants: {
                create: duties.map((duty) => ({
                  organizationId,
                  accountId: g.accountId,
                  duty,
                  effectiveFrom: now,
                  grantedBy: actorId,
                  reason: "Explicit account duty assignment",
                })),
              },
            }
          : {}),
      },
      include: { dutyGrants: true },
    });
    for (const dutyRow of createdGrant?.dutyGrants ?? []) {
      await audit(tx, organizationId, actorId, "DUTY_GRANTED", dutyRow.id, {
        grantId: createdGrant.id,
        accountId: g.accountId,
        duty: dutyRow.duty,
        effectiveFrom: now.toISOString(),
      });
    }
  }
}

export type DutyReconciliationStatus =
  | "EXPLICIT_ACTIVE"
  | "LEGACY_NULL_DENIED"
  | "AMBIGUOUS_DENIED"
  | "EXPIRED_OR_REVOKED_DENIED"
  | "NONE_ASSIGNED";

export async function dutyReconciliationReport(tx: Tx, organizationId: string) {
  const now = new Date();
  const [grants, closes, reviewAudits] = await Promise.all([
    tx.pulseAccountGrant.findMany({
      where: {
        organizationId,
        role: "COO_EXECUTIVE",
        account: { archived: false },
      },
      include: {
        member: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        account: { select: { id: true, name: true } },
        dutyGrants: { orderBy: { createdAt: "desc" } },
      },
      orderBy: [{ accountId: "asc" }, { id: "asc" }],
    }),
    tx.pulseFinancialClose.findMany({
      where: { organizationId },
      select: { accountId: true, controllerId: true },
    }),
    tx.pulseAuditEvent.findMany({
      where: {
        organizationId,
        action: {
          in: [
            "CLOSE_ATTESTED",
            "FINANCIAL_CLAIM_VERIFIED",
            "OUTCOME_VERIFIED",
            "OUTCOME_RETURNED",
            "OUTCOME_INSUFFICIENT",
          ],
        },
      },
      select: { accountId: true, actorId: true, action: true },
    }),
  ]);

  return grants.map((g) => {
    const activeRows = g.dutyGrants.filter(
      (row) =>
        !row.revokedAt &&
        row.effectiveFrom <= now &&
        (!row.effectiveUntil || row.effectiveUntil > now),
    );
    const activeDuty = resolveGrantDuties(g, now)[0] ?? null;
    const rawArray = Array.isArray(g.duties) ? g.duties : null;
    const invalidJson =
      rawArray !== null &&
      (rawArray.length > 1 ||
        rawArray.some((d) => !PULSE_DUTIES.includes(d as PulseDuty)));
    let status: DutyReconciliationStatus;
    if (activeRows.length > 1 || invalidJson) {
      status = "AMBIGUOUS_DENIED";
    } else if (activeDuty) {
      status = "EXPLICIT_ACTIVE";
    } else if (g.dutyGrants.length > 0 && g.duties === null) {
      status = "EXPIRED_OR_REVOKED_DENIED";
    } else if (g.dutyGrants.length > 0) {
      status = "EXPIRED_OR_REVOKED_DENIED";
    } else if (g.duties === null) {
      status = "LEGACY_NULL_DENIED";
    } else {
      status = "NONE_ASSIGNED";
    }

    const userId = g.member.user.id;
    const closesCount = closes.filter(
      (c) => c.accountId === g.accountId && c.controllerId === userId,
    ).length;
    const userAudits = reviewAudits.filter(
      (a) => a.actorId === userId && a.accountId === g.accountId,
    );
    const financeAudits = userAudits.filter(
      (a) =>
        a.action === "CLOSE_ATTESTED" || a.action === "FINANCIAL_CLAIM_VERIFIED",
    ).length;
    const outcomeAudits = userAudits.filter((a) =>
      a.action.startsWith("OUTCOME_"),
    ).length;

    let suggestedDuty: PulseDuty | null = null;
    if (financeAudits > 0 || closesCount > 0) {
      if (outcomeAudits === 0) suggestedDuty = "FINANCE_CONTROLLER";
    } else if (outcomeAudits > 0) {
      suggestedDuty = "OUTCOME_REVIEWER";
    }
    const activeGrant = activeRows.length === 1 ? activeRows[0]! : null;
    return {
      grantId: g.id,
      memberId: g.memberId,
      userId,
      userName: g.member.user.name,
      userEmail: g.member.user.email,
      accountId: g.accountId,
      accountName: g.account.name,
      status,
      failClosed: activeDuty === null,
      activeDuty,
      activeDutyGrant: activeGrant
        ? {
            id: activeGrant.id,
            duty: activeGrant.duty,
            effectiveFrom: activeGrant.effectiveFrom.toISOString(),
            effectiveUntil: activeGrant.effectiveUntil?.toISOString() ?? null,
            grantedBy: activeGrant.grantedBy,
            reason: activeGrant.reason,
          }
        : null,
      historicalEvidence: {
        closesCount,
        financeAudits,
        outcomeAudits,
        suggestedDuty,
        ambiguousConflict:
          (financeAudits > 0 || closesCount > 0) && outcomeAudits > 0,
      },
    };
  });
}

export async function grantAccountDuty(
  actorId: string,
  input: {
    organizationId: string;
    grantId: string;
    duty: PulseDuty;
    effectiveFrom?: Date;
    effectiveUntil?: Date | null;
    reason: string;
  },
) {
  return serial(async (tx) => {
    await requireIt(actorId, input.organizationId, tx);
    const grant = await tx.pulseAccountGrant.findFirst({
      where: {
        id: input.grantId,
        organizationId: input.organizationId,
        account: { archived: false },
      },
      include: {
        dutyGrants: { where: { revokedAt: null } },
      },
    });
    if (!grant || grant.role !== "COO_EXECUTIVE") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Duty grants require an active leadership account grant.",
      });
    }
    const effectiveFrom = input.effectiveFrom ?? new Date();
    const effectiveUntil = input.effectiveUntil ?? null;
    if (effectiveUntil && effectiveUntil <= effectiveFrom) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Duty expiration must be after effective start time.",
      });
    }
    const now = new Date();
    // Enforce separation of duties: revoke any existing non-revoked duty on this grant first.
    for (const prev of grant.dutyGrants) {
      await tx.pulseAccountDutyGrant.update({
        where: { id: prev.id },
        data: {
          revokedAt: now,
          revokedBy: actorId,
          reason: `Superseded by ${input.duty}: ${input.reason}`,
        },
      });
      await audit(tx, input.organizationId, actorId, "DUTY_REVOKED", prev.id, {
        grantId: grant.id,
        accountId: grant.accountId,
        duty: prev.duty,
        reason: `Superseded by ${input.duty}`,
      });
    }
    const created = await tx.pulseAccountDutyGrant.create({
      data: {
        grantId: grant.id,
        organizationId: input.organizationId,
        accountId: grant.accountId,
        duty: input.duty,
        effectiveFrom,
        effectiveUntil,
        grantedBy: actorId,
        reason: input.reason,
      },
    });
    const activeNow =
      effectiveFrom <= now && (!effectiveUntil || effectiveUntil > now);
    await tx.pulseAccountGrant.update({
      where: { id: grant.id },
      data: { duties: activeNow ? [input.duty] : [] },
    });
    await audit(tx, input.organizationId, actorId, "DUTY_GRANTED", created.id, {
      grantId: grant.id,
      accountId: grant.accountId,
      duty: input.duty,
      effectiveFrom: effectiveFrom.toISOString(),
      effectiveUntil: effectiveUntil?.toISOString() ?? null,
      reason: input.reason,
    });
    return {
      id: created.id,
      duty: created.duty,
      effectiveFrom: created.effectiveFrom.toISOString(),
      effectiveUntil: created.effectiveUntil?.toISOString() ?? null,
    };
  });
}

export async function revokeAccountDuty(
  actorId: string,
  input: {
    organizationId: string;
    dutyGrantId: string;
    reason: string;
  },
) {
  return serial(async (tx) => {
    await requireIt(actorId, input.organizationId, tx);
    const existing = await tx.pulseAccountDutyGrant.findFirst({
      where: {
        id: input.dutyGrantId,
        organizationId: input.organizationId,
        revokedAt: null,
      },
    });
    if (!existing) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Active duty grant not found.",
      });
    }
    const now = new Date();
    await tx.pulseAccountDutyGrant.update({
      where: { id: existing.id },
      data: {
        revokedAt: now,
        revokedBy: actorId,
        reason: input.reason,
      },
    });
    const remaining = await tx.pulseAccountDutyGrant.findMany({
      where: {
        grantId: existing.grantId,
        revokedAt: null,
        effectiveFrom: { lte: now },
        OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }],
      },
    });
    const mirror =
      remaining.length === 1 ? [remaining[0]!.duty] : ([] as PulseDuty[]);
    await tx.pulseAccountGrant.update({
      where: { id: existing.grantId },
      data: { duties: mirror },
    });
    await audit(tx, input.organizationId, actorId, "DUTY_REVOKED", existing.id, {
      grantId: existing.grantId,
      accountId: existing.accountId,
      duty: existing.duty,
      reason: input.reason,
    });
    return { success: true };
  });
}
export async function issueInvite(
  actorId: string,
  organizationId: string,
  email: string,
  grants: AccountGrant[],
  adminInvite = false,
) {
  const result = await serial(async (tx) => {
    if (adminInvite) await assertPlatformAdmin(actorId, tx);
    else await requireIt(actorId, organizationId, tx);
    if (!adminInvite && grants.length) {
      const target = await tx.member.findFirst({
        where: {
          organizationId,
          user: { email: { equals: email.trim(), mode: "insensitive" } },
        },
        include: { bpoAdmin: true },
      });
      if (target?.bpoAdmin)
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "IT Admin cannot hold operational roles in this BPO.",
        });
    }
    await validateGrants(tx, organizationId, grants);
    const org = await tx.organization.findUniqueOrThrow({
      where: { id: organizationId },
    });
    await tx.organizationInvitation.updateMany({
      where: { organizationId, email: email.toLowerCase(), status: "pending" },
      data: { status: "canceled" },
    });
    const invitation = await tx.organizationInvitation.create({
      data: {
        id: randomBytes(24).toString("hex"),
        organizationId,
        email: email.toLowerCase(),
        role: "member",
        bpoAdminInvite: adminInvite,
        inviterId: actorId,
        expiresAt: new Date(Date.now() + 7 * 86400000),
        pulseGrants: {
          create: grants.map((g) => ({
            organizationId,
            accountId: g.accountId,
            role: g.role,
            duties: [...(g.duties ?? [])],
            teamIds: g.teamIds,
            ...(g.workerId ? { workerId: g.workerId } : {}),
          })),
        },
      },
    });
    await audit(
      tx,
      organizationId,
      actorId,
      "INVITE",
      invitation.id,
      json({ email, grants, adminInvite }),
    );
    return { invitation, org };
  });
  const inviter = await db.user.findUniqueOrThrow({
    where: { id: actorId },
    select: { name: true, email: true, locale: true },
  });
  await sendInvitationEmail({
    id: result.invitation.id,
    email,
    role: adminInvite ? "BPO IT Admin" : grants.map((g) => g.role).join(", "),
    organization: { name: result.org.name },
    inviter: { user: inviter },
  });
  return { id: result.invitation.id };
}
export async function acceptBpoInvitation(
  userId: string,
  sessionId: string,
  invitationId: string,
) {
  return serial(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const invitation = await tx.organizationInvitation.findUnique({
      where: { id: invitationId },
      include: { pulseGrants: true, organization: { include: { bpo: true } } },
    });
    if (
      !user.emailVerified ||
      user.banned ||
      !invitation ||
      invitation.status !== "pending" ||
      invitation.expiresAt <= new Date() ||
      invitation.email.toLowerCase() !== user.email.toLowerCase() ||
      !invitation.organization.bpo ||
      invitation.organization.bpo.suspended
    )
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Invitation unavailable or email not verified.",
      });
    // Recheck the inviter's authority: a revoked administrator cannot leave usable invitations.
    const inviter = await tx.user.findUnique({
      where: { id: invitation.inviterId },
      select: { role: true, banned: true },
    });
    if (!inviter || inviter.banned) throw new TRPCError({ code: "FORBIDDEN" });
    if (invitation.bpoAdminInvite) {
      if (inviter.role !== "admin") throw new TRPCError({ code: "FORBIDDEN" });
    } else await requireIt(invitation.inviterId, invitation.organizationId, tx);
    const member = await tx.member.upsert({
      where: {
        organizationId_userId: {
          organizationId: invitation.organizationId,
          userId,
        },
      },
      create: {
        organizationId: invitation.organizationId,
        userId,
        role: "member",
      },
      update: {},
    });
    if (invitation.bpoAdminInvite) {
      await tx.pulseAccountGrant.deleteMany({
        where: {
          memberId: member.id,
          organizationId: invitation.organizationId,
        },
      });
      await tx.bpoAdminGrant.upsert({
        where: { memberId: member.id },
        create: {
          memberId: member.id,
          organizationId: invitation.organizationId,
        },
        update: {},
      });
    } else
      await writeGrants(
        tx,
        member.id,
        invitation.organizationId,
        invitation.pulseGrants.map((g) => ({
          accountId: g.accountId,
          role: g.role,
          duties: persistedDuties(g.duties) ?? [],
          teamIds: g.teamIds,
          ...(g.workerId ? { workerId: g.workerId } : {}),
        })),
      );
    await tx.organizationInvitation.update({
      where: { id: invitation.id },
      data: { status: "accepted" },
    });
    await tx.session.update({
      where: { id: sessionId, userId },
      data: { activeOrganizationId: invitation.organizationId },
    });
    await audit(
      tx,
      invitation.organizationId,
      userId,
      "ACCEPT_INVITATION",
      invitation.id,
    );
    return { organizationId: invitation.organizationId };
  });
}
