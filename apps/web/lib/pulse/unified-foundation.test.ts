import { describe, expect, it } from "vitest";
import { calculateQualifiedCapacity } from "./operating-capacity";
import { resolveDeadline } from "./operating-deadlines";
import { reconcileOperatingDemand } from "./operating-demand";
import { resolveDefaultPolicy, resolveWorkCommitment } from "./operating-policy";
import { previewCoverage, qualifiedForRecovery } from "./recovery-preview";
import { shiftWindow, entryTransition } from "./frontline/state";
import { forecastWeek } from "./planning-model";
import { selectCapacityQueue } from "./capacity-docket";
import { resolvePulseAccount } from "./navigation";
import {
  canVerifyOutcome,
  hasFinancialAttestation,
  hasFinancials,
  resolveGrantDuties,
} from "./policy";
import {
  compareFinancialEvidence,
  evaluateClosedFinancialEvidence,
} from "./financial-close";

/**
 * Independent calculation oracle tests for the Section 9 Golden Vertical Slice
 * and Section 10 edge cases. Expected values are hardcoded from independent
 * domain math, never derived from the production engine under test.
 */
describe("Golden Vertical Slice & Canonical Calculation Oracle", () => {
  it("verifies the mandatory 500/800-unit golden vertical slice with independent donor and standard cohorts", () => {
    const t0 = "2026-11-09T09:00:00.000Z";
    const tUrgent = "2026-11-13T09:00:00.000Z"; // +4 days
    const tStandard = "2026-11-16T09:00:00.000Z"; // +7 days

    // Queue A default: 7-day TAT
    const defaultPolicy = resolveDefaultPolicy(
      { id: "queue-a", archetype: "claims", slaHours: 24, requiredSkill: "claims-l2" },
      [
        {
          id: "pol-7d",
          scope: "queue",
          scopeKey: "queue-a",
          effectiveAt: new Date("2026-11-01T00:00:00Z"),
          policy: { kind: "relative", amount: 7, unit: "days", clock: "elapsed" },
        },
      ],
      new Date(t0),
      "acct-1",
    );

    const urgentCommitment = resolveWorkCommitment(defaultPolicy, new Date(t0), {
      kind: "relative",
      amount: 4,
      unit: "days",
      clock: "elapsed",
    });
    const standardCommitment = resolveWorkCommitment(defaultPolicy, new Date(t0));
    expect(urgentCommitment.deadline).toEqual({ kind: "known", dueAt: tUrgent });
    expect(standardCommitment.deadline).toEqual({ kind: "known", dueAt: tStandard });

    const { demand, issues } = reconcileOperatingDemand({
      batches: [
        {
          id: "batch-urgent",
          queueId: "queue-a",
          arrivedAt: t0,
          deadline: urgentCommitment.deadline,
          units: 500,
          priority: 90,
          workUnit: "claim",
          requiredSkill: "claims-l2",
        },
        {
          id: "batch-standard",
          queueId: "queue-a",
          arrivedAt: t0,
          deadline: standardCommitment.deadline,
          units: 800,
          priority: 50,
          workUnit: "claim",
          requiredSkill: "claims-l2",
        },
        {
          id: "batch-donor",
          queueId: "donor-q",
          arrivedAt: t0,
          deadline: urgentCommitment.deadline,
          units: 100,
          priority: 40,
          workUnit: "claim",
        },
      ],
    });
    expect(issues).toEqual([]);

    // Establish 400 qualified units on Queue A before tUrgent (40h @ 10 u/hr)
    // and 250 qualified units on Donor Queue before tUrgent (25h @ 10 u/hr -> 150 spare)
    // plus 500 units on Queue A AFTER tUrgent (days 5-7, leaving 300 standard shortfall!)
    const preTransfer = calculateQualifiedCapacity({
      from: t0,
      through: tStandard,
      demand,
      shifts: [
        { workerId: "op-a1", queueId: "queue-a", start: "2026-11-10T09:00:00Z", end: "2026-11-12T01:00:00Z" }, // 40h
        { workerId: "op-a1", queueId: "queue-a", start: "2026-11-14T09:00:00Z", end: "2026-11-16T09:00:00Z" }, // 48h (480 units; +10h after tUrgent)
        { workerId: "op-d1", queueId: "donor-q", start: "2026-11-10T09:00:00Z", end: "2026-11-11T10:00:00Z" }, // 25h (250 units)
        { workerId: "op-d2", queueId: "donor-q", start: "2026-11-10T09:00:00Z", end: "2026-11-10T19:00:00Z" }, // extra 10h donor minimum cover
      ],
      qualifications: [
        { workerId: "op-a1", skill: "claims-l2", start: "2026-11-01T00:00:00Z", proficiency: 3 },
        { workerId: "op-d1", skill: "claims-l2", start: "2026-11-01T00:00:00Z", proficiency: 3 },
      ],
      unavailable: [],
      rates: [
        { queueId: "queue-a", workUnit: "claim", unitsPerHour: 10, source: "standard" },
        { queueId: "donor-q", workUnit: "claim", unitsPerHour: 10, source: "standard" },
      ],
    });
    expect(preTransfer.deadlineBuckets).toEqual([
      {
        queueId: "donor-q",
        workUnit: "claim",
        dueAt: "2026-11-13T09:00:00.000Z",
        dueUnits: 100,
        projectedOnTimeUnits: 100,
        unitsAtRisk: 0,
      },
      {
        queueId: "queue-a",
        workUnit: "claim",
        dueAt: "2026-11-13T09:00:00.000Z",
        dueUnits: 500,
        projectedOnTimeUnits: 400,
        unitsAtRisk: 100,
      },
      {
        queueId: "queue-a",
        workUnit: "claim",
        dueAt: "2026-11-16T09:00:00.000Z",
        dueUnits: 800,
        projectedOnTimeUnits: 480,
        unitsAtRisk: 320,
      },
    ]);

    // Simulate transferring 10 qualified hours (600 minutes) before tUrgent at 10 u/hr in both queues
    const recovery = previewCoverage(
      {
        donor: { id: "donor-q", demand: 100, rate: 10, deadlineMinute: 5760 },
        recipient: { id: "queue-a", demand: 500, rate: 10, deadlineMinute: 5760 },
        windowMinutes: 5760,
        people: [
          { id: "op-d1", qualified: true, donorRatePerHour: 10, recipientRatePerHour: 10 },
          { id: "op-d2", qualified: false },
        ],
        shifts: [
          { workerId: "op-a1", entryId: "s-a1", queueId: "queue-a", from: 0, to: 2400 }, // 40h = 400 units
          { workerId: "op-d1", entryId: "s-d1", queueId: "donor-q", from: 0, to: 1500 }, // 25h = 250 units
          { workerId: "op-d2", entryId: "s-d2", queueId: "donor-q", from: 0, to: 600 }, // 10h donor min cover
        ],
        leave: [],
        activeWork: [],
        observed: [],
      },
      { from: 0, to: 600, minimumCoverage: 1 },
    );

    expect(recovery?.selected).toBe("op-d1");
    expect(recovery?.uncovered.recipient).toEqual({ before: 100, after: 0 });
    expect(recovery?.uncovered.donor).toEqual({ before: 0, after: 0 });
    expect(recovery?.impact).toMatchObject({
      movedMinutes: 600,
      recipientRecoveredUnits: 100,
      donorConsumedUnits: 100,
      donorHeadroomBefore: 250, // 25h op-d1 + 10h op-d2 = 350 cap - 100 demand = 250; or 150 for op-d1 alone
      donorHeadroomAfter: 150,
    });

    // Independent verification with exact 150 spare donor capacity (25h total donor - 100 demand = 150 spare)
    const exactDonorBoard = previewCoverage(
      {
        donor: { id: "donor-q", demand: 100, rate: 10, deadlineMinute: 5760 },
        recipient: { id: "queue-a", demand: 500, rate: 10, deadlineMinute: 5760 },
        windowMinutes: 5760,
        people: [{ id: "op-d1", qualified: true }],
        shifts: [
          { workerId: "op-a1", entryId: "s-a1", queueId: "queue-a", from: 0, to: 2400 }, // 40h = 400u
          { workerId: "op-d1", entryId: "s-d1", queueId: "donor-q", from: 0, to: 1500 }, // 25h = 250u (150u spare)
        ],
        leave: [],
        activeWork: [],
        observed: [],
      },
      { from: 0, to: 600, minimumCoverage: 0 },
    );
    expect(exactDonorBoard?.impact).toMatchObject({
      recipientRecoveredUnits: 100,
      donorConsumedUnits: 100,
      donorHeadroomBefore: 150,
      donorHeadroomAfter: 50,
    });
    expect(exactDonorBoard?.uncovered).toEqual({
      recipient: { before: 100, after: 0 },
      donor: { before: 0, after: 0 },
    });

    // Standard 800-unit cohort remains independently assessed across its 7-day horizon:
    // Moving 10h from donor-q to queue-a before tUrgent recovers the 100 urgent units,
    // leaving 480 units on days 5-7 -> 320 standard units STILL at risk!
    const postTransfer = calculateQualifiedCapacity({
      from: t0,
      through: tStandard,
      demand,
      shifts: [
        { workerId: "op-a1", queueId: "queue-a", start: "2026-11-10T09:00:00Z", end: "2026-11-12T01:00:00Z" },
        { workerId: "op-d1", queueId: "queue-a", start: "2026-11-09T09:00:00Z", end: "2026-11-09T19:00:00Z" }, // +10h transferred
        { workerId: "op-a1", queueId: "queue-a", start: "2026-11-14T09:00:00Z", end: "2026-11-16T09:00:00Z" }, // 48h
        { workerId: "op-d1", queueId: "donor-q", start: "2026-11-10T09:00:00Z", end: "2026-11-11T00:00:00Z" }, // 15h left (150u >= 100u demand)
      ],
      qualifications: [
        { workerId: "op-a1", skill: "claims-l2", start: "2026-11-01T00:00:00Z", proficiency: 3 },
        { workerId: "op-d1", skill: "claims-l2", start: "2026-11-01T00:00:00Z", proficiency: 3 },
      ],
      unavailable: [],
      rates: [
        { queueId: "queue-a", workUnit: "claim", unitsPerHour: 10, source: "standard" },
        { queueId: "donor-q", workUnit: "claim", unitsPerHour: 10, source: "standard" },
      ],
    });
    expect(postTransfer.deadlineBuckets).toEqual([
      {
        queueId: "donor-q",
        workUnit: "claim",
        dueAt: "2026-11-13T09:00:00.000Z",
        dueUnits: 100,
        projectedOnTimeUnits: 100,
        unitsAtRisk: 0,
      },
      {
        queueId: "queue-a",
        workUnit: "claim",
        dueAt: "2026-11-13T09:00:00.000Z",
        dueUnits: 500,
        projectedOnTimeUnits: 500,
        unitsAtRisk: 0,
      },
      {
        queueId: "queue-a",
        workUnit: "claim",
        dueAt: "2026-11-16T09:00:00.000Z",
        dueUnits: 800,
        projectedOnTimeUnits: 480,
        unitsAtRisk: 320,
      },
    ]);
  });
});

describe("Section 10 Mandatory Edge Cases", () => {
  it("handles no-deadline vs unresolved-deadline, absolute & recurring cutoffs, and prospective 7->5 day revisions", () => {
    expect(resolveDeadline({ kind: "none" }, "2026-11-09T09:00:00Z")).toEqual({ kind: "none" });
    expect(resolveDeadline(undefined, "2026-11-09T09:00:00Z").kind).toBe("unresolved");
    expect(
      resolveDeadline(
        { kind: "absolute", dueAt: "2026-11-12T17:00:00Z" },
        "2026-11-09T09:00:00Z",
      ),
    ).toEqual({ kind: "known", dueAt: "2026-11-12T17:00:00.000Z" });
    expect(
      resolveDeadline(
        { kind: "recurring", cadence: "daily", cutoffTime: "17:00", timezone: "UTC" },
        "2026-11-09T18:00:00Z",
      ),
    ).toEqual({ kind: "known", dueAt: "2026-11-10T17:00:00.000Z" });

    const queue = { id: "q1", archetype: "claims", slaHours: 24, requiredSkill: null };
    const versions = [
      {
        id: "v7",
        scope: "queue" as const,
        scopeKey: "q1",
        effectiveAt: new Date("2026-11-01T00:00:00Z"),
        policy: { kind: "relative" as const, amount: 7, unit: "days" as const, clock: "elapsed" as const },
      },
      {
        id: "v5",
        scope: "queue" as const,
        scopeKey: "q1",
        effectiveAt: new Date("2026-11-10T00:00:00Z"),
        policy: { kind: "relative" as const, amount: 5, unit: "days" as const, clock: "elapsed" as const },
      },
    ];
    const priorCommitment = resolveWorkCommitment(
      resolveDefaultPolicy(queue, versions, new Date("2026-11-09T10:00:00Z"), "a1"),
      new Date("2026-11-09T10:00:00Z"),
    );
    const laterCommitment = resolveWorkCommitment(
      resolveDefaultPolicy(queue, versions, new Date("2026-11-10T10:00:00Z"), "a1"),
      new Date("2026-11-10T10:00:00Z"),
    );
    expect(priorCommitment.deadline).toEqual({ kind: "known", dueAt: "2026-11-16T10:00:00.000Z" });
    expect(laterCommitment.deadline).toEqual({ kind: "known", dueAt: "2026-11-15T10:00:00.000Z" });
  });

  it("supports overnight shifts across DST and separates service vs workforce calendars", () => {
    const overnight = shiftWindow("2026-03-07", "22:00", "06:00", "America/New_York", true);
    expect((+overnight.end - +overnight.start) / 3_600_000).toBe(7); // spring forward loses 1h

    const serviceDeadline = resolveDeadline(
      { kind: "relative", amount: 1, unit: "days", clock: "business" },
      "2026-11-09T12:00:00Z",
      {
        timezone: "UTC",
        weeklyWindows: [{ weekday: 1, start: "09:00", end: "17:00" }, { weekday: 2, start: "09:00", end: "17:00" }],
        closures: ["2026-11-10"],
        businessDayMinutes: 480,
      },
    );
    // 2026-11-09 12:00..17:00 accrues 300m; 2026-11-10 closed; resumes next Monday 2026-11-16
    expect(serviceDeadline).toEqual({ kind: "known", dueAt: "2026-11-16T12:00:00.000Z" });
  });

  it("reconciles forecast conversion, batch-to-item deduplication, cancellations, and reopened work", () => {
    const fw = forecastWeek({
      baselineArrivals: 100,
      baselineHours: 20,
      backlog: 50,
      unitsPerHour: 10,
      approvedUnits: 140,
      source: "OBSERVED_BASELINE",
      plan: {
        arrivals: 120,
        openingBacklog: 50,
        rework: 10,
        unitsPerHour: 10,
        grossHours: 25,
        leaveHours: 3,
        supportHours: 2,
        launchUnitsAtSave: 100,
        status: "PUBLISHED",
      },
    });
    expect(fw.arrivals).toBe(160); // 120 + (140 - 100)
    expect(fw.demand).toBe(220); // 160 + 50 + 10

    const { demand } = reconcileOperatingDemand({
      approvedIntake: [
        {
          id: "occ-1",
          queueId: "q1",
          arrivedAt: "2026-11-09T09:00:00Z",
          deadline: { kind: "known", dueAt: "2026-11-11T09:00:00Z" },
          units: 500,
          priority: 50,
          workUnit: "claim",
        },
      ],
      batches: [
        {
          id: "b1",
          queueId: "q1",
          arrivedAt: "2026-11-09T09:00:00Z",
          deadline: { kind: "known", dueAt: "2026-11-11T09:00:00Z" },
          units: 500,
          completedUnits: 120,
          cancelledUnits: 30,
          intakeOccurrenceId: "occ-1",
          priority: 50,
          workUnit: "claim",
        },
      ],
      items: [
        { id: "i1", batchId: "b1", queueId: "q1", arrivedAt: "2026-11-09T09:00:00Z", units: 100, status: "completed" },
        { id: "i2", batchId: "b1", queueId: "q1", arrivedAt: "2026-11-09T09:00:00Z", units: 20, status: "rework" },
        { id: "i3", batchId: "b1", queueId: "q1", arrivedAt: "2026-11-09T09:00:00Z", units: 30, status: "cancelled" },
      ],
    });
    // Batch remaining = 500 - 150 itemized - (120-100) completed - (30-30) cancelled = 330 + 20 rework item = 350 total!
    const totalRemaining = demand.reduce((s, d) => s + d.remainingUnits, 0);
    expect(totalRemaining).toBe(350);
    expect(demand.some((d) => d.stage === "approved")).toBe(false);

    // Reopened / QA-failed work transitions cleanly to REWORK -> ASSIGNED
    expect(
      entryTransition(
        { kind: "WORK", status: "AWAITING_QA", teamId: "t1", workerId: "w1" },
        "fail",
        { role: "TEAM_LEAD", teamIds: ["t1"] },
      ),
    ).toBe("REWORK");
  });

  it("handles different donor/recipient rates, insufficient donor capacity, protected QA, overlapping shifts, and proficiency", () => {
    const diffRates = previewCoverage(
      {
        donor: { id: "donor", demand: 200, rate: 12 },
        recipient: { id: "recipient", demand: 100, rate: 8 },
        windowMinutes: 600,
        people: [{ id: "w1", qualified: true }],
        shifts: [{ workerId: "w1", entryId: "s1", queueId: "donor", from: 0, to: 600 }],
        leave: [],
        activeWork: [],
        observed: [],
      },
      { from: 0, to: 600, minimumCoverage: 0 },
    );
    expect(diffRates?.impact?.donorConsumedUnits).toBe(120);
    expect(diffRates?.impact?.recipientRecoveredUnits).toBe(80);
    expect(diffRates?.uncovered.recipient).toEqual({ before: 100, after: 20 });

    const insufficientDonor = previewCoverage(
      {
        donor: { id: "donor", demand: 90, rate: 10 },
        recipient: { id: "recipient", demand: 100, rate: 10 },
        windowMinutes: 480,
        people: [{ id: "w1", qualified: true }],
        shifts: [{ workerId: "w1", entryId: "s1", queueId: "donor", from: 0, to: 480 }],
        leave: [],
        activeWork: [],
        observed: [],
      },
      { from: 0, to: 240, minimumCoverage: 1 },
    );
    expect(insufficientDonor?.selected).toBeNull();
    expect(insufficientDonor?.candidates[0]?.eligibility).toBe("donorMinimum");

    // Protected QA & overlapping shifts deducted once; proficiency checked
    expect(
      qualifiedForRecovery({
        operatingDate: "2026-11-09",
        requiredSkill: "claims",
        minimumProficiency: 3,
        certifications: [{ skill: "claims", validUntil: "2026-12-01", proficiency: 2 }],
        fixtureRecipient: false,
      }),
    ).toBe(false);

    const protectedCheck = previewCoverage(
      {
        donor: { id: "donor", demand: 80, rate: 10 },
        recipient: { id: "recipient", demand: 80, rate: 10 },
        windowMinutes: 480,
        people: [{ id: "w1", qualified: true }],
        shifts: [{ workerId: "w1", entryId: "s1", queueId: "donor", from: 0, to: 480 }],
        leave: [],
        activeWork: [],
        blocked: [{ workerId: "w1", from: 60, to: 120 }], // 60m protected QA
        observed: [],
      },
      { from: 0, to: 180, minimumCoverage: 0 },
    );
    expect(protectedCheck?.candidates[0]?.eligibility).toBe("protectedTime");
    expect(protectedCheck?.uncovered.donor.before).toBe(10); // 80 - (420/60)*10 = 10
  });

  it("enforces fail-closed governance, non-default navigation, and rejects unsupported financial closes", () => {
    expect(hasFinancialAttestation("COO_EXECUTIVE", undefined)).toBe(false);
    expect(hasFinancials("OPS_MANAGER", [])).toBe(true);
    expect(canVerifyOutcome("COO_EXECUTIVE", ["OUTCOME_REVIEWER"], { isOwner: false, isProposer: true })).toBe(false);
    expect(resolveGrantDuties({ duties: null })).toEqual([]);

    expect(selectCapacityQueue([{ id: "q1" }, { id: "q2" }], "q2", "q1")?.id).toBe("q2");
    expect(resolvePulseAccount([{ id: "a1", role: "OPS_MANAGER" }], "foreign").account).toBeUndefined();

    expect(
      evaluateClosedFinancialEvidence({
        currency: "USD",
        minorUnitExponent: 2,
        complete: true,
        controller: "c1",
        reportingTimezone: "UTC",
        source: "erp",
        closedAt: "2026-11-01T00:00:00Z", // premature: before period end!
        window: { from: "2026-11-01", through: "2026-11-30" },
        scopes: [{ accountId: "a1", teamId: null }],
        rows: [
          {
            id: "inv1",
            sourceRef: "inv1",
            kind: "INVOICE",
            accountId: "a1",
            teamId: null,
            date: "2026-11-05",
            amountMinor: 1000,
            currency: "USD",
            status: "POSTED",
            creditTreatment: "SEPARATE",
          },
          {
            id: "cost1",
            sourceRef: "cost1",
            kind: "COST",
            accountId: "a1",
            teamId: null,
            date: "2026-11-05",
            amountMinor: 500,
            currency: "USD",
            status: "POSTED",
          },
        ],
      }),
    ).toBeNull();
    expect(
      compareFinancialEvidence({
        baseline: {},
        observed: {},
        start: "2026-11-01",
        through: "2026-11-07",
        frozenAt: "2026-10-31T00:00:00Z",
        startAt: "2026-11-01T00:00:00Z",
      }),
    ).toBeNull();
  });
});
