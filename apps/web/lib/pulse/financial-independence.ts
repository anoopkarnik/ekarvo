import { isDeepStrictEqual } from "node:util";
import type { Tx } from "./access";
import { z } from "zod";

type Intervention = {
  id: string;
  organizationId: string;
  accountId: string;
  scenario: { organizationId: string; accountId: string };
};

// The scenario foreign key is ID-only. Verify tenant and account separately.
export function matchesScenarioScope(action: Intervention) {
  return (
    action.scenario.organizationId === action.organizationId &&
    action.scenario.accountId === action.accountId
  );
}

export function approvalActor(
  tx: Tx,
  action: Intervention,
): Promise<{ actorId: string } | null> {
  return tx.pulseAuditEvent.findFirst({
    where: {
      organizationId: action.organizationId,
      accountId: action.accountId,
      entityId: action.id,
      action: "APPROVED",
    },
    orderBy: { createdAt: "desc" },
    select: { actorId: true },
  });
}

const source = z.object({ closeId: z.string().min(1) });

// A duty change must not erase who attached or attested the evidence.
export async function participatedInFinancialEvidence(
  tx: Tx,
  action: Intervention,
  userId: string,
) {
  const scope = {
    organizationId: action.organizationId,
    accountId: action.accountId,
  };
  const claims = await tx.pulseFinancialClaim.findMany({
    where: {
      ...scope,
      interventionId: action.id,
      stage: { in: ["BASELINE", "OBSERVATION"] },
    },
    select: { actorId: true, detail: true },
  });
  if (claims.some((claim) => claim.actorId === userId)) return true;
  const closeIds = claims.flatMap((claim) => {
    const parsed = source.safeParse(claim.detail);
    return parsed.success ? [parsed.data.closeId] : [];
  });
  if (!closeIds.length) return false;
  return !!(await tx.pulseFinancialClose.findFirst({
    where: { ...scope, id: { in: closeIds }, controllerId: userId },
    select: { id: true },
  }));
}

// A status alone cannot prove which observation was reviewed.
const receipt = z.object({
  evidenceReady: z.literal(true),
  evidenceFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  observation: z.record(z.string(), z.unknown()),
});

export function verifiedSnapshotMatches(detail: unknown, observation: unknown) {
  const parsed = receipt.safeParse(detail);
  return (
    parsed.success && isDeepStrictEqual(parsed.data.observation, observation)
  );
}
