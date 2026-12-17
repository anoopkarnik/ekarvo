import { TRPCError } from "@trpc/server";
import { createHash } from "node:crypto";
import { accountAccess, audit, json, serial, type Tx } from "./access";
import { calculateMetrics } from "./metrics";
import { canVerifyOutcome } from "./policy";
import { activeRunEvidence } from "./workspace-features";

function fail(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

type Key = { organizationId: string; id: string };
type Versioned = Key & { version: number };
type Review = Versioned & {
  decision: "VERIFY" | "RETURN" | "INSUFFICIENT_EVIDENCE";
  rationale: string;
  correctiveAction?: string;
  evidenceRevision?: number;
  evidenceFingerprint?: string;
};

async function scoped(tx: Tx, userId: string, input: Key) {
  const action = await tx.pulseIntervention.findFirst({
    where: { id: input.id, organizationId: input.organizationId },
    include: { scenario: true },
  });
  if (!action) fail("Intervention unavailable.");
  const access = await accountAccess(
    userId,
    input.organizationId,
    action.accountId,
    undefined,
    tx,
  );
  const allowed = access.grant.teamIds;
  if (
    (action.scenario.demoRun ?? 0) !== (access.bpo.demoRun ?? 0) ||
    (allowed.length > 0 &&
      (!action.scenario.teamIds.length ||
        !action.scenario.teamIds.every((id) => allowed.includes(id)))) ||
    (!access.financial && action.scenario.workflow === "MARGIN_RECOVERY")
  )
    fail("Intervention outside your scope.");
  return { action, access };
}

function validBaseline(action: Awaited<ReturnType<typeof scoped>>["action"]) {
  const base = action.scenario.baseline as {
    evidence?: { start?: unknown; end?: unknown; rawRecords?: unknown };
  } | null;
  const evidence = base?.evidence;
  const start =
    typeof evidence?.start === "string" ? Date.parse(evidence.start) : NaN;
  const end =
    typeof evidence?.end === "string" ? Date.parse(evidence.end) : NaN;
  return (
    Number.isFinite(start) &&
    Number.isFinite(end) &&
    start < end &&
    end <= +action.start &&
    end <= +action.scenario.createdAt &&
    +action.scenario.createdAt < +action.start &&
    typeof evidence?.rawRecords === "number" &&
    evidence.rawRecords > 0
  );
}

async function approvalActor(tx: Tx, organizationId: string, id: string) {
  return tx.pulseAuditEvent.findFirst({
    where: { organizationId, entityId: id, action: "APPROVED" },
    orderBy: { createdAt: "desc" },
    select: { actorId: true },
  });
}

async function observed(
  tx: Tx,
  action: Awaited<ReturnType<typeof scoped>>["action"],
  run: number,
) {
  const scope = {
    organizationId: action.organizationId,
    accountId: action.accountId,
  };
  const teams = action.scenario.teamIds;
  const [facts, types] = await Promise.all([
    tx.pulseRecord.findMany({
      where: {
        ...scope,
        ...activeRunEvidence(run),
        ...(teams.length ? { teamId: { in: teams } } : {}),
      },
      orderBy: { id: "asc" },
    }),
    tx.pulseWorkType.findMany({
      where: {
        ...scope,
        ...(teams.length
          ? { process: { teams: { some: { id: { in: teams } } } } }
          : {}),
      },
      orderBy: { id: "asc" },
    }),
  ]);
  const actual = calculateMetrics(facts, types, {
    start: action.start,
    end: action.end,
    asOf: new Date(),
  });
  const inPeriod = (date: Date) =>
    +date >= +action.start && +date < +action.end;
  const hasWorkEvidence = facts.some((f) => {
    if (f.kind !== "WORK_ITEM") return false;
    const payload = f.payload as Record<string, unknown>;
    return (
      inPeriod(f.occurredAt) ||
      ["arrivedAt", "completedAt", "dueAt"].some(
        (key) =>
          typeof payload?.[key] === "string" &&
          inPeriod(new Date(payload[key] as string)),
      )
    );
  });
  const hasTimeEvidence = facts.some(
    (f) => f.kind === "TIME_ENTRY" && inPeriod(f.occurredAt),
  );
  const inputsDigest = createHash("sha256")
    .update(JSON.stringify({ facts, types }))
    .digest("hex");
  return {
    actual,
    evidenceReady: hasWorkEvidence && hasTimeEvidence && actual.paidHours > 0,
    inputsDigest,
  };
}

function fingerprint(
  action: Awaited<ReturnType<typeof scoped>>["action"],
  revision: number,
  outcome: Awaited<ReturnType<typeof observed>>,
) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        baseline: action.scenario.baseline,
        revision,
        ...outcome,
      }),
    )
    .digest("hex");
}

export async function outcomeReviewDetails(userId: string, input: Key) {
  return serial(async (tx) => {
    const { action, access } = await scoped(tx, userId, input);
    const approval = await approvalActor(tx, input.organizationId, action.id);
    const observationClosed = action.end <= new Date();
    const savedSnapshot =
      ["VERIFIED", "RETURNED", "INSUFFICIENT_EVIDENCE"].includes(
        action.status,
      ) && action.observation;
    const outcome = savedSnapshot
      ? null
      : await observed(tx, action, access.bpo.demoRun);
    const actual = outcome?.actual ?? null;
    const history = await tx.pulseAuditEvent.findMany({
      where: {
        organizationId: input.organizationId,
        accountId: action.accountId,
        entityId: action.id,
        action: {
          in: ["VERIFIED", "RETURNED", "INSUFFICIENT_EVIDENCE", "RESUBMITTED"],
        },
      },
      select: { action: true, actorId: true, createdAt: true, detail: true },
      orderBy: { createdAt: "asc" },
    });
    const latestReview = [...history]
      .reverse()
      .find((event) => event.action === action.status);
    const reviewDetail = latestReview?.detail as
      | { evidenceReady?: unknown }
      | undefined;
    const evidenceReady =
      outcome?.evidenceReady ??
      (reviewDetail?.evidenceReady === true || action.status === "VERIFIED");
    const observation = savedSnapshot ? action.observation : actual;
    let safeObservation = observation as Record<string, unknown> | null;
    if (safeObservation && !access.financial) {
      safeObservation = { ...safeObservation };
      delete safeObservation.finance;
    }
    return {
      version: action.version,
      evidenceRevision: access.account.revision,
      evidenceFingerprint: outcome
        ? fingerprint(action, access.account.revision, outcome)
        : "",
      observation: safeObservation,
      baselineValid: validBaseline(action),
      evidenceReady: observationClosed && evidenceReady,
      observationClosed,
      canReview:
        action.status === "COMPLETED" &&
        !!approval &&
        canVerifyOutcome(access.grant.role, access.grant.duties, {
          isOwner: action.ownerId === userId,
          isApprover: approval.actorId === userId,
          isProposer: action.scenario.creatorId === userId,
        }),
      history: history.map((event) => {
        if (
          !event.detail ||
          typeof event.detail !== "object" ||
          Array.isArray(event.detail)
        )
          return event;
        const detail = { ...event.detail } as Record<string, unknown>;
        delete detail.observation;
        return { ...event, detail };
      }),
    };
  });
}

export async function reviewOutcome(userId: string, input: Review) {
  const rationale = input.rationale.trim();
  const correctiveAction = input.correctiveAction?.trim();
  if (!rationale || rationale.length > 2000)
    fail("A review rationale is required.");
  if (
    input.decision === "RETURN" &&
    (!correctiveAction || correctiveAction.length > 2000)
  )
    fail("Corrective action is required for a return.");
  const committed = await serial(async (tx) => {
    const { action, access } = await scoped(tx, userId, input);
    if (action.version !== input.version || action.status !== "COMPLETED")
      fail("Invalid or stale review.");
    const approval = await approvalActor(tx, input.organizationId, action.id);
    if (
      !approval ||
      !canVerifyOutcome(access.grant.role, access.grant.duties, {
        isOwner: action.ownerId === userId,
        isApprover: approval.actorId === userId,
        isProposer: action.scenario.creatorId === userId,
      })
    )
      fail("Independent outcome reviewer access is required.");
    const status =
      input.decision === "VERIFY"
        ? "VERIFIED"
        : input.decision === "RETURN"
          ? "RETURNED"
          : "INSUFFICIENT_EVIDENCE";
    const outcome = await observed(tx, action, access.bpo.demoRun);
    const snapshot = outcome.actual;
    const evidenceFingerprint = fingerprint(
      action,
      access.account.revision,
      outcome,
    );
    if (action.end > new Date()) fail("Observation window is still open.");
    if (
      input.evidenceRevision === undefined ||
      input.evidenceRevision !== access.account.revision ||
      !input.evidenceFingerprint ||
      input.evidenceFingerprint !== evidenceFingerprint
    )
      fail("Evidence changed. Refresh the review before submitting.");
    if (input.decision === "VERIFY") {
      if (!validBaseline(action))
        fail("The frozen baseline is unavailable or cannot be validated.");
      if (!outcome.evidenceReady) fail("Insufficient observed records.");
      await tx.pulseReservation.updateMany({
        where: { interventionId: action.id },
        data: { released: true },
      });
    }
    await tx.pulseIntervention.update({
      where: { id: action.id, version: input.version },
      data: { status, version: { increment: 1 }, observation: json(snapshot) },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      status,
      action.id,
      json({
        previous: action.status,
        rationale,
        ...(correctiveAction ? { correctiveAction } : {}),
        evidenceRevision: access.account.revision,
        evidenceFingerprint,
        evidenceReady: action.end <= new Date() && outcome.evidenceReady,
        observation: snapshot,
      }),
      action.accountId,
    );
    return {
      organizationId: input.organizationId,
      accountId: action.accountId,
      ownerId: action.ownerId,
      id: action.id,
      version: action.version + 1,
      status,
    };
  });
  const { notifyActionOwner } = await import("./notifications");
  await notifyActionOwner(committed);
  return { success: true };
}

export async function resubmitOutcome(userId: string, input: Versioned) {
  return serial(async (tx) => {
    const { action } = await scoped(tx, userId, input);
    if (
      action.version !== input.version ||
      !["RETURNED", "INSUFFICIENT_EVIDENCE"].includes(action.status)
    )
      fail("Invalid or stale resubmission.");
    if (action.ownerId !== userId)
      fail("Only the intervention owner can resubmit.");
    await tx.pulseIntervention.update({
      where: { id: action.id, version: input.version },
      data: { status: "COMPLETED", version: { increment: 1 } },
    });
    await audit(
      tx,
      input.organizationId,
      userId,
      "RESUBMITTED",
      action.id,
      { previous: action.status },
      action.accountId,
    );
    return { success: true };
  });
}
