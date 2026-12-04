import { createHash } from "node:crypto";
import { json, type Tx } from "../access";
import { parseRecord, type RawKind } from "../schemas";
import { frontlineSource, type ScopeInput } from "./scope";

export async function writeFrontlineEvidence(
  tx: Tx,
  account: ScopeInput,
  run: number,
  actorId: string,
  kind: RawKind,
  externalId: string,
  occurredAt: Date,
  teamId: string,
  workerId: string | null,
  payload: Record<string, unknown>,
) {
  const source = frontlineSource(run);
  const key = { ...account, kind, source, externalId };
  const prior = await tx.pulseRecord.findUnique({
    where: { organizationId_accountId_kind_source_externalId: key },
    select: {
      id: true,
      occurredAt: true,
      revision: true,
      fingerprint: true,
      payload: true,
    },
  });
  const parsed = parseRecord(kind, {
    ...payload,
    externalId,
    occurredAt: (prior?.occurredAt ?? occurredAt).toISOString(),
    teamId,
    workerId: workerId ?? undefined,
  });
  const hash = createHash("sha256")
    .update(JSON.stringify(parsed))
    .digest("hex");
  if (!prior)
    return tx.pulseRecord.create({
      data: {
        ...key,
        occurredAt,
        teamId,
        workerId,
        payload: json(parsed),
        fingerprint: hash,
      },
      select: { id: true },
    });
  if (prior.fingerprint === hash) return prior;
  await tx.pulseRecordRevision.create({
    data: {
      recordId: prior.id,
      revision: prior.revision,
      payload: json(prior.payload),
      actorId,
    },
  });
  return tx.pulseRecord.update({
    where: { id: prior.id },
    data: {
      payload: json(parsed),
      workerId,
      fingerprint: hash,
      revision: { increment: 1 },
    },
    select: { id: true },
  });
}
