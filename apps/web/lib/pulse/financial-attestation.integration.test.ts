import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type dbType from "@workspace/database/client";
import { requireDisposablePulseDatabase } from "./disposable-db";

// This test is destructive only to its own synthetic rows, in one local DB.
const suite =
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  process.env.PUL66_LOCAL_FINANCE === "1" ? describe : describe.skip;
let db: typeof dbType;
let attest: typeof import("./financial-attestation").attestFinancialClose;
let grantId = "",
  tempDutyGrantId = "",
  originalDuties: unknown,
  organizationId = "",
  accountId = "",
  userId = "";
const source = `pul66-local-finance-${Date.now()}`;

suite("financial attestation on disposable local database", () => {
  beforeAll(async () => {
    requireDisposablePulseDatabase();
    db = (await import("@workspace/database/client")).default;
    attest = (await import("./financial-attestation")).attestFinancialClose;
    const grant = await db.pulseAccountGrant.findFirstOrThrow({
      where: {
        role: "COO_EXECUTIVE",
        account: { archived: false, demoTier: "core" },
        member: { user: { email: { endsWith: "@pulse-demo.test" } } },
      },
      include: { member: true },
    });
    grantId = grant.id;
    originalDuties = grant.duties;
    organizationId = grant.organizationId;
    accountId = grant.accountId;
    userId = grant.member.userId;
    await db.pulseAccountDutyGrant.updateMany({
      where: { grantId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revokedBy: "test-setup",
        reason: "Temporary reset for financial-attestation integration test",
      },
    });
    const tempDuty = await db.pulseAccountDutyGrant.create({
      data: {
        grantId,
        organizationId,
        accountId,
        duty: "FINANCE_CONTROLLER",
        grantedBy: "test-setup",
        reason: "Financial attestation test controller",
      },
    });
    tempDutyGrantId = tempDuty.id;
    await db.pulseAccountGrant.update({
      where: { id: grantId },
      data: { duties: ["FINANCE_CONTROLLER"] },
    });
  }, 60000);
  afterAll(async () => {
    if (!db) return;
    if (organizationId && accountId) {
      const closes = await db.pulseFinancialClose.findMany({
        where: { organizationId, accountId, sourceRef: source },
        select: { id: true },
      });
      await db.pulseAuditEvent.deleteMany({
        where: {
          organizationId,
          entityId: { in: closes.map((close) => close.id) },
        },
      });
      await db.pulseFinancialClose.deleteMany({
        where: { organizationId, accountId, sourceRef: source },
      });
    }
    if (tempDutyGrantId) {
      await db.pulseAccountDutyGrant.deleteMany({
        where: { id: tempDutyGrantId },
      });
    }
    if (grantId) {
      const { Prisma } = await import("@workspace/database/prisma");
      await db.pulseAccountGrant.update({
        where: { id: grantId },
        data: {
          duties:
            originalDuties === null
              ? Prisma.DbNull
              : (originalDuties as string[]),
        },
      });
    }
    await db.$disconnect();
  });
  it("permits only one concurrent first attestation and rejects stale retries", async () => {
    const from = "1901-01-01",
      through = "1901-01-31";
    const evidence = {
      currency: "USD",
      minorUnitExponent: 2,
      complete: true,
      source,
      closedAt: "1901-02-01T00:00:00Z",
      window: { from, through },
      scopes: [{ accountId, teamId: null }],
      rows: [
        {
          id: `${source}-invoice`,
          sourceRef: `${source}-invoice`,
          kind: "INVOICE",
          status: "POSTED",
          accountId,
          teamId: null,
          date: from,
          amountMinor: 10000,
          currency: "USD",
          creditTreatment: "SEPARATE",
        },
        {
          id: `${source}-cost`,
          sourceRef: `${source}-cost`,
          kind: "COST",
          status: "POSTED",
          accountId,
          teamId: null,
          date: from,
          amountMinor: 2000,
          currency: "USD",
        },
      ],
    };
    const input = { organizationId, accountId, version: 0, evidence };
    const results = await Promise.allSettled([
      attest(userId, input),
      attest(userId, input),
    ]);
    const successes = results.filter((result) => result.status === "fulfilled");
    expect(
      successes,
      JSON.stringify(
        results
          .filter((result) => result.status === "rejected")
          .map((result) => String(result.reason)),
      ),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
    await expect(attest(userId, input)).rejects.toThrow(/stale/i);
    expect(
      await db.pulseFinancialClose.count({
        where: { organizationId, accountId, sourceRef: source },
      }),
    ).toBe(1);
  }, 60000);
});
