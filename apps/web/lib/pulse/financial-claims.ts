import { TRPCError } from "@trpc/server";
import { accountAccess, audit, json, serial, type Tx } from "./access";
import {
  compareFinancialEvidence,
  evaluateClosedFinancialEvidence,
  financialCloseEvidenceSchema,
} from "./financial-close";
import { z } from "zod";
import {
  approvalActor,
  matchesScenarioScope,
  verifiedSnapshotMatches,
} from "./financial-independence";
import { canVerifyOutcome, hasFinancialAttestation } from "./policy";
import { reportingDate, reportingDayOffset } from "./workspace-features";

type Input = {
  organizationId: string;
  id: string;
  closeId: string;
  version: number;
};
type ReviewInput = {
  organizationId: string;
  id: string;
  version: number;
  rationale: string;
};
async function scopedIntervention(
  tx: Tx,
  input: Pick<Input, "organizationId" | "id">,
) {
  const action = await tx.pulseIntervention.findFirst({
    where: { organizationId: input.organizationId, id: input.id },
    include: { scenario: true },
  });
  if (!action) fail("Intervention unavailable.");
  if (!matchesScenarioScope(action)) fail("Intervention outside your scope.");
  return action;
}

// Check both the person attaching the close and the original attestor. The
// operational actors may have changed duties since their decision.
async function requireIndependentControllers(
  tx: Tx,
  action: Awaited<ReturnType<typeof scopedIntervention>>,
  actors: string[],
) {
  if (
    actors.includes(action.ownerId) ||
    actors.includes(action.scenario.creatorId) ||
    (await tx.pulseAuditEvent.findFirst({
      where: {
        organizationId: action.organizationId,
        accountId: action.accountId,
        entityId: action.id,
        actorId: { in: [...new Set(actors)] },
        action: {
          in: ["APPROVED", "VERIFIED", "RETURNED", "INSUFFICIENT_EVIDENCE"],
        },
      },
      select: { id: true },
    }))
  )
    fail("Independent financial controller access is required.");
}

export async function financialClaims(
  userId: string,
  input: { organizationId: string; id: string },
) {
  return serial(async (tx) => {
    const action = await scopedIntervention(tx, input);
    const access = await accountAccess(
      userId,
      input.organizationId,
      action.accountId,
      undefined,
      tx,
    );
    if (
      !access.financial ||
      (action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0) ||
      (access.grant.teamIds.length &&
        (!action.scenario.teamIds.length ||
          !action.scenario.teamIds.every((id) =>
            access.grant.teamIds.includes(id),
          )))
    )
      fail("Financial review is outside your scope.");
    const scope = {
      organizationId: input.organizationId,
      accountId: action.accountId,
    };
    const claims = await tx.pulseFinancialClaim.findMany({
      where: { ...scope, interventionId: action.id },
      orderBy: { version: "asc" },
    });
    const reversed = reversedIds(claims);
    const current = async (id: string, hash: string) => {
      const close = await tx.pulseFinancialClose.findFirst({
        where: { ...scope, id },
      });
      if (!close || close.evidenceHash !== hash) return false;
      const evidence = financialCloseEvidenceSchema.safeParse(close.evidence);
      if (
        !evidence.success ||
        evidence.data.reportingTimezone !== access.bpo.timezone
      )
        return false;
      const latest = await tx.pulseFinancialClose.findFirst({
        where: {
          ...scope,
          fromDate: close.fromDate,
          throughDate: close.throughDate,
        },
        orderBy: { version: "desc" },
      });
      return latest?.id === close.id;
    };
    const result: ((typeof claims)[number] & {
      disposition: "RECORDED" | "SUPERSEDED" | "REVERSED";
    })[] = [];
    let baselineCurrent = false;
    for (const claim of claims) {
      let disposition: "RECORDED" | "SUPERSEDED" | "REVERSED" = "RECORDED";
      if (claim.stage === "BASELINE") {
        const detail = bindingSchema.safeParse(claim.detail);
        baselineCurrent =
          detail.success &&
          (await current(detail.data.closeId, detail.data.evidenceHash));
        if (!baselineCurrent) disposition = "SUPERSEDED";
      } else if (claim.stage === "OBSERVATION") {
        const detail = observationSchema.safeParse(claim.detail);
        if (
          !baselineCurrent ||
          !detail.success ||
          !(await current(detail.data.closeId, detail.data.evidenceHash))
        )
          disposition = "SUPERSEDED";
      } else if (claim.stage === "VERIFIED") {
        const detail = z
          .object({
            baselineCloseId: z.string(),
            baselineHash: z.string(),
            observedCloseId: z.string(),
            observedHash: z.string(),
            observationId: z.string(),
          })
          .safeParse(claim.detail);
        const observed = detail.success
          ? result.find((row) => row.id === detail.data.observationId)
          : undefined;
        if (reversed.has(claim.id)) disposition = "REVERSED";
        else if (
          !baselineCurrent ||
          !detail.success ||
          observed?.disposition !== "RECORDED" ||
          !(await current(
            detail.data.baselineCloseId,
            detail.data.baselineHash,
          )) ||
          !(await current(
            detail.data.observedCloseId,
            detail.data.observedHash,
          ))
        )
          disposition = "SUPERSEDED";
      }
      result.push({ ...claim, disposition });
    }
    return result;
  });
}
export async function reverseFinancialClaim(
  userId: string,
  input: ReviewInput & { targetId: string },
) {
  return serial(async (tx) => {
    const action = await scopedIntervention(tx, input);
    const access = await accountAccess(
      userId,
      input.organizationId,
      action.accountId,
      undefined,
      tx,
    );
    const approval = await approvalActor(tx, action);
    if (
      !approval ||
      !canVerifyOutcome(access.grant.role, access.grant.duties, {
        isOwner: action.ownerId === userId,
        isApprover: approval.actorId === userId,
        isProposer: action.scenario.creatorId === userId,
      })
    )
      fail("Independent financial reviewer access is required.");
    if (
      (action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0) ||
      (access.grant.teamIds.length &&
        (!action.scenario.teamIds.length ||
          !action.scenario.teamIds.every((id) =>
            access.grant.teamIds.includes(id),
          )))
    )
      fail("Intervention outside your scope.");
    const rationale = input.rationale.trim();
    if (!rationale || rationale.length > 2000)
      fail("Reversal rationale is required.");
    const scope = {
      organizationId: input.organizationId,
      accountId: action.accountId,
    };
    const claims = await tx.pulseFinancialClaim.findMany({
      where: { ...scope, interventionId: action.id },
      orderBy: { version: "asc" },
    });
    if ((claims.at(-1)?.version ?? 0) !== input.version)
      fail("Stale financial review. Refresh before continuing.");
    const target = claims.find(
      (claim) => claim.id === input.targetId && claim.stage === "VERIFIED",
    );
    if (!target) fail("Verified comparison unavailable.");
    const references = z
      .object({
        baselineCloseId: z.string(),
        observedCloseId: z.string(),
        observationId: z.string(),
      })
      .safeParse(target.detail);
    if (!references.success) fail("Verified comparison evidence unavailable.");
    const observation = claims.find(
      (claim) =>
        claim.id === references.data.observationId &&
        claim.stage === "OBSERVATION",
    );
    const baselineClaim = claims.find(
      (claim) =>
        claim.stage === "BASELINE" &&
        z.object({ closeId: z.string() }).safeParse(claim.detail).data
          ?.closeId === references.data.baselineCloseId,
    );
    const baseline = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: references.data.baselineCloseId },
    });
    const observed = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: references.data.observedCloseId },
    });
    if (!observation || !baselineClaim || !baseline || !observed)
      fail("Verified comparison evidence unavailable.");
    if (
      [
        observation.actorId,
        baselineClaim.actorId,
        baseline.controllerId,
        observed.controllerId,
      ].includes(userId)
    )
      fail("Independent financial reviewer access is required.");
    if (
      claims.some(
        (claim) =>
          claim.stage === "REVERSED" &&
          z.object({ reverses: z.string() }).safeParse(claim.detail).data
            ?.reverses === input.targetId,
      )
    )
      fail("Comparison already reversed.");
    const reversal = await tx.pulseFinancialClaim.create({
      data: {
        ...scope,
        interventionId: action.id,
        version: input.version + 1,
        stage: "REVERSED",
        actorId: userId,
        detail: json({ reverses: input.targetId, rationale }),
      },
      select: { id: true, version: true },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "FINANCIAL_COMPARISON_REVERSED",
      action.id,
      json({ reverses: input.targetId, rationale }),
      action.accountId,
    );
    return reversal;
  });
}
function fail(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}
const duration = (from: string, through: string) =>
  Date.parse(`${through}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
const bindingSchema = z.object({
  closeId: z.string(),
  closeVersion: z.number().int(),
  evidenceHash: z.string(),
  frozenAt: z.string(),
  from: z.string(),
  through: z.string(),
});
const observationSchema = z.object({
  baselineCloseId: z.string(),
  closeId: z.string(),
  closeVersion: z.number().int(),
  evidenceHash: z.string(),
  from: z.string(),
  through: z.string(),
});
function reversedIds(claims: { stage: string; detail: unknown }[]) {
  return new Set(
    claims
      .filter((c) => c.stage === "REVERSED")
      .flatMap((c) => {
        const parsed = z.object({ reverses: z.string() }).safeParse(c.detail);
        return parsed.success ? [parsed.data.reverses] : [];
      }),
  );
}

/** Independent verification of the recorded contribution comparison, not cash realization. */
export async function verifyFinancialClaim(userId: string, input: ReviewInput) {
  return serial(async (tx) => {
    const action = await scopedIntervention(tx, input);
    const access = await accountAccess(
      userId,
      input.organizationId,
      action.accountId,
      undefined,
      tx,
    );
    const approval = await approvalActor(tx, action);
    if (
      !approval ||
      !canVerifyOutcome(access.grant.role, access.grant.duties, {
        isOwner: action.ownerId === userId,
        isApprover: approval.actorId === userId,
        isProposer: action.scenario.creatorId === userId,
      })
    )
      fail("Independent financial reviewer access is required.");
    if (
      (action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0) ||
      (access.grant.teamIds.length &&
        (!action.scenario.teamIds.length ||
          !action.scenario.teamIds.every((id) =>
            access.grant.teamIds.includes(id),
          )))
    )
      fail("Intervention outside your scope.");
    if (action.status !== "VERIFIED" || +action.end > Date.now())
      fail("Operational outcome must be verified first.");
    const verification = await tx.pulseAuditEvent.findFirst({
      where: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        entityId: action.id,
        action: "VERIFIED",
      },
      orderBy: { createdAt: "desc" },
      select: { actorId: true, detail: true },
    });
    if (
      !verification ||
      [action.ownerId, action.scenario.creatorId, approval.actorId].includes(
        verification.actorId,
      ) ||
      !verifiedSnapshotMatches(verification.detail, action.observation)
    )
      fail("Independent operational verification evidence is required.");
    const rationale = input.rationale.trim();
    if (!rationale || rationale.length > 2000)
      fail("Review rationale is required.");
    const scope = {
      organizationId: input.organizationId,
      accountId: action.accountId,
    };
    const claims = await tx.pulseFinancialClaim.findMany({
      where: { ...scope, interventionId: action.id },
      orderBy: { version: "asc" },
    });
    if ((claims.at(-1)?.version ?? 0) !== input.version)
      fail("Stale financial review. Refresh before continuing.");
    const reversed = reversedIds(claims);
    if (claims.some((c) => c.stage === "VERIFIED" && !reversed.has(c.id)))
      fail("Financial comparison is already verified.");
    const baseClaim = claims.filter((c) => c.stage === "BASELINE").at(-1);
    const observation = claims.filter((c) => c.stage === "OBSERVATION").at(-1);
    const binding = bindingSchema.safeParse(baseClaim?.detail);
    const recorded = observationSchema.safeParse(observation?.detail);
    if (
      !baseClaim ||
      !binding.success ||
      !recorded.success ||
      !observation ||
      recorded.data.baselineCloseId !== binding.data.closeId
    )
      fail("Financial observation unavailable.");
    const baseline = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: binding.data.closeId },
    });
    const current = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: recorded.data.closeId },
    });
    if (
      !baseline ||
      !current ||
      baseline.version !== binding.data.closeVersion ||
      baseline.evidenceHash !== binding.data.evidenceHash ||
      current.version !== recorded.data.closeVersion ||
      current.evidenceHash !== recorded.data.evidenceHash
    )
      fail("Financial evidence changed.");
    const controllers = [
      baseClaim.actorId,
      observation.actorId,
      baseline.controllerId,
      current.controllerId,
    ];
    if (
      controllers.includes(userId) ||
      controllers.includes(verification.actorId)
    )
      fail("Independent financial reviewer access is required.");
    await requireIndependentControllers(tx, action, controllers);
    for (const close of [baseline, current]) {
      const evidence = financialCloseEvidenceSchema.safeParse(close.evidence);
      if (!evidence.success) fail("Invalid financial evidence.");
      if (evidence.data.reportingTimezone !== access.bpo.timezone)
        fail("Financial evidence uses a different reporting timezone.");
      const latest = await tx.pulseFinancialClose.findFirst({
        where: {
          ...scope,
          fromDate: evidence.data.window.from,
          throughDate: evidence.data.window.through,
        },
        orderBy: { version: "desc" },
      });
      if (!latest || latest.id !== close.id)
        fail("Financial evidence changed. Refresh before continuing.");
    }
    const from = reportingDate(action.start, access.bpo.timezone);
    const through = reportingDayOffset(
      reportingDate(action.end, access.bpo.timezone),
      -1,
    );
    if (
      binding.data.from !== from ||
      binding.data.through !== through ||
      recorded.data.from !== from ||
      recorded.data.through !== through ||
      Date.parse(binding.data.frozenAt) >= +action.start
    )
      fail("The financial period changed.");
    const comparison = compareFinancialEvidence({
      baseline: baseline.evidence,
      observed: current.evidence,
      start: from,
      through,
      frozenAt: binding.data.frozenAt,
      startAt: action.start.toISOString(),
    });
    if (!comparison) fail("Financial close evidence is not comparable.");
    const others = await tx.pulseFinancialClaim.findMany({
      where: { ...scope, stage: { in: ["VERIFIED", "REVERSED"] } },
    });
    const otherReversed = reversedIds(others);
    const otherVerified = others.filter(
      (c) => c.stage === "VERIFIED" && !otherReversed.has(c.id),
    );
    for (const other of otherVerified) {
      const dates = z
        .object({ from: z.string(), through: z.string() })
        .safeParse(other.detail);
      if (
        !dates.success ||
        (dates.data.from <= through && dates.data.through >= from)
      )
        fail(
          "Another verified financial claim overlaps this account and period.",
        );
    }
    const claim = await tx.pulseFinancialClaim.create({
      data: {
        ...scope,
        interventionId: action.id,
        version: input.version + 1,
        stage: "VERIFIED",
        actorId: userId,
        detail: json({
          baselineCloseId: baseline.id,
          baselineHash: baseline.evidenceHash,
          observedCloseId: current.id,
          observedHash: current.evidenceHash,
          observationId: observation.id,
          from,
          through,
          rationale,
          ...comparison,
          attributionEstablished: false,
        }),
      },
      select: { id: true, version: true },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "FINANCIAL_COMPARISON_VERIFIED",
      action.id,
      json({ claimId: claim.id, rationale, attributionEstablished: false }),
      action.accountId,
    );
    return claim;
  });
}

/** Record an observation only against a still-current, frozen baseline. */
export async function recordFinancialObservation(userId: string, input: Input) {
  return serial(async (tx) => {
    const action = await scopedIntervention(tx, input);
    const access = await accountAccess(
      userId,
      input.organizationId,
      action.accountId,
      undefined,
      tx,
    );
    if (!hasFinancialAttestation(access.grant.role, access.grant.duties))
      fail("Financial attestation access is required.");
    if (
      (action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0) ||
      (access.grant.teamIds.length &&
        (!action.scenario.teamIds.length ||
          !action.scenario.teamIds.every((id) =>
            access.grant.teamIds.includes(id),
          )))
    )
      fail("Intervention outside your scope.");
    if (
      !["COMPLETED", "VERIFIED"].includes(action.status) ||
      +action.end > Date.now()
    )
      fail("Observation window has not closed.");
    const claims = await tx.pulseFinancialClaim.findMany({
      where: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        interventionId: action.id,
      },
      orderBy: { version: "asc" },
    });
    if ((claims.at(-1)?.version ?? 0) !== input.version)
      fail("Stale financial review. Refresh before continuing.");
    const reversed = reversedIds(claims);
    if (
      claims.some(
        (claim) => claim.stage === "VERIFIED" && !reversed.has(claim.id),
      )
    )
      fail("Financial comparison is already verified.");
    if (
      claims.some(
        (claim) =>
          claim.stage === "OBSERVATION" &&
          observationSchema.safeParse(claim.detail).data?.closeId ===
            input.closeId,
      )
    )
      fail("This financial close has already been observed.");
    const baselineClaim = claims
      .filter((claim) => claim.stage === "BASELINE")
      .at(-1);
    const binding = bindingSchema.safeParse(baselineClaim?.detail);
    if (!binding.success)
      fail("A valid frozen financial baseline is required.");
    const scope = {
      organizationId: input.organizationId,
      accountId: action.accountId,
    };
    const baseline = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: binding.data.closeId },
    });
    const current = await tx.pulseFinancialClose.findFirst({
      where: { ...scope, id: input.closeId },
    });
    if (
      !baseline ||
      !current ||
      baseline.version !== binding.data.closeVersion ||
      baseline.evidenceHash !== binding.data.evidenceHash
    )
      fail("Financial evidence unavailable or changed.");
    await requireIndependentControllers(tx, action, [
      userId,
      baseline.controllerId,
      current.controllerId,
    ]);
    const baseEvidence = financialCloseEvidenceSchema.safeParse(
      baseline.evidence,
    );
    const observedEvidence = financialCloseEvidenceSchema.safeParse(
      current.evidence,
    );
    if (!baseEvidence.success || !observedEvidence.success)
      fail("Invalid financial evidence.");
    if (
      baseEvidence.data.reportingTimezone !== access.bpo.timezone ||
      observedEvidence.data.reportingTimezone !== access.bpo.timezone
    )
      fail("Financial evidence uses a different reporting timezone.");
    for (const close of [baseline, current]) {
      const data = financialCloseEvidenceSchema.parse(close.evidence);
      const latest = await tx.pulseFinancialClose.findFirst({
        where: {
          ...scope,
          fromDate: data.window.from,
          throughDate: data.window.through,
        },
        orderBy: { version: "desc" },
      });
      if (!latest || latest.id !== close.id)
        fail("Financial evidence changed. Refresh before continuing.");
    }
    const from = reportingDate(action.start, access.bpo.timezone);
    const through = reportingDayOffset(
      reportingDate(action.end, access.bpo.timezone),
      -1,
    );
    if (binding.data.from !== from || binding.data.through !== through)
      fail("The observation period changed.");
    const comparison = compareFinancialEvidence({
      baseline: baseline.evidence,
      observed: current.evidence,
      start: from,
      through,
      frozenAt: binding.data.frozenAt,
      startAt: action.start.toISOString(),
    });
    if (!comparison) fail("Financial close evidence is not comparable.");
    const claim = await tx.pulseFinancialClaim.create({
      data: {
        ...scope,
        interventionId: action.id,
        version: input.version + 1,
        stage: "OBSERVATION",
        actorId: userId,
        detail: json({
          baselineCloseId: baseline.id,
          closeId: current.id,
          closeVersion: current.version,
          evidenceHash: current.evidenceHash,
          from,
          through,
          ...comparison,
        }),
      },
      select: { id: true, version: true },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "FINANCIAL_OBSERVATION_RECORDED",
      action.id,
      json({ closeId: current.id, claimId: claim.id }),
      action.accountId,
    );
    return claim;
  });
}

/** Bind source-backed baseline evidence before execution begins. */
export async function freezeFinancialBaseline(userId: string, input: Input) {
  return serial(async (tx) => {
    const action = await scopedIntervention(tx, input);
    const access = await accountAccess(
      userId,
      input.organizationId,
      action.accountId,
      undefined,
      tx,
    );
    if (!hasFinancialAttestation(access.grant.role, access.grant.duties))
      fail("Financial attestation access is required.");
    if (action.status !== "APPROVED" || +action.start <= Date.now())
      fail("A baseline must be frozen after approval and before execution.");
    if ((action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0))
      fail("Intervention outside your scope.");
    const allowed = access.grant.teamIds;
    if (
      allowed.length &&
      (!action.scenario.teamIds.length ||
        !action.scenario.teamIds.every((id) => allowed.includes(id)))
    )
      fail("Intervention outside your scope.");
    const claims = await tx.pulseFinancialClaim.findMany({
      where: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        interventionId: action.id,
      },
      orderBy: { version: "asc" },
    });
    if ((claims.at(-1)?.version ?? 0) !== input.version)
      fail("Stale financial review. Refresh before continuing.");
    const previousBinding = claims
      .filter((claim) => claim.stage === "BASELINE")
      .at(-1);
    if (previousBinding && claims.some((claim) => claim.stage !== "BASELINE"))
      fail("A financial baseline cannot be changed after observations exist.");
    const close = await tx.pulseFinancialClose.findFirst({
      where: {
        id: input.closeId,
        organizationId: input.organizationId,
        accountId: action.accountId,
      },
    });
    if (!close || +close.createdAt > Date.now())
      fail("Financial evidence unavailable.");
    await requireIndependentControllers(tx, action, [
      userId,
      close.controllerId,
    ]);
    const evidence = financialCloseEvidenceSchema.safeParse(close.evidence);
    if (!evidence.success || !evaluateClosedFinancialEvidence(close.evidence))
      fail("Incomplete financial evidence.");
    if (evidence.data.reportingTimezone !== access.bpo.timezone)
      fail("Financial evidence uses a different reporting timezone.");
    const latest = await tx.pulseFinancialClose.findFirst({
      where: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        fromDate: evidence.data.window.from,
        throughDate: evidence.data.window.through,
      },
      orderBy: { version: "desc" },
    });
    if (!latest || latest.id !== close.id)
      fail("Financial evidence changed. Refresh before continuing.");
    if (previousBinding) {
      const previous = bindingSchema.safeParse(previousBinding.detail);
      if (!previous.success || previous.data.closeId === close.id)
        fail("A financial baseline is already frozen.");
      const oldClose = await tx.pulseFinancialClose.findFirst({
        where: {
          id: previous.data.closeId,
          organizationId: input.organizationId,
          accountId: action.accountId,
        },
      });
      // A legacy baseline may lack posting status. Its immutable scope and
      // reporting basis can still authorize a corrected pre-execution binding;
      // its monetary values are never used for the new comparison.
      const oldEvidence = financialCloseEvidenceSchema
        .pick({
          window: true,
          currency: true,
          minorUnitExponent: true,
          reportingTimezone: true,
          scopes: true,
        })
        .safeParse(oldClose?.evidence);
      const scopeKeys = (items: typeof evidence.data.scopes) =>
        items
          .map((item) => JSON.stringify([item.accountId, item.teamId]))
          .sort();
      if (
        !oldClose ||
        !oldEvidence.success ||
        oldClose.evidenceHash !== previous.data.evidenceHash ||
        oldClose.version !== previous.data.closeVersion ||
        oldEvidence.data.window.from !== evidence.data.window.from ||
        oldEvidence.data.window.through !== evidence.data.window.through ||
        oldEvidence.data.currency !== evidence.data.currency ||
        oldEvidence.data.reportingTimezone !==
          evidence.data.reportingTimezone ||
        oldEvidence.data.minorUnitExponent !==
          evidence.data.minorUnitExponent ||
        JSON.stringify(scopeKeys(oldEvidence.data.scopes)) !==
          JSON.stringify(scopeKeys(evidence.data.scopes))
      )
        fail(
          "Corrected baseline must preserve the original period, currency and scope.",
        );
    }
    const scopes = evidence.data.scopes;
    const expectedTeams = [...action.scenario.teamIds].sort();
    const actualTeams = scopes
      .map((s) => s.teamId)
      .filter((id): id is string => !!id)
      .sort();
    const validScope =
      scopes.every((s) => s.accountId === action.accountId) &&
      (expectedTeams.length
        ? actualTeams.length === scopes.length &&
          JSON.stringify(actualTeams) === JSON.stringify(expectedTeams)
        : scopes.length === 1 && scopes[0]?.teamId === null);
    if (!validScope)
      fail("Financial evidence does not match the intervention scope.");
    const from = reportingDate(action.start, access.bpo.timezone);
    const through = reportingDayOffset(
      reportingDate(action.end, access.bpo.timezone),
      -1,
    );
    if (
      evidence.data.window.through >= from ||
      duration(evidence.data.window.from, evidence.data.window.through) !==
        duration(from, through)
    )
      fail("Financial baseline period is not comparable.");
    const claim = await tx.pulseFinancialClaim.create({
      data: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        interventionId: action.id,
        version: input.version + 1,
        stage: "BASELINE",
        actorId: userId,
        detail: json({
          closeId: close.id,
          closeVersion: close.version,
          evidenceHash: close.evidenceHash,
          frozenAt: new Date().toISOString(),
          from,
          through,
          ...(previousBinding ? { supersedes: previousBinding.id } : {}),
        }),
      },
      select: { id: true, version: true },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "FINANCIAL_BASELINE_FROZEN",
      action.id,
      json({
        closeId: close.id,
        closeVersion: close.version,
        claimId: claim.id,
      }),
      action.accountId,
    );
    return claim;
  });
}
