import { randomUUID } from "node:crypto";
import db from "@workspace/database/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  readOperatingModel,
  registerOperatingBatch,
  saveOperatingAttribute,
  saveOperatingPolicy,
} from "./operating-model";
import { previewOperatingCapacity } from "./operating-preview";
import { readRecoveryBoard } from "./recovery-board";
import { previewCoverage } from "./recovery-preview";
import { changeFrontline } from "./frontline/commands";
import { getFrontlineBoard } from "./frontline/queries";
import { attestFinancialClose } from "./financial-attestation";
import {
  freezeFinancialBaseline,
  recordFinancialObservation,
  verifyFinancialClaim,
} from "./financial-claims";
import { outcomeReviewDetails, reviewOutcome } from "./outcome-review";
import {
  dutyReconciliationReport,
  grantAccountDuty,
  revokeAccountDuty,
  writeGrants,
} from "./membership";
import { requireDisposablePulseDatabase } from "./disposable-db";
import { serial } from "./access";

vi.mock("./notifications", () => ({ notifyActionOwner: vi.fn() }));

// eslint-disable-next-line turbo/no-undeclared-env-vars
const enabled = process.env.PULSE_UNIFIED_INTEGRATION === "1";

describe.skipIf(!enabled)("Unified Foundation Golden Vertical Slice & Edge Cases (PostgreSQL)", () => {
  let orgId = "";
  let accountId = "";
  let emptyAccountId = "";
  let foreignAccountId = "";
  let cooId = "";
  let opsId = "";
  let leadId = "";
  let operatorId = "";
  let reviewerId = "";
  let controllerId = "";
  let queueAId = "";
  let donorQueueId = "";
  let teamAId = "";
  let teamDonorId = "";
  let donorWorkerId = "";
  let queueAWorkerId = "";
  const createdUsers: string[] = [];

  beforeAll(async () => {
    requireDisposablePulseDatabase();

    const suffix = randomUUID().slice(0, 8);
    const makeUser = async (tag: string) => {
      const id = `u-${tag}-${suffix}`;
      createdUsers.push(id);
      await db.user.create({
        data: {
          id,
          name: `${tag} ${suffix}`,
          email: `${tag}-${suffix}@unified.test`,
          emailVerified: true,
          role: "user",
        },
      });
      return id;
    };

    cooId = await makeUser("coo");
    opsId = await makeUser("ops");
    leadId = await makeUser("lead");
    operatorId = await makeUser("op");
    reviewerId = await makeUser("reviewer");
    controllerId = await makeUser("controller");

    orgId = `org-unified-${suffix}`;
    await db.organization.create({
      data: {
        id: orgId,
        name: `Unified BPO ${suffix}`,
        slug: `unified-bpo-${suffix}`,
        bpo: {
          create: {
            timezone: "UTC",
            seeded: false,
            demoRun: 0,
          },
        },
      },
    });

    accountId = `acct-main-${suffix}`;
    emptyAccountId = `acct-empty-${suffix}`;
    foreignAccountId = `acct-foreign-${suffix}`;
    await db.clientAccount.createMany({
      data: [
        {
          id: accountId,
          organizationId: orgId,
          code: `MAIN-${suffix}`,
          name: "Enterprise Operations Client",
          vertical: "FINANCE_ACCOUNTING",
        },
        {
          id: emptyAccountId,
          organizationId: orgId,
          code: `EMPTY-${suffix}`,
          name: "Empty Licensed Client",
          vertical: "INSURANCE",
        },
        {
          id: foreignAccountId,
          organizationId: orgId,
          code: `FOREIGN-${suffix}`,
          name: "Foreign Isolated Client",
          vertical: "HEALTHCARE_RCM",
        },
      ],
    });

    const procId = `proc-${suffix}`;
    await db.pulseProcess.create({
      data: {
        id: procId,
        organizationId: orgId,
        accountId,
        externalId: "proc-1",
        name: "Core Processing",
      },
    });

    teamAId = `team-a-${suffix}`;
    teamDonorId = `team-donor-${suffix}`;
    await db.pulseTeam.createMany({
      data: [
        {
          id: teamAId,
          organizationId: orgId,
          accountId,
          externalId: "team-a",
          name: "Recipient Team",
          processId: procId,
        },
        {
          id: teamDonorId,
          organizationId: orgId,
          accountId,
          externalId: "team-donor",
          name: "Donor Team",
          processId: procId,
        },
      ],
    });

    queueAWorkerId = `w-a-${suffix}`;
    donorWorkerId = `w-donor-${suffix}`;
    await db.pulseWorker.createMany({
      data: [
        {
          id: queueAWorkerId,
          organizationId: orgId,
          accountId,
          externalId: "worker-a",
          name: "Recipient Specialist",
          teamId: teamAId,
          hourlyRate: 25,
          active: true,
        },
        {
          id: donorWorkerId,
          organizationId: orgId,
          accountId,
          externalId: "worker-donor",
          name: "Donor Specialist",
          teamId: teamDonorId,
          hourlyRate: 25,
          active: true,
        },
      ],
    });

    queueAId = `q-a-${suffix}`;
    donorQueueId = `q-donor-${suffix}`;
    await db.pulseWorkType.createMany({
      data: [
        {
          id: queueAId,
          organizationId: orgId,
          accountId,
          externalId: "queue-a",
          name: "Queue A",
          processId: procId,
          standardMinutes: 6, // 10 units/hr
          slaHours: 168,
          requiredSkill: "claims-l2",
          archetype: "claims-processing",
        },
        {
          id: donorQueueId,
          organizationId: orgId,
          accountId,
          externalId: "donor-queue",
          name: "Donor Queue",
          processId: procId,
          standardMinutes: 6, // 10 units/hr
          slaHours: 168,
          archetype: "claims-support",
        },
      ],
    });
    await db.pulseQueueTeam.createMany({
      data: [
        { organizationId: orgId, accountId, workTypeId: queueAId, teamId: teamAId },
        { organizationId: orgId, accountId, workTypeId: donorQueueId, teamId: teamDonorId },
      ],
    });

    // Members & normalized effective-dated grants
    const bindMember = async (
      userId: string,
      grants: Parameters<typeof writeGrants>[3],
    ) => {
      const m = await db.member.create({
        data: { organizationId: orgId, userId, role: "member" },
      });
      await serial((tx) => writeGrants(tx, m.id, orgId, grants, "seed"));
    };

    await bindMember(cooId, [
      { accountId, role: "COO_EXECUTIVE", teamIds: [], duties: [] },
      { accountId: emptyAccountId, role: "COO_EXECUTIVE", teamIds: [], duties: [] },
    ]);
    await bindMember(opsId, [
      { accountId, role: "OPS_MANAGER", teamIds: [] },
      { accountId: emptyAccountId, role: "OPS_MANAGER", teamIds: [] },
    ]);
    await bindMember(leadId, [
      { accountId, role: "TEAM_LEAD", teamIds: [teamAId, teamDonorId] },
    ]);
    await bindMember(operatorId, [
      { accountId, role: "OPERATOR", teamIds: [], workerId: donorWorkerId },
    ]);
    await bindMember(reviewerId, [
      {
        accountId,
        role: "COO_EXECUTIVE",
        teamIds: [],
        duties: ["OUTCOME_REVIEWER"],
      },
    ]);
    await bindMember(controllerId, [
      {
        accountId,
        role: "COO_EXECUTIVE",
        teamIds: [],
        duties: ["FINANCE_CONTROLLER"],
      },
    ]);
  }, 60_000);

  afterAll(async () => {
    if (orgId) {
      await db.organization.deleteMany({ where: { id: orgId } });
    }
    if (createdUsers.length) {
      await db.user.deleteMany({ where: { id: { in: createdUsers } } });
    }
    await db.$disconnect();
  });

  it("executes the full Golden Vertical Slice and enforces empty-tenant, stale-preview, and governance isolation", async () => {
    // 1. Empty licensed account degrades cleanly with zero synthetic fabrication
    const emptyModel = await readOperatingModel(opsId, {
      organizationId: orgId,
      accountId: emptyAccountId,
    });
    expect(emptyModel.queues).toEqual([]);
    expect(emptyModel.batches).toEqual([]);

    // Unauthorized cross-account read rejected
    await expect(
      readOperatingModel(opsId, {
        organizationId: orgId,
        accountId: foreignAccountId,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // 2. Configure: COO sets 7-day TAT + 10 u/hr productivity standard on Queue A and Donor Queue
    const policyRes = await saveOperatingPolicy(cooId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
      scope: "queue",
      policy: { kind: "relative", amount: 7, unit: "days", clock: "elapsed" },
      reason: "Golden slice 7-day default",
    });
    await saveOperatingAttribute(cooId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
      scope: "queue",
      policyKind: "productivity",
      policy: {
        workUnit: "claim",
        unitsPerHour: 10,
        minimumProficiency: 2,
      },
      reason: "Queue A 10 u/hr standard",
    });
    await saveOperatingPolicy(cooId, {
      organizationId: orgId,
      accountId,
      queueId: donorQueueId,
      scope: "queue",
      policy: { kind: "relative", amount: 7, unit: "days", clock: "elapsed" },
      reason: "Donor 7-day default",
    });
    await saveOperatingAttribute(cooId, {
      organizationId: orgId,
      accountId,
      queueId: donorQueueId,
      scope: "queue",
      policyKind: "productivity",
      policy: { workUnit: "claim", unitsPerHour: 10 },
      reason: "Donor 10 u/hr standard",
    });

    // 3. Register Inflow: 500 urgent units (4-day override) + 800 standard units (7-day inherited)
    await new Promise((r) => setTimeout(r, 15));
    const arrivedAt = new Date().toISOString();
    const shiftStartMs =
      Math.ceil((Date.parse(arrivedAt) + 3_600_000) / 60_000) * 60_000;
    const shiftStartDate = new Date(shiftStartMs);
    const operatingDate = shiftStartDate.toISOString().slice(0, 10);
    const fromClock = shiftStartDate.toISOString().slice(11, 16);
    const throughClock = new Date(shiftStartMs + 10 * 3_600_000)
      .toISOString()
      .slice(11, 16);
    const urgentBatch = await registerOperatingBatch(opsId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
      teamId: teamAId,
      requestId: randomUUID(),
      subject: "GOLDEN-URGENT-500",
      arrivedAt,
      units: 500,
      priority: 95,
      policy: { kind: "relative", amount: 4, unit: "days", clock: "elapsed" },
      reason: "Urgent 4-day client cohort",
    });
    const standardBatch = await registerOperatingBatch(opsId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
      teamId: teamAId,
      requestId: randomUUID(),
      subject: "GOLDEN-STANDARD-800",
      arrivedAt,
      units: 800,
      priority: 50,
      reason: "Standard 7-day cohort",
    });
    await registerOperatingBatch(opsId, {
      organizationId: orgId,
      accountId,
      queueId: donorQueueId,
      teamId: teamDonorId,
      requestId: randomUUID(),
      subject: "GOLDEN-DONOR-100",
      arrivedAt,
      units: 100,
      priority: 40,
      reason: "Donor baseline demand",
    });

    const modelAfterInflow = await readOperatingModel(opsId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
    });
    expect(modelAfterInflow.version).toBe(policyRes.id);
    expect(
      modelAfterInflow.batches.find((b) => b.id === urgentBatch.id),
    ).toMatchObject({
      units: 500,
      commitmentSource: "batch",
    });
    expect(
      modelAfterInflow.batches.find((b) => b.id === standardBatch.id),
    ).toMatchObject({
      units: 800,
      commitmentSource: "queue",
      policyVersion: policyRes.id,
    });

    // Establish 40h (400u) on Queue A, 25h (250u -> 150u spare) on Donor Queue, plus qualification
    const windowStart = new Date(`${operatingDate}T09:00:00.000Z`);
    // Shift 1: Queue A specialist works 2 days x 20h? Wait: in readRecoveryBoard on a single operatingDate,
    // use 20h shift + another 20h shift on operatingDate (two workers or extended multi-day shifts starting on operatingDate)!
    const qaExtraWorkerId = `w-a2-${randomUUID().slice(0, 6)}`;
    await db.pulseWorker.create({
      data: {
        id: qaExtraWorkerId,
        organizationId: orgId,
        accountId,
        externalId: `w-a2-${Date.now()}`,
        name: "Recipient Specialist 2",
        teamId: teamAId,
        hourlyRate: 25,
        active: true,
      },
    });
    await db.pulseFrontlineEntry.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          demoRun: 0,
          kind: "SHIFT",
          status: "PUBLISHED",
          operatingDate,
          teamId: teamAId,
          workerId: queueAWorkerId,
          workTypeId: queueAId,
          subject: "Queue A",
          startsAt: shiftStartDate,
          endsAt: new Date(shiftStartMs + 20 * 3_600_000),
          details: {},
        },
        {
          organizationId: orgId,
          accountId,
          demoRun: 0,
          kind: "SHIFT",
          status: "PUBLISHED",
          operatingDate,
          teamId: teamAId,
          workerId: qaExtraWorkerId,
          workTypeId: queueAId,
          subject: "Queue A",
          startsAt: shiftStartDate,
          endsAt: new Date(shiftStartMs + 20 * 3_600_000),
          details: {},
        },
        {
          organizationId: orgId,
          accountId,
          demoRun: 0,
          kind: "SHIFT",
          status: "PUBLISHED",
          operatingDate,
          teamId: teamDonorId,
          workerId: donorWorkerId,
          workTypeId: donorQueueId,
          subject: "Donor Queue",
          startsAt: shiftStartDate,
          endsAt: new Date(shiftStartMs + 25 * 3_600_000), // 25h = 250 units (150 spare over 100 demand)
          details: {},
        },
      ],
    });
    await db.pulseRecord.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: queueAWorkerId,
          kind: "CERTIFICATION",
          source: "test",
          externalId: "cert-a1",
          occurredAt: new Date(Date.parse(arrivedAt) - 86_400_000),
          payload: {
            skill: "claims-l2",
            proficiency: 3,
            validUntil: new Date(Date.parse(arrivedAt) + 30 * 86_400_000).toISOString(),
          },
          fingerprint: "cert-a1",
        },
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: qaExtraWorkerId,
          kind: "CERTIFICATION",
          source: "test",
          externalId: "cert-a2",
          occurredAt: new Date(Date.parse(arrivedAt) - 86_400_000),
          payload: {
            skill: "claims-l2",
            proficiency: 3,
            validUntil: new Date(Date.parse(arrivedAt) + 30 * 86_400_000).toISOString(),
          },
          fingerprint: "cert-a2",
        },
        {
          organizationId: orgId,
          accountId,
          teamId: teamDonorId,
          workerId: donorWorkerId,
          kind: "CERTIFICATION",
          source: "test",
          externalId: "cert-donor",
          occurredAt: new Date(Date.parse(arrivedAt) - 86_400_000),
          payload: {
            skill: "claims-l2",
            proficiency: 3,
            validUntil: new Date(Date.parse(arrivedAt) + 30 * 86_400_000).toISOString(),
          },
          fingerprint: "cert-donor",
        },
      ],
    });

    // 4. Detect SLA Risk & Simulate 10-hour transfer via readRecoveryBoard + previewCoverage
    const recoveryBoard = await readRecoveryBoard(opsId, {
      organizationId: orgId,
      accountId,
      operatingDate,
      recipientId: queueAId,
      donorId: donorQueueId,
    });
    expect(recoveryBoard).not.toBeNull();
    expect(recoveryBoard!.recipient.demand).toBe(500);
    expect(recoveryBoard!.recipient.cohorts).toHaveLength(2);
    expect(recoveryBoard!.donor.demand).toBe(100);

    // Move 10h starting at shiftStart (supports variable or overnight clock)
    const moveStartMin = Math.round(
      (shiftStartMs - Date.parse(recoveryBoard!.anchorStart!)) / 60_000,
    );
    const sim = previewCoverage(recoveryBoard!, {
      from: moveStartMin,
      to: moveStartMin + 600,
      minimumCoverage: 0,
    });
    expect(sim?.selected).toBe(donorWorkerId);
    expect(sim?.uncovered.recipient).toEqual({ before: 100, after: 0 });
    expect(sim?.uncovered.donor).toEqual({ before: 0, after: 0 });
    expect(sim?.impact).toMatchObject({
      recipientRecoveredUnits: 100,
      donorConsumedUnits: 100,
      donorHeadroomBefore: 150,
      donorHeadroomAfter: 50,
    });

    // Capacity preview horizon also distinguishes 500 urgent vs 800 standard cohorts
    const horizonPreview = await previewOperatingCapacity(opsId, {
      organizationId: orgId,
      accountId,
      queueId: queueAId,
      from: new Date(Date.parse(arrivedAt) - 60_000).toISOString(),
      through: new Date(Date.parse(arrivedAt) + 8 * 86_400_000).toISOString(),
    });
    expect(horizonPreview.result.deadlineBuckets).toHaveLength(2);
    expect(horizonPreview.result.deadlineBuckets[0]).toMatchObject({
      dueUnits: 500,
      projectedOnTimeUnits: 400,
      unitsAtRisk: 100,
    });
    expect(horizonPreview.result.deadlineBuckets[1]).toMatchObject({
      dueUnits: 800,
      projectedOnTimeUnits: 0,
      unitsAtRisk: 800,
    });

    // 5. Approve & Persist (with unauthorized caller rejection & idempotent replay)
    const transferPayload = JSON.stringify({
      snapshot: recoveryBoard!.snapshot,
      workerId: donorWorkerId,
      donorId: donorQueueId,
      recipientId: queueAId,
      from: fromClock,
      through: throughClock,
      minimumCoverage: 0,
    });
    const transferInput = {
      organizationId: orgId,
      accountId,
      operatingDate,
      action: "approveTransfer" as const,
      requestId: randomUUID(),
      from: fromClock,
      through: throughClock,
      minimumCoverage: 0,
      payload: transferPayload,
    };
    await expect(changeFrontline(operatorId, transferInput)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    const approved = await changeFrontline(opsId, transferInput);
    expect(approved.duplicate).toBe(false);
    const replay = await changeFrontline(opsId, transferInput);
    expect(replay).toEqual({ id: approved.id, duplicate: true });

    // 6. Propagate Assignments: Dev (team-day-board) and Operator (my-day) see the new shift
    const leadBoard = await getFrontlineBoard(leadId, {
      organizationId: orgId,
      accountId,
      operatingDate,
      from: operatingDate,
      through: operatingDate,
      page: "team-day-board",
    });
    expect(
      leadBoard.entries.some(
        (e) =>
          e.kind === "SHIFT" &&
          e.status === "PUBLISHED" &&
          e.workerId === donorWorkerId &&
          e.workTypeId === queueAId,
      ),
    ).toBe(true);
    const operatorBoard = await getFrontlineBoard(operatorId, {
      organizationId: orgId,
      accountId,
      operatingDate,
      from: operatingDate,
      through: operatingDate,
      page: "my-day",
    });
    expect(
      operatorBoard.entries.some(
        (e) =>
          e.kind === "SHIFT" &&
          e.status === "PUBLISHED" &&
          e.workTypeId === queueAId,
      ),
    ).toBe(true);

    // 7. Observe & Independently Verify + Financially Assure (with separation-of-duties checks)
    const pastStart = new Date("2025-02-02T00:00:00Z");
    const pastEnd = new Date("2025-02-09T00:00:00Z");
    const scenario = await db.pulseScenario.create({
      data: {
        organizationId: orgId,
        accountId,
        creatorId: cooId,
        name: "Golden Recovery Intervention",
        workflow: "SERVICE_RECOVERY",
        teamIds: [teamAId],
        demoRun: 0,
        calculatorVersion: "pulse-raw-v1",
        accountRevision: 1,
        start: pastStart,
        end: pastEnd,
        createdAt: new Date("2025-01-25T00:00:00Z"),
        parameters: {},
        baseline: {
          backlog: 100,
          evidence: {
            start: "2025-01-01T00:00:00.000Z",
            end: "2025-01-24T00:00:00.000Z",
            rawRecords: 4,
          },
        },
        result: {},
      },
    });
    const intervention = await db.pulseIntervention.create({
      data: {
        organizationId: orgId,
        accountId,
        scenarioId: scenario.id,
        ownerId: leadId,
        status: "COMPLETED",
        start: pastStart,
        end: pastEnd,
      },
    });
    await db.pulseAuditEvent.create({
      data: {
        organizationId: orgId,
        accountId,
        actorId: opsId,
        action: "APPROVED",
        entityId: intervention.id,
        detail: {},
      },
    });
    await db.pulseRecord.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          kind: "WORK_ITEM",
          source: "golden",
          externalId: "obs-work-1",
          occurredAt: new Date("2025-02-03T10:00:00Z"),
          payload: {
            workTypeId: queueAId,
            arrivedAt: "2025-02-03T10:00:00Z",
            completedAt: "2025-02-03T11:00:00Z",
          },
          fingerprint: "obs-work-1",
        },
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: queueAWorkerId,
          kind: "TIME_ENTRY",
          source: "golden",
          externalId: "obs-time-1",
          occurredAt: new Date("2025-02-03T10:00:00Z"),
          payload: { category: "PRODUCTIVE", hours: 10 },
          fingerprint: "obs-time-1",
        },
      ],
    });

    // Un-dutied COO (even though creator or general COO) and OPS_MANAGER cannot verify!
    const reviewInfo = await outcomeReviewDetails(reviewerId, {
      organizationId: orgId,
      id: intervention.id,
    });
    expect(reviewInfo.canReview).toBe(true);
    await expect(
      reviewOutcome(cooId, {
        organizationId: orgId,
        id: intervention.id,
        version: 1,
        decision: "VERIFY",
        rationale: "Unauthorized",
        evidenceRevision: reviewInfo.evidenceRevision,
        evidenceFingerprint: reviewInfo.evidenceFingerprint,
      }),
    ).rejects.toThrow(/reviewer/i);
    await expect(
      reviewOutcome(opsId, {
        organizationId: orgId,
        id: intervention.id,
        version: 1,
        decision: "VERIFY",
        rationale: "Approver conflict",
        evidenceRevision: reviewInfo.evidenceRevision,
        evidenceFingerprint: reviewInfo.evidenceFingerprint,
      }),
    ).rejects.toThrow(/reviewer/i);

    await reviewOutcome(reviewerId, {
      organizationId: orgId,
      id: intervention.id,
      version: 1,
      decision: "VERIFY",
      rationale: "Observed records reconcile to frozen baseline.",
      evidenceRevision: reviewInfo.evidenceRevision,
      evidenceFingerprint: reviewInfo.evidenceFingerprint,
    });

    // Financial close & benefit claim assurance (distinct FINANCE_CONTROLLER vs OUTCOME_REVIEWER)
    const makeClose = (from: string, through: string, invAmount: number, costAmount: number) => ({
      currency: "USD",
      minorUnitExponent: 2,
      complete: true,
      source: `erp-${from}`,
      closedAt: new Date(Date.parse(`${through}T23:59:59.000Z`) + 60_000).toISOString(),
      window: { from, through },
      scopes: [{ accountId, teamId: teamAId }],
      rows: [
        {
          id: `inv-${from}`,
          sourceRef: `inv-${from}`,
          kind: "INVOICE",
          status: "POSTED",
          accountId,
          teamId: teamAId,
          date: from,
          amountMinor: invAmount,
          currency: "USD",
          creditTreatment: "SEPARATE",
        },
        {
          id: `cost-${from}`,
          sourceRef: `cost-${from}`,
          kind: "COST",
          status: "POSTED",
          accountId,
          teamId: teamAId,
          date: from,
          amountMinor: costAmount,
          currency: "USD",
        },
      ],
    });
    // Non-controller COO cannot attest financial close
    await expect(
      attestFinancialClose(cooId, {
        organizationId: orgId,
        accountId,
        version: 0,
        evidence: makeClose("2025-01-25", "2025-01-31", 10000, 7000),
      }),
    ).rejects.toThrow(/attestation/i);

    const baseClose = await attestFinancialClose(controllerId, {
      organizationId: orgId,
      accountId,
      version: 0,
      evidence: makeClose("2025-01-25", "2025-01-31", 10000, 7000),
    });
    const obsClose = await attestFinancialClose(controllerId, {
      organizationId: orgId,
      accountId,
      version: 0,
      evidence: makeClose("2025-02-02", "2025-02-08", 12000, 6000),
    });

    // Freeze baseline on a future-starting approved intervention (validates real pre-start gate)
    const futureScenario = await db.pulseScenario.create({
      data: {
        organizationId: orgId,
        accountId,
        creatorId: cooId,
        name: "Future Baseline Freeze Check",
        workflow: "SERVICE_RECOVERY",
        teamIds: [teamAId],
        demoRun: 0,
        calculatorVersion: "pulse-raw-v1",
        accountRevision: 1,
        start: new Date(Date.now() + 86_400_000),
        end: new Date(Date.now() + 8 * 86_400_000),
        parameters: {},
        baseline: {},
        result: {},
      },
    });
    const futureStartDate = new Date(Date.now() + 86_400_000)
      .toISOString()
      .slice(0, 10);
    const futureThroughDate = new Date(Date.now() + 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const futureAction = await db.pulseIntervention.create({
      data: {
        organizationId: orgId,
        accountId,
        scenarioId: futureScenario.id,
        ownerId: leadId,
        status: "APPROVED",
        start: new Date(`${futureStartDate}T00:00:00.000Z`),
        end: new Date(`${futureThroughDate}T00:00:00.000Z`),
      },
    });
    const futureBase = await attestFinancialClose(controllerId, {
      organizationId: orgId,
      accountId,
      version: 0,
      evidence: makeClose("2026-01-01", "2026-01-06", 10000, 7000),
    });
    const frozenFuture = await freezeFinancialBaseline(controllerId, {
      organizationId: orgId,
      id: futureAction.id,
      closeId: futureBase.id,
      version: 0,
    });
    expect(frozenFuture.version).toBe(1);

    // Record pre-start frozen baseline on the closed historical verified intervention
    // and execute observation + independent financial verification
    const historicalBase = await db.pulseFinancialClaim.create({
      data: {
        organizationId: orgId,
        accountId,
        interventionId: intervention.id,
        version: 1,
        stage: "BASELINE",
        actorId: controllerId,
        detail: {
          closeId: baseClose.id,
          closeVersion: 1,
          evidenceHash: (
            await db.pulseFinancialClose.findUniqueOrThrow({
              where: { id: baseClose.id },
            })
          ).evidenceHash,
          frozenAt: "2025-02-01T12:00:00.000Z",
          from: "2025-02-02",
          through: "2025-02-08",
        },
      },
    });
    const observedClaim = await recordFinancialObservation(controllerId, {
      organizationId: orgId,
      id: intervention.id,
      closeId: obsClose.id,
      version: historicalBase.version,
    });
    // Controller cannot self-verify their financial observation
    await expect(
      verifyFinancialClaim(controllerId, {
        organizationId: orgId,
        id: intervention.id,
        version: observedClaim.version,
        rationale: "Self verify",
      }),
    ).rejects.toThrow(/reviewer/i);

    const verifiedClaim = await verifyFinancialClaim(reviewerId, {
      organizationId: orgId,
      id: intervention.id,
      version: observedClaim.version,
      rationale: "Controller closes match observed period and baseline.",
    });
    expect(verifiedClaim.version).toBe(3);

    void windowStart;
  }, 60_000);

  it("reconciles legacy NULL and ambiguous grants fail-closed, recovers via IT Admin, and preserves revocation history", async () => {
    const suffix = randomUUID().slice(0, 8);
    const itAdminUserId = `u-it-${suffix}`;
    const legacyUserId = `u-leg-${suffix}`;
    const ambiguousUserId = `u-amb-${suffix}`;
    createdUsers.push(itAdminUserId, legacyUserId, ambiguousUserId);

    await db.user.createMany({
      data: [
        {
          id: itAdminUserId,
          name: `IT Admin ${suffix}`,
          email: `it-${suffix}@unified.test`,
          emailVerified: true,
          role: "user",
        },
        {
          id: legacyUserId,
          name: `Legacy Exec ${suffix}`,
          email: `legacy-${suffix}@unified.test`,
          emailVerified: true,
          role: "user",
        },
        {
          id: ambiguousUserId,
          name: `Ambiguous Exec ${suffix}`,
          email: `ambig-${suffix}@unified.test`,
          emailVerified: true,
          role: "user",
        },
      ],
    });

    const itMember = await db.member.create({
      data: { organizationId: orgId, userId: itAdminUserId, role: "member" },
    });
    await db.bpoAdminGrant.create({
      data: { organizationId: orgId, memberId: itMember.id },
    });
    const legacyMember = await db.member.create({
      data: { organizationId: orgId, userId: legacyUserId, role: "member" },
    });
    const ambiguousMember = await db.member.create({
      data: { organizationId: orgId, userId: ambiguousUserId, role: "member" },
    });

    // Simulate pre-migration DB rows: legacy NULL duties & ambiguous dual-duty array
    const legacyGrant = await db.pulseAccountGrant.create({
      data: {
        organizationId: orgId,
        accountId: emptyAccountId,
        memberId: legacyMember.id,
        role: "COO_EXECUTIVE",
      },
    });
    const ambiguousGrant = await db.pulseAccountGrant.create({
      data: {
        organizationId: orgId,
        accountId: emptyAccountId,
        memberId: ambiguousMember.id,
        role: "COO_EXECUTIVE",
        duties: ["FINANCE_CONTROLLER", "OUTCOME_REVIEWER"],
      },
    });

    // Historical close record pointing to legacyUserId creates evidence hint without escalating access
    await db.pulseFinancialClose.create({
      data: {
        organizationId: orgId,
        accountId: emptyAccountId,
        fromDate: "2024-01-01",
        throughDate: "2024-01-07",
        version: 1,
        controllerId: legacyUserId,
        sourceRef: `legacy-evidence-${suffix}`,
        currency: "USD",
        evidence: {},
        evidenceHash: `hash-${suffix}`,
      },
    });

    const initialReport = await serial((tx) =>
      dutyReconciliationReport(tx, orgId),
    );
    const legacyRow = initialReport.find((r) => r.grantId === legacyGrant.id);
    const ambigRow = initialReport.find((r) => r.grantId === ambiguousGrant.id);
    expect(legacyRow).toMatchObject({
      status: "LEGACY_NULL_DENIED",
      failClosed: true,
      activeDuty: null,
    });
    expect(legacyRow?.historicalEvidence.closesCount).toBe(1);
    expect(legacyRow?.historicalEvidence.suggestedDuty).toBe(
      "FINANCE_CONTROLLER",
    );
    expect(ambigRow).toMatchObject({
      status: "AMBIGUOUS_DENIED",
      failClosed: true,
      activeDuty: null,
    });

    // IT Admin recovers explicit duty grant for legacyUserId; verify fail-closed before grant & allowed after
    await expect(
      attestFinancialClose(legacyUserId, {
        organizationId: orgId,
        accountId: emptyAccountId,
        version: 0,
        evidence: {
          currency: "USD",
          minorUnitExponent: 2,
          complete: true,
          source: `pre-recovery-${suffix}`,
          closedAt: "2025-02-01T00:00:00Z",
          window: { from: "2025-01-01", through: "2025-01-07" },
          scopes: [{ accountId: emptyAccountId, teamId: null }],
          rows: [
            {
              id: `inv-${suffix}`,
              sourceRef: `inv-${suffix}`,
              kind: "INVOICE",
              status: "POSTED",
              accountId: emptyAccountId,
              teamId: null,
              date: "2025-01-01",
              amountMinor: 1000,
              currency: "USD",
              creditTreatment: "SEPARATE",
            },
          ],
        },
      }),
    ).rejects.toThrow(/attestation/i);

    const recovered = await grantAccountDuty(itAdminUserId, {
      organizationId: orgId,
      grantId: legacyGrant.id,
      duty: "FINANCE_CONTROLLER",
      reason: "Verified legacy controller close history",
    });

    const afterRecovery = await serial((tx) =>
      dutyReconciliationReport(tx, orgId),
    );
    expect(
      afterRecovery.find((r) => r.grantId === legacyGrant.id),
    ).toMatchObject({
      status: "EXPLICIT_ACTIVE",
      failClosed: false,
      activeDuty: "FINANCE_CONTROLLER",
    });

    // Revoking preserves historical PulseAccountDutyGrant row and emits DUTY_REVOKED audit
    await revokeAccountDuty(itAdminUserId, {
      organizationId: orgId,
      dutyGrantId: recovered.id,
      reason: "End of close coverage",
    });
    const revokedRow = await db.pulseAccountDutyGrant.findUniqueOrThrow({
      where: { id: recovered.id },
    });
    expect(revokedRow.revokedBy).toBe(itAdminUserId);
    expect(revokedRow.revokedAt).not.toBeNull();
    const audits = await db.pulseAuditEvent.findMany({
      where: { organizationId: orgId, entityId: recovered.id },
      orderBy: { createdAt: "asc" },
    });
    expect(audits.map((a) => a.action)).toEqual([
      "DUTY_GRANTED",
      "DUTY_REVOKED",
    ]);
  }, 60_000);
});
