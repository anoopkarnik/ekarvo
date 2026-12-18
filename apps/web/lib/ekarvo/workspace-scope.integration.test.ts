import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import db from "@workspace/database/client";
import { requireDisposablePulseDatabase } from "@/lib/pulse/disposable-db";
import { getEnterpriseWorkspaceSnapshot } from "./workspace-service";

it.skipIf(process.env.PULSE_LIVE_TESTS !== "1")("keeps Home, notifications and search inside the current session and demo run", async () => {
  requireDisposablePulseDatabase();
  const org = await db.organization.findFirstOrThrow({
    where: { bpo: { is: { seeded: true } } }, include: { bpo: true },
  });
  const account = await db.clientAccount.findFirstOrThrow({
    where: { organizationId: org.id, name: "Meridian Healthcare" },
  });
  const user = async (key: string) => db.user.findUniqueOrThrow({
    where: { email: key + "@pulse-demo.test" },
    select: { id: true, email: true, name: true },
  });
  const manager = await user("manager1");
  const snapshot = async (key: string, organizationId: string | null = org.id) => {
    const actor = await user(key);
    return getEnterpriseWorkspaceSnapshot({ userId: actor.id, email: actor.email, name: actor.name, organizationId });
  };
  const prefix = randomUUID();
  const scope = { organizationId: org.id, accountId: account.id };
  const period = { start: new Date("2026-11-01"), end: new Date("2026-11-09") };
  const statuses = [...Array<string>(16).fill("IN_PROGRESS"), "APPROVED", "COMPLETED", "RETURNED", "VERIFIED", "CANCELLED", "REJECTED"];
  const rows = [...statuses, "PROPOSED"].map((status, index) => ({
    ...scope, ...period, status, id: prefix + index, ownerId: manager.id, scenarioId: prefix + index,
  }));
  const before = (await snapshot("manager1")).accounts.find(a => a.accountId === account.id)!;
  try {
    await db.pulseScenario.createMany({ data: rows.map(({ id }, index) => ({
      ...scope, ...period, id, creatorId: manager.id, workflow: "SERVICE_RECOVERY",
      name: id, teamIds: [], calculatorVersion: "scope-test", accountRevision: 1,
      demoRun: org.bpo!.demoRun + Number(index === statuses.length),
      parameters: {}, baseline: {}, result: { margin: 54321 },
    })) });
    await db.pulseIntervention.createMany({ data: rows });
    const home = await snapshot("manager1");
    const totals = home.accounts.find(a => a.accountId === account.id)!;
    expect(totals.activeInterventions).toBe(before.activeInterventions! + 19);
    expect(totals.verifiedOutcomes).toBe(before.verifiedOutcomes! + 1);
    expect(home.decisionInbox.filter(d => d.id.startsWith(prefix))).toHaveLength(19);
    expect(home.replayTimeline).toHaveLength(8);
    expect(JSON.stringify(home)).not.toContain(rows.at(-1)!.id);
    for (const key of ["asha", "teamlead01", "itadmin"]) {
      const restricted = await snapshot(key);
      expect(JSON.stringify(restricted)).not.toContain(prefix);
      expect(restricted.decisionInbox).toEqual([]);
      expect(restricted.accounts.every(a => a.activeInterventions === null)).toBe(true);
    }
    for (const other of [null, randomUUID()]) {
      const hidden = await snapshot("manager1", other);
      expect(hidden.accounts).toEqual([]);
      expect(hidden.notifications).toEqual([]);
    }
  } finally {
    await db.pulseIntervention.deleteMany({ where: { ...scope, id: { startsWith: prefix } } });
    await db.pulseScenario.deleteMany({ where: { ...scope, id: { startsWith: prefix } } });
  }
}, 30000);
