import { createHash } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { accountAccess, audit, json, serial } from "./access";
import {
  evaluateClosedFinancialEvidence,
  financialCloseEvidenceSchema,
} from "./financial-close";
import { hasFinancialAttestation } from "./policy";

type Input = {
  organizationId: string;
  accountId: string;
  version: number;
  evidence: unknown;
};
function fail(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}
function inScope(accountId: string, teams: string[]) {
  return (row: { accountId: string; teamId: string | null }) =>
    row.accountId === accountId &&
    (!teams.length || (row.teamId !== null && teams.includes(row.teamId)));
}

export async function financialCloseVersion(
  userId: string,
  input: {
    organizationId: string;
    accountId: string;
    fromDate: string;
    throughDate: string;
  },
): Promise<{ version: number }> {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    if (!access.financial) fail("Financial evidence is outside your scope.");
    const close = await tx.pulseFinancialClose.findFirst({
      where: {
        organizationId: input.organizationId,
        accountId: input.accountId,
        fromDate: input.fromDate,
        throughDate: input.throughDate,
      },
      orderBy: { version: "desc" },
      select: { version: true, evidence: true },
    });
    if (!close) return { version: 0 };
    // Version lookup only needs the scope; legacy rows may lack fields now
    // required for monetary evidence and must still be correctable.
    const evidence = financialCloseEvidenceSchema
      .pick({ scopes: true, reportingTimezone: true })
      .safeParse(close.evidence);
    if (
      !evidence.success ||
      !evidence.data.scopes.every(
        inScope(input.accountId, access.grant.teamIds),
      )
    )
      fail("Financial evidence is outside your scope.");
    return { version: close.version };
  });
}
export async function financialCloses(
  userId: string,
  input: Pick<Input, "organizationId" | "accountId">,
) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    if (!access.financial) fail("Financial evidence is outside your scope.");
    const rows = await tx.pulseFinancialClose.findMany({
      where: {
        organizationId: input.organizationId,
        accountId: input.accountId,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    const allowed = inScope(input.accountId, access.grant.teamIds);
    return rows.filter((row) => {
      const evidence = financialCloseEvidenceSchema.safeParse(row.evidence);
      return (
        evidence.success &&
        evidence.data.scopes.every(allowed) &&
        evidence.data.rows.every(allowed)
      );
    });
  });
}

/** Stores an immutable controller attestation, not an accounting posting. */
export async function attestFinancialClose(userId: string, input: Input) {
  return serial(async (tx) => {
    const access = await accountAccess(
      userId,
      input.organizationId,
      input.accountId,
      undefined,
      tx,
    );
    if (!hasFinancialAttestation(access.grant.role, access.grant.duties))
      fail("Financial attestation access is required.");
    if (
      !input.evidence ||
      typeof input.evidence !== "object" ||
      Array.isArray(input.evidence)
    )
      fail("Invalid financial evidence.");
    const supplied = financialCloseEvidenceSchema.safeParse({
      ...input.evidence,
      controller: userId,
      reportingTimezone: access.bpo.timezone,
    });
    if (!supplied.success) fail("Invalid financial evidence.");
    const evidence = { ...supplied.data, controller: userId };
    if (
      evidence.scopes.some((s) => s.accountId !== input.accountId) ||
      evidence.rows.some((r) => r.accountId !== input.accountId)
    )
      fail("Financial evidence is outside account scope.");
    const teams = access.grant.teamIds;
    if (
      teams.length &&
      evidence.scopes.some((s) => !s.teamId || !teams.includes(s.teamId))
    )
      fail("Financial evidence is outside team scope.");
    const teamIds = [
      ...new Set(
        [...evidence.scopes, ...evidence.rows]
          .map((row) => row.teamId)
          .filter((id): id is string => !!id),
      ),
    ];
    if (
      teamIds.length &&
      (await tx.pulseTeam.count({
        where: {
          organizationId: input.organizationId,
          accountId: input.accountId,
          id: { in: teamIds },
        },
      })) !== teamIds.length
    )
      fail("Unknown team in financial evidence.");
    if (!evaluateClosedFinancialEvidence(evidence))
      fail("Incomplete financial close evidence.");
    const { from, through } = evidence.window;
    const previous = await tx.pulseFinancialClose.findFirst({
      where: {
        organizationId: input.organizationId,
        accountId: input.accountId,
        fromDate: from,
        throughDate: through,
      },
      orderBy: { version: "desc" },
      select: { version: true, evidence: true },
    });
    if ((previous?.version ?? 0) !== input.version)
      fail("Stale financial close. Refresh before attesting.");
    if (previous) {
      // A prior snapshot may lack newly required posting statuses. Only its
      // scope and trusted reporting timezone are needed to validate a
      // replacement; its financial values are never reused.
      const prior = financialCloseEvidenceSchema
        .pick({ scopes: true, reportingTimezone: true })
        .safeParse(previous.evidence);
      const keys = (scopes: typeof evidence.scopes) =>
        scopes
          .map((scope) => JSON.stringify([scope.accountId, scope.teamId]))
          .sort();
      if (
        !prior.success ||
        prior.data.reportingTimezone !== evidence.reportingTimezone ||
        JSON.stringify(keys(prior.data.scopes)) !==
          JSON.stringify(keys(evidence.scopes))
      )
        fail("A correction must preserve the original financial scope.");
    }
    const evidenceHash = createHash("sha256")
      .update(JSON.stringify(evidence))
      .digest("hex");
    const close = await tx.pulseFinancialClose.create({
      data: {
        organizationId: input.organizationId,
        accountId: input.accountId,
        fromDate: from,
        throughDate: through,
        version: input.version + 1,
        controllerId: userId,
        sourceRef: evidence.source,
        currency: evidence.currency,
        evidence: json(evidence),
        evidenceHash,
      },
      select: { id: true, version: true },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "FINANCIAL_CLOSE_ATTESTED",
      close.id,
      json({ version: close.version, from, through, evidenceHash }),
      input.accountId,
    );
    return close;
  });
}
