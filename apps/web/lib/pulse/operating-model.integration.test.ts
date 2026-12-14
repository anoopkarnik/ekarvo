import { randomUUID } from "node:crypto";
import db from "@workspace/database/client";
import { describe, expect, it } from "vitest";
import {
  readOperatingModel,
  registerOperatingBatch,
  saveOperatingPolicy,
} from "./operating-model";
import { previewOperatingCapacity } from "./operating-preview";

/* These fixtures write only to an explicitly selected, disposable local database. */
// eslint-disable-next-line turbo/no-undeclared-env-vars
const enabled = process.env.PULSE_OPERATING_MODEL_INTEGRATION === "1";
const hours = 3_600_000;
const turnTime = (days: number) =>
  ({ kind: "relative", amount: days, clock: "elapsed", unit: "days" }) as const;

describe.skipIf(!enabled)("operating model PostgreSQL integration", () => {
  it("persists scoped revisions and auditable batches, and invalidates a capacity preview", async () => {
    const database = new URL(process.env.DATABASE_URL ?? "");
    if (
      !["localhost", "127.0.0.1"].includes(database.hostname) ||
      !database.pathname.startsWith("/pulse_operating_")
    ) {
      throw new Error("Use a disposable local pulse_operating_ database.");
    }
    const owner = await db.user.findUniqueOrThrow({
      where: { email: "coo@pulse-demo.test" },
    });
    const manager = await db.user.findUniqueOrThrow({
      where: { email: "manager1@pulse-demo.test" },
    });
    const account = await db.clientAccount.findFirstOrThrow({
      where: { name: "Meridian Healthcare", archived: false },
    });
    const accountScope = {
      organizationId: account.organizationId,
      accountId: account.id,
    };
    const otherAccount = await db.clientAccount.findFirstOrThrow({
      where: {
        organizationId: account.organizationId,
        name: "Northstar Financial",
      },
    });
    const team = await db.pulseTeam.findFirstOrThrow({ where: accountScope });
    const bpo = await db.bpoProfile.findUniqueOrThrow({
      where: { organizationId: account.organizationId },
    });
    const reference = randomUUID();
    const worker = await db.pulseWorker.create({
      data: {
        ...accountScope,
        teamId: team.id,
        externalId: reference,
        name: "Operating fixture worker",
        hourlyRate: 1,
      },
    });
    const queue = await db.pulseWorkType.create({
      data: {
        ...accountScope,
        externalId: reference,
        name: `Integration queue ${reference}`,
        processId: team.processId,
        standardMinutes: 6,
        archetype: reference,
        queueTeams: {
          create: {
            team: { connect: { id: worker.teamId } },
            account: { connect: { id: account.id } },
          },
        },
      },
    });
    const selection = { ...accountScope, queueId: queue.id };
    const get = () => readOperatingModel(manager.id, selection);
    const policy = {
      ...selection,
      scope: "archetype" as const,
      policy: turnTime(7),
      reason: "Approved baseline",
    };
    await expect(saveOperatingPolicy(manager.id, policy)).rejects.toMatchObject(
      { code: "FORBIDDEN" },
    );
    await expect(
      readOperatingModel(manager.id, {
        organizationId: account.organizationId,
        accountId: otherAccount.id,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    const baseline = await saveOperatingPolicy(owner.id, policy);
    expect(await get()).toMatchObject({
      version: baseline.id,
      source: "archetype",
      policy: turnTime(7),
    });

    const input = {
      ...selection,
      units: 500,
      priority: 90,
      requestId: randomUUID(),
      subject: "Four-day batch",
      reason: "Approved priority receipt",
      policy: turnTime(4),
    };
    await expect(registerOperatingBatch(owner.id, input)).rejects.toMatchObject(
      { code: "FORBIDDEN" },
    );
    await expect(
      registerOperatingBatch(manager.id, { ...input, policy: turnTime(8) }),
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    const [first, retry] = await Promise.all([
      registerOperatingBatch(manager.id, input),
      registerOperatingBatch(manager.id, input),
    ]);
    const id = first.id;
    expect(retry.id).toBe(id);
    expect([first.duplicate, retry.duplicate].sort()).toEqual([false, true]);
    const audit = await db.pulseAuditEvent.findFirstOrThrow({
      where: {
        ...accountScope,
        entityId: id,
        action: "OPERATING_BATCH_REGISTERED",
      },
    });
    expect(audit.actorId).toBe(manager.id);
    const batch = (await get()).batches.find((row) => row.id === id)!;
    expect(batch).toMatchObject({
      units: 500,
      remainingUnits: 500,
      commitmentSource: "batch",
      policyVersion: baseline.id,
    });
    expect(batch.deadline).toEqual({
      kind: "known",
      dueAt: new Date(
        Date.parse(batch.arrivedAt) + 4 * 24 * hours,
      ).toISOString(),
    });

    const start = new Date(Date.now() + hours);
    const end = new Date(+start + 4 * hours);
    const operatingDate = start.toISOString().slice(0, 10);
    const schedule = {
      ...accountScope,
      demoRun: bpo.demoRun,
      operatingDate,
      teamId: worker.teamId,
      workerId: worker.id,
      workTypeId: queue.id,
    };
    await db.pulseFrontlineEntry.create({
      data: {
        ...schedule,
        kind: "SHIFT",
        status: "PUBLISHED",
        subject: "Projection fixture",
        startsAt: start,
        endsAt: end,
        details: {},
      },
    });
    await db.pulseFrontlineEntry.create({
      data: {
        ...schedule,
        kind: "LEAVE",
        status: "APPROVED",
        subject: "Leave fixture",
        startsAt: new Date(+start + hours),
        endsAt: new Date(+start + 2 * hours),
        details: {},
      },
    });

    const horizon = {
      ...selection,
      from: start.toISOString(),
      through: new Date(+start + 7 * 24 * hours).toISOString(),
    };
    const initial = await previewOperatingCapacity(manager.id, horizon);
    expect(initial.coverage).toMatchObject({
      publishedAssignments: 1,
      approvedLeaveIntervals: 1,
    });
    expect(initial.result.deadlineBuckets).toEqual([
      expect.objectContaining({
        dueUnits: 500,
        projectedOnTimeUnits: 30,
        unitsAtRisk: 470,
      }),
    ]);
    expect((await previewOperatingCapacity(manager.id, horizon)).token).toBe(
      initial.token,
    );
    await saveOperatingPolicy(owner.id, {
      ...policy,
      scope: "queue",
      policy: turnTime(5),
      reason: "Prospective change",
    });
    expect(
      (await previewOperatingCapacity(manager.id, horizon)).token,
    ).not.toBe(initial.token);
    expect(
      (await get()).batches.find((row) => row.id === id)?.deadline,
    ).toEqual(batch.deadline);
    const afterPolicy = await previewOperatingCapacity(manager.id, horizon);
    const later = await registerOperatingBatch(manager.id, {
      ...input,
      requestId: randomUUID(),
      subject: "New batch",
      units: 20,
      policy: undefined,
    });
    const laterBatch = (await get()).batches.find(
      (row) => row.id === later.id,
    )!;
    expect(laterBatch.deadline).toEqual({
      kind: "known",
      dueAt: new Date(
        Date.parse(laterBatch.arrivedAt) + 5 * 24 * hours,
      ).toISOString(),
    });
    expect(
      (await previewOperatingCapacity(manager.id, horizon)).token,
    ).not.toBe(afterPolicy.token);
    await saveOperatingPolicy(owner.id, {
      ...policy,
      scope: "queue",
      policy: { kind: "none" },
      reason: "Queue carries no default commitment",
    });
    const absolute = await registerOperatingBatch(manager.id, {
      ...input,
      requestId: randomUUID(),
      subject: "Deadline on undated queue",
      units: 12,
    });
    expect(
      (await get()).batches.find((row) => row.id === absolute.id)?.deadline
        .kind,
    ).toBe("known");
  }, 30_000);
});
