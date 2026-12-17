import { describe, expect, it } from "vitest";
import db from "@workspace/database/client";
import { readRecoveryBoard } from "./recovery-board";

const testDb = process.env.DATABASE_URL
  ? new URL(process.env.DATABASE_URL)
  : null;
const enabled =
  process.env.PULSE_LIVE_TESTS === "1" &&
  !!testDb &&
  ["localhost", "127.0.0.1", "[::1]"].includes(testDb.hostname) &&
  /^\/pul63[a-z0-9_-]*$/i.test(testDb.pathname);
describe.skipIf(!enabled)("recovery board with a large entry set", () => {
  it("still includes an older approved leave record beyond the normal UI limit", async () => {
    const org = await db.organization.findFirstOrThrow({
      where: { bpo: { is: { seeded: true } } },
    });
    const account = await db.clientAccount.findFirstOrThrow({
      where: { organizationId: org.id, name: "Meridian Healthcare" },
    });
    const user = await db.user.findFirstOrThrow({
      where: { email: "manager1@pulse-demo.test" },
    });
    const asha = await db.pulseWorker.findFirstOrThrow({
      where: {
        organizationId: org.id,
        accountId: account.id,
        externalId: "p1",
      },
    });
    const scope = {
      organizationId: org.id,
      accountId: account.id,
      operatingDate: "2026-11-09",
    };
    const marker = `pul63-load-${Date.now()}`;
    await db.pulseFrontlineEntry.create({
      data: {
        ...scope,
        demoRun: 0,
        kind: "LEAVE",
        status: "APPROVED",
        teamId: asha.teamId,
        workerId: asha.id,
        subject: marker,
        startsAt: new Date("2026-11-09T03:30:00Z"),
        endsAt: new Date("2026-11-09T05:30:00Z"),
        details: {},
        createdAt: new Date("2020-01-01T00:00:00Z"),
      },
    });
    try {
      await db.pulseFrontlineEntry.createMany({
        data: Array.from({ length: 1201 }, (_, index) => ({
          ...scope,
          demoRun: 0,
          kind: "CANDIDATE",
          status: "DRAFT",
          teamId: asha.teamId,
          subject: marker,
          details: { index },
        })),
      });
      const board = await readRecoveryBoard(user.id, scope);
      expect(
        board?.leave.some(
          (row) => row.workerId === asha.id && row.from === 0 && row.to === 120,
        ),
      ).toBe(true);
    } finally {
      await db.pulseFrontlineEntry.deleteMany({
        where: { ...scope, subject: marker },
      });
    }
  }, 120000);
});
