import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type dbType from "@workspace/database/client";
import { requireDisposablePulseDatabase } from "./disposable-db";
import { reportingDate, reportingDayOffset } from "./workspace-features";

const suite =
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  process.env.PUL66_LOCAL_FINANCE_CLAIMS === "1" ? describe : describe.skip;
let db: typeof dbType;
let finance: typeof import("./financial-claims");
let attest: typeof import("./financial-attestation").attestFinancialClose;
let org = "",
  accountId = "",
  controllerId = "",
  reviewerId = "",
  ownerId = "",
  teamId = "";
let controllerGrantId = "",
  reviewerGrantId = "",
  tempControllerDutyId = "",
  tempReviewerDutyId = "",
  oldControllerDuties: unknown,
  oldReviewerDuties: unknown,
  oldReviewerRole = "";
const actionIds: string[] = [],
  scenarioIds: string[] = [];
const source = `pul66-claim-local-${Date.now()}`;

suite("financial claim lifecycle on disposable local database", () => {
  beforeAll(async () => {
    requireDisposablePulseDatabase();
    db = (await import("@workspace/database/client")).default;
    finance = await import("./financial-claims");
    attest = (await import("./financial-attestation")).attestFinancialClose;
    const manager = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        role: "OPS_MANAGER",
        account: { archived: false, demoTier: "core" },
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true },
    });
    org = manager.organizationId;
    accountId = manager.accountId;
    reviewerId = manager.member.userId;
    reviewerGrantId = manager.id;
    oldReviewerDuties = manager.duties;
    oldReviewerRole = manager.role;
    const controller = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        organizationId: org,
        accountId,
        role: "COO_EXECUTIVE",
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true },
    });
    controllerId = controller.member.userId;
    controllerGrantId = controller.id;
    oldControllerDuties = controller.duties;
    const owner = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        organizationId: org,
        accountId,
        role: "TEAM_LEAD",
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true, teams: true },
    });
    ownerId = owner.member.userId;
    teamId = owner.teams[0]?.teamId ?? "";
    if (!teamId) throw new Error("Synthetic owner has no team.");
    await db.pulseAccountDutyGrant.updateMany({
      where: { grantId: { in: [controllerGrantId, reviewerGrantId] }, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokedBy: "test-setup",
        reason: "Temporary reset for financial-claims integration test",
      },
    });
    tempControllerDutyId = (
      await db.pulseAccountDutyGrant.create({
        data: {
          grantId: controllerGrantId,
          organizationId: org,
          accountId,
          duty: "FINANCE_CONTROLLER",
          grantedBy: "test-setup",
          reason: "Financial claims test controller",
        },
      })
    ).id;
    await db.pulseAccountGrant.update({
      where: { id: controllerGrantId },
      data: { duties: ["FINANCE_CONTROLLER"] },
    });
    tempReviewerDutyId = (
      await db.pulseAccountDutyGrant.create({
        data: {
          grantId: reviewerGrantId,
          organizationId: org,
          accountId,
          duty: "OUTCOME_REVIEWER",
          grantedBy: "test-setup",
          reason: "Financial claims test reviewer",
        },
      })
    ).id;
    await db.pulseAccountGrant.update({
      where: { id: reviewerGrantId },
      data: { role: "COO_EXECUTIVE", duties: ["OUTCOME_REVIEWER"] },
    });
  }, 60000);
  afterAll(async () => {
    vi.restoreAllMocks();
    if (!db) return;
    if (org && accountId) {
      const closes = await db.pulseFinancialClose.findMany({
        where: { organizationId: org, accountId, sourceRef: source },
        select: { id: true },
      });
      await db.pulseAuditEvent.deleteMany({
        where: {
          organizationId: org,
          entityId: { in: [...actionIds, ...closes.map((close) => close.id)] },
        },
      });
      await db.pulseFinancialClaim.deleteMany({
        where: {
          organizationId: org,
          accountId,
          interventionId: { in: actionIds },
        },
      });
      await db.pulseIntervention.deleteMany({
        where: { organizationId: org, id: { in: actionIds } },
      });
      await db.pulseScenario.deleteMany({
        where: { organizationId: org, id: { in: scenarioIds } },
      });
      await db.pulseFinancialClose.deleteMany({
        where: { organizationId: org, accountId, sourceRef: source },
      });
    }
    if (tempControllerDutyId || tempReviewerDutyId) {
      await db.pulseAccountDutyGrant.deleteMany({
        where: { id: { in: [tempControllerDutyId, tempReviewerDutyId].filter(Boolean) } },
      });
    }
    const { Prisma } = await import("@workspace/database/prisma");
    if (controllerGrantId)
      await db.pulseAccountGrant.update({
        where: { id: controllerGrantId },
        data: {
          duties:
            oldControllerDuties === null
              ? Prisma.DbNull
              : (oldControllerDuties as string[]),
        },
      });
    if (reviewerGrantId)
      await db.pulseAccountGrant.update({
        where: { id: reviewerGrantId },
        data: {
          role: oldReviewerRole as "OPS_MANAGER",
          duties:
            oldReviewerDuties === null
              ? Prisma.DbNull
              : (oldReviewerDuties as string[]),
        },
      });
    await db.$disconnect();
  }, 60000);
  it("persists baseline and observation, prevents concurrent overlapping verification, and records a reversal", async () => {
    const account = await db.clientAccount.findFirstOrThrow({
      where: { organizationId: org, id: accountId },
      include: { bpo: true },
    });
    const start = new Date(Date.now() + 3 * 86400000),
      end = new Date(+start + 30 * 86400000);
    const from = reportingDate(start, account.bpo.timezone),
      through = reportingDayOffset(
        reportingDate(end, account.bpo.timezone),
        -1,
      );
    const baselineFrom = reportingDayOffset(from, -60),
      baselineThrough = reportingDayOffset(from, -31);
    const evidence = (
      first: string,
      last: string,
      closedAt: string,
      suffix: string,
    ) => ({
      currency: "USD",
      minorUnitExponent: 2,
      complete: true,
      source,
      closedAt,
      window: { from: first, through: last },
      scopes: [{ accountId, teamId }],
      rows: [
        {
          id: `${source}-${suffix}-invoice`,
          sourceRef: `${source}-${suffix}-invoice`,
          kind: "INVOICE",
          status: "POSTED",
          accountId,
          teamId,
          date: first,
          amountMinor: 12000,
          currency: "USD",
          creditTreatment: "SEPARATE",
        },
        {
          id: `${source}-${suffix}-cost`,
          sourceRef: `${source}-${suffix}-cost`,
          kind: "COST",
          status: "POSTED",
          accountId,
          teamId,
          date: first,
          amountMinor: 2000,
          currency: "USD",
        },
      ],
    });
    const baseline = await attest(controllerId, {
      organizationId: org,
      accountId,
      version: 0,
      evidence: evidence(
        baselineFrom,
        baselineThrough,
        `${reportingDayOffset(baselineThrough, 1)}T00:00:00Z`,
        "baseline",
      ),
    });
    for (let i = 0; i < 2; i++) {
      const scenario = await db.pulseScenario.create({
        data: {
          organizationId: org,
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
          parameters: {},
          baseline: {},
          result: {},
        },
      });
      scenarioIds.push(scenario.id);
      const action = await db.pulseIntervention.create({
        data: {
          organizationId: org,
          accountId,
          ownerId,
          scenarioId: scenario.id,
          start,
          end,
          status: "APPROVED",
        },
      });
      actionIds.push(action.id);
      await db.pulseAuditEvent.create({
        data: {
          organizationId: org,
          accountId,
          actorId: ownerId,
          action: "APPROVED",
          entityId: action.id,
          detail: {},
        },
      });
      await finance.freezeFinancialBaseline(controllerId, {
        organizationId: org,
        id: action.id,
        closeId: baseline.id,
        version: 0,
      });
    }
    // This isolated claims suite starts from a completed operational review.
    const observation = { arrivals: 5, paidHours: 2 };
    await db.pulseIntervention.updateMany({
      where: { organizationId: org, accountId, id: { in: actionIds } },
      data: { status: "VERIFIED", observation },
    });
    await db.pulseAuditEvent.createMany({
      data: actionIds.map((entityId) => ({
        organizationId: org,
        accountId,
        entityId,
        actorId: reviewerId,
        action: "VERIFIED",
        detail: {
          evidenceReady: true,
          evidenceFingerprint: "a".repeat(64),
          observation,
        },
      })),
    });
    vi.spyOn(Date, "now").mockReturnValue(+end + 2 * 86400000);
    const observed = await attest(controllerId, {
      organizationId: org,
      accountId,
      version: 0,
      evidence: evidence(
        from,
        through,
        `${reportingDayOffset(through, 1)}T00:00:00Z`,
        "observed",
      ),
    });
    for (const id of actionIds)
      await finance.recordFinancialObservation(controllerId, {
        organizationId: org,
        id,
        closeId: observed.id,
        version: 1,
      });
    const results = await Promise.allSettled(
      actionIds.map((id) =>
        finance.verifyFinancialClaim(reviewerId, {
          organizationId: org,
          id,
          version: 2,
          rationale: "Checked the close and matched scope",
        }),
      ),
    );
    const success = results.find((result) => result.status === "fulfilled");
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
    if (success?.status !== "fulfilled")
      throw new Error("No successful verification.");
    const verified = await db.pulseFinancialClaim.findUniqueOrThrow({
      where: { id: success.value.id },
    });
    await finance.reverseFinancialClaim(reviewerId, {
      organizationId: org,
      id: verified.interventionId,
      targetId: verified.id,
      version: 3,
      rationale: "Correct source needed",
    });
    expect(
      await db.pulseFinancialClaim.count({
        where: {
          organizationId: org,
          interventionId: verified.interventionId,
          stage: "REVERSED",
        },
      }),
    ).toBe(1);
  }, 60000);
});
