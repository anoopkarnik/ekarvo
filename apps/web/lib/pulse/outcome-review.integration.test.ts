import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type dbType from "@workspace/database/client";
import { requireDisposablePulseDatabase } from "./disposable-db";

// Notifications are intentionally isolated; the database and workflow are real.
vi.mock("./notifications", () => ({ notifyActionOwner: vi.fn() }));
// This explicit opt-in is only used by this disposable-database integration test.
// eslint-disable-next-line turbo/no-undeclared-env-vars
const enabled = process.env.PUL66_LOCAL_INTEGRATION === "1";
const suite = enabled ? describe : describe.skip;
let db: typeof dbType;
let review: typeof import("./outcome-review");
let orgId = "",
  accountId = "",
  actionId = "",
  scenarioId = "";
let ownerId = "",
  reviewerId = "",
  approverId = "",
  reviewerGrantId = "",
  tempDutyGrantId = "";
let oldReviewerDuties: unknown = null;
const source = `pul66-integration-${Date.now()}`;
const start = new Date("2020-01-08T00:00:00Z");
const end = new Date("2020-01-15T00:00:00Z");
const baseline = {
  backlog: 4,
  evidence: {
    start: "2019-12-01T00:00:00.000Z",
    end: "2019-12-31T00:00:00.000Z",
    rawRecords: 2,
    calculatorVersion: "pulse-raw-v1",
  },
};

suite("outcome review on a disposable local database", () => {
  beforeAll(async () => {
    requireDisposablePulseDatabase();
    db = (await import("@workspace/database/client")).default;
    review = await import("./outcome-review");
    const owner = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        role: "OPS_MANAGER",
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true },
    });
    orgId = owner.organizationId;
    accountId = owner.accountId;
    ownerId = owner.member.userId;
    const reviewer = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        organizationId: orgId,
        accountId,
        role: "COO_EXECUTIVE",
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true },
    });
    reviewerId = reviewer.member.userId;
    reviewerGrantId = reviewer.id;
    oldReviewerDuties = reviewer.duties;
    await db.pulseAccountDutyGrant.updateMany({
      where: { grantId: reviewerGrantId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokedBy: "test-setup",
        reason: "Temporary reset for outcome-review integration test",
      },
    });
    const tempDuty = await db.pulseAccountDutyGrant.create({
      data: {
        grantId: reviewerGrantId,
        organizationId: orgId,
        accountId,
        duty: "OUTCOME_REVIEWER",
        grantedBy: "test-setup",
        reason: "Outcome-review integration test reviewer",
      },
    });
    tempDutyGrantId = tempDuty.id;
    await db.pulseAccountGrant.update({
      where: { id: reviewerGrantId },
      data: { duties: ["OUTCOME_REVIEWER"] },
    });
    const approver = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        organizationId: orgId,
        accountId,
        role: "TEAM_LEAD",
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true, teams: true },
    });
    approverId = approver.member.userId;
    const teamId = approver.teams[0]?.teamId;
    if (!teamId) throw new Error("Demo approver has no assigned team.");
    const account = await db.clientAccount.findFirstOrThrow({
      where: { id: accountId, organizationId: orgId },
      include: { bpo: true },
    });
    const scenario = await db.pulseScenario.create({
      data: {
        organizationId: orgId,
        accountId,
        creatorId: ownerId,
        name: source,
        workflow: "SERVICE_RECOVERY",
        teamIds: [teamId],
        demoRun: account.bpo.demoRun,
        calculatorVersion: "pulse-raw-v1",
        accountRevision: account.revision,
        start,
        end,
        createdAt: new Date("2020-01-01T00:00:00Z"),
        parameters: {},
        baseline,
        result: {},
      },
    });
    scenarioId = scenario.id;
    const action = await db.pulseIntervention.create({
      data: {
        organizationId: orgId,
        accountId,
        ownerId,
        scenarioId,
        start,
        end,
        status: "COMPLETED",
      },
    });
    actionId = action.id;
    await db.pulseAuditEvent.create({
      data: {
        organizationId: orgId,
        accountId,
        actorId: approverId,
        action: "APPROVED",
        entityId: actionId,
        detail: {},
      },
    });
    await db.pulseRecord.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          teamId,
          source,
          externalId: "work",
          kind: "WORK_ITEM",
          occurredAt: new Date("2020-01-09T00:00:00Z"),
          payload: { arrivedAt: "2020-01-09T00:00:00Z" },
          fingerprint: "test-work",
        },
        {
          organizationId: orgId,
          accountId,
          teamId,
          source,
          externalId: "time",
          kind: "TIME_ENTRY",
          occurredAt: new Date("2020-01-09T00:00:00Z"),
          payload: { hours: 2, category: "PRODUCTIVE" },
          fingerprint: "test-time",
        },
      ],
    });
  }, 60000);
  afterAll(async () => {
    if (!db) return;
    if (actionId) {
      await db.pulseAuditEvent.deleteMany({
        where: { organizationId: orgId, entityId: actionId },
      });
      await db.pulseIntervention.deleteMany({
        where: { id: actionId, organizationId: orgId },
      });
    }
    if (scenarioId)
      await db.pulseScenario.deleteMany({
        where: { id: scenarioId, organizationId: orgId },
      });
    if (accountId)
      await db.pulseRecord.deleteMany({
        where: { organizationId: orgId, accountId, source },
      });
    if (tempDutyGrantId) {
      await db.pulseAccountDutyGrant.deleteMany({
        where: { id: tempDutyGrantId },
      });
    }
    if (reviewerGrantId) {
      const { Prisma } = await import("@workspace/database/prisma");
      await db.pulseAccountGrant.update({
        where: { id: reviewerGrantId },
        data: {
          duties:
            oldReviewerDuties === null
              ? Prisma.DbNull
              : (oldReviewerDuties as string[]),
        },
      });
    }
    await db.$disconnect();
  });
  it("persists return, resubmission, insufficient evidence and independent verification without changing the baseline", async () => {
    const key = { organizationId: orgId, id: actionId };
    let initial = await review.outcomeReviewDetails(reviewerId, key);
    expect(initial.baselineValid).toBe(true);
    expect(initial.evidenceReady).toBe(true);
    await expect(
      review.reviewOutcome(ownerId, {
        ...key,
        version: initial.version,
        decision: "RETURN",
        rationale: "Owner cannot review",
        correctiveAction: "Add evidence",
        evidenceRevision: initial.evidenceRevision,
        evidenceFingerprint: initial.evidenceFingerprint,
      }),
    ).rejects.toThrow(/reviewer/i);
    await expect(
      review.reviewOutcome(approverId, {
        ...key,
        version: initial.version,
        decision: "VERIFY",
        rationale: "Approver cannot review",
        evidenceRevision: initial.evidenceRevision,
        evidenceFingerprint: initial.evidenceFingerprint,
      }),
    ).rejects.toThrow(/reviewer/i);
    await expect(
      review.outcomeReviewDetails(reviewerId, {
        ...key,
        organizationId: "other-tenant",
      }),
    ).rejects.toThrow();
    await db.pulseRecord.updateMany({
      where: { organizationId: orgId, accountId, source, externalId: "time" },
      data: { payload: { hours: 4, category: "PRODUCTIVE" } },
    });
    expect(
      (await db.pulseScenario.findUniqueOrThrow({ where: { id: scenarioId } }))
        .baseline,
    ).toEqual(baseline);
    await expect(
      review.reviewOutcome(reviewerId, {
        ...key,
        version: initial.version,
        decision: "RETURN",
        rationale: "Evidence changed",
        correctiveAction: "Review again",
        evidenceRevision: initial.evidenceRevision,
        evidenceFingerprint: initial.evidenceFingerprint,
      }),
    ).rejects.toThrow(/evidence changed/i);
    initial = await review.outcomeReviewDetails(reviewerId, key);
    await review.reviewOutcome(reviewerId, {
      ...key,
      version: initial.version,
      decision: "RETURN",
      rationale: "Clarify evidence",
      correctiveAction: "Attach source",
      evidenceRevision: initial.evidenceRevision,
      evidenceFingerprint: initial.evidenceFingerprint,
    });
    const returned = await review.outcomeReviewDetails(reviewerId, key);
    expect(returned.history.map((entry) => entry.action)).toEqual(["RETURNED"]);
    await expect(
      review.resubmitOutcome(reviewerId, { ...key, version: returned.version }),
    ).rejects.toThrow(/owner/i);
    await review.resubmitOutcome(ownerId, {
      ...key,
      version: returned.version,
    });
    const second = await review.outcomeReviewDetails(reviewerId, key);
    await expect(
      review.reviewOutcome(reviewerId, {
        ...key,
        version: initial.version,
        decision: "VERIFY",
        rationale: "stale",
        evidenceRevision: second.evidenceRevision,
        evidenceFingerprint: second.evidenceFingerprint,
      }),
    ).rejects.toThrow(/stale/i);
    await review.reviewOutcome(reviewerId, {
      ...key,
      version: second.version,
      decision: "INSUFFICIENT_EVIDENCE",
      rationale: "Need confirmation",
      evidenceRevision: second.evidenceRevision,
      evidenceFingerprint: second.evidenceFingerprint,
    });
    const insufficient = await review.outcomeReviewDetails(reviewerId, key);
    expect(
      (
        await db.pulseIntervention.findUniqueOrThrow({
          where: { id: actionId },
        })
      ).status,
    ).toBe("INSUFFICIENT_EVIDENCE");
    await review.resubmitOutcome(ownerId, {
      ...key,
      version: insufficient.version,
    });
    const ready = await review.outcomeReviewDetails(reviewerId, key);
    await review.reviewOutcome(reviewerId, {
      ...key,
      version: ready.version,
      decision: "VERIFY",
      rationale: "Evidence checked",
      evidenceRevision: ready.evidenceRevision,
      evidenceFingerprint: ready.evidenceFingerprint,
    });
    const verified = await review.outcomeReviewDetails(reviewerId, key);
    expect(
      (
        await db.pulseIntervention.findUniqueOrThrow({
          where: { id: actionId },
        })
      ).status,
    ).toBe("VERIFIED");
    expect(verified.history.map((entry) => entry.action)).toEqual([
      "RETURNED",
      "RESUBMITTED",
      "INSUFFICIENT_EVIDENCE",
      "RESUBMITTED",
      "VERIFIED",
    ]);
    expect(
      (await db.pulseScenario.findUniqueOrThrow({ where: { id: scenarioId } }))
        .baseline,
    ).toEqual(baseline);
    await expect(
      review.reviewOutcome(reviewerId, {
        ...key,
        version: ready.version,
        decision: "VERIFY",
        rationale: "duplicate",
        evidenceRevision: ready.evidenceRevision,
        evidenceFingerprint: ready.evidenceFingerprint,
      }),
    ).rejects.toThrow(/stale/i);
  }, 60000);
});
