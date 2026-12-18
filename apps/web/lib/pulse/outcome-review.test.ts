import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  audit: vi.fn(),
  tx: {
    pulseIntervention: { findFirst: vi.fn(), update: vi.fn() },
    pulseAuditEvent: { findFirst: vi.fn(), findMany: vi.fn() },
    pulseFinancialClaim: { findMany: vi.fn() },
    pulseFinancialClose: { findFirst: vi.fn() },
    pulseRecord: { findMany: vi.fn() },
    pulseWorkType: { findMany: vi.fn() },
    pulseReservation: { updateMany: vi.fn() },
  },
}));
vi.mock("./access", () => ({
  accountAccess: mocks.access,
  audit: mocks.audit,
  json: (v: unknown) => v,
  serial: (fn: (tx: unknown) => unknown) => fn(mocks.tx),
}));
vi.mock("./notifications", () => ({ notifyActionOwner: vi.fn() }));
import {
  outcomeReviewDetails,
  resubmitOutcome,
  reviewOutcome,
} from "./outcome-review";

const input = {
  organizationId: "org",
  id: "action",
  version: 1,
  decision: "RETURN" as const,
  rationale: "Incomplete",
  correctiveAction: "Add records",
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({
    grant: {
      role: "COO_EXECUTIVE",
      teamIds: [],
      duties: ["OUTCOME_REVIEWER"],
    },
    financial: true,
    account: { revision: 3 },
    bpo: { demoRun: 0 },
  });
  mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
    id: "action",
    organizationId: "org",
    accountId: "account",
    ownerId: "owner",
    version: 1,
    status: "COMPLETED",
    start: new Date("2026-01-01"),
    end: new Date("2026-01-08"),
    scenario: {
      organizationId: "org",
      accountId: "account",
      teamIds: [],
      demoRun: 0,
      workflow: "SERVICE_RECOVERY",
      createdAt: new Date("2025-12-20"),
      baseline: {
        evidence: {
          start: "2025-12-01T00:00:00.000Z",
          end: "2025-12-19T00:00:00.000Z",
          rawRecords: 2,
        },
      },
    },
  });
  mocks.tx.pulseAuditEvent.findFirst.mockResolvedValue({ actorId: "approver" });
  mocks.tx.pulseAuditEvent.findMany.mockResolvedValue([]);
  mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([]);
  mocks.tx.pulseRecord.findMany.mockResolvedValue([]);
  mocks.tx.pulseWorkType.findMany.mockResolvedValue([]);
});
describe("outcome review governance", () => {
  it.each([{ organizationId: "foreign" }, { accountId: "foreign" }])(
    "rejects a mismatched scenario scope %o before exposing the baseline",
    async (scope) => {
      const action = await mocks.tx.pulseIntervention.findFirst();
      mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
        ...action,
        scenario: { ...action.scenario, ...scope },
      });
      await expect(outcomeReviewDetails("reviewer", input)).rejects.toThrow(
        /scope/i,
      );
      await expect(reviewOutcome("reviewer", input)).rejects.toThrow(/scope/i);
      expect(mocks.tx.pulseRecord.findMany).not.toHaveBeenCalled();
      expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
    },
  );
  it.each(["BASELINE", "OBSERVATION"])(
    "keeps former %s controllers independent after a duty change",
    async (stage) => {
      mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
        { actorId: "binder", stage, detail: { closeId: "close" } },
      ]);
      mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({ id: "close" });
      for (const actor of ["binder", "attestor"]) {
        const details = await outcomeReviewDetails(actor, input);
        expect(details.canReview).toBe(false);
        await expect(
          reviewOutcome(actor, {
            ...input,
            evidenceRevision: details.evidenceRevision,
            evidenceFingerprint: details.evidenceFingerprint,
          }),
        ).rejects.toThrow(/independent/i);
      }
      expect(mocks.tx.pulseFinancialClose.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId: "org",
            accountId: "account",
            id: { in: ["close"] },
            controllerId: "attestor",
          },
        }),
      );
      expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
    },
  );
  it("scopes approval to this account and rechecks financial participation on submit", async () => {
    const details = await outcomeReviewDetails("reviewer", input);
    expect(details.canReview).toBe(true);
    expect(mocks.tx.pulseAuditEvent.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          organizationId: "org",
          accountId: "account",
          entityId: "action",
          action: "APPROVED",
        },
      }),
    );
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      { actorId: "reviewer", stage: "BASELINE", detail: { closeId: "close" } },
    ]);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/independent/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it.each([false, undefined])(
    "does not infer evidence from VERIFIED when the audit reports %s",
    async (evidenceReady) => {
      const action = await mocks.tx.pulseIntervention.findFirst();
      mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
        ...action,
        status: "VERIFIED",
        observation: { backlog: 9 },
      });
      mocks.tx.pulseAuditEvent.findMany.mockResolvedValue([
        { action: "VERIFIED", detail: { evidenceReady } },
      ]);
      expect(
        (await outcomeReviewDetails("reviewer", input)).evidenceReady,
      ).toBe(false);
    },
  );
  it.each([
    ["SERVICE_RECOVERY", "2025-12-31"],
    ["QUALITY_RECOVERY", "2026-01-02"],
    ["MARGIN_RECOVERY", "2026-01-02"],
  ])("requires in-window evidence for %s", async (workflow, arrivedAt) => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      scenario: { ...action.scenario, workflow },
    });
    const occurredAt = new Date("2026-01-02");
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      { kind: "WORK_ITEM", occurredAt, payload: { arrivedAt } },
      {
        kind: "TIME_ENTRY",
        occurredAt,
        payload: { hours: 2, category: "PRODUCTIVE" },
      },
    ]);
    const details = await outcomeReviewDetails("reviewer", input);
    expect(details.evidenceReady).toBe(false);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        decision: "VERIFY",
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/insufficient observed/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("requires corrective action for a returned review", async () => {
    await expect(
      reviewOutcome("reviewer", { ...input, correctiveAction: " " }),
    ).rejects.toThrow(/corrective/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("rejects the owner, approver, proposer, un-dutied leadership, and stale submissions", async () => {
    await expect(reviewOutcome("owner", input)).rejects.toThrow(/review/i);
    await expect(reviewOutcome("approver", input)).rejects.toThrow(/review/i);
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValueOnce({
      ...action,
      scenario: { ...action.scenario, creatorId: "proposer" },
    });
    await expect(reviewOutcome("proposer", input)).rejects.toThrow(/review/i);
    mocks.access.mockResolvedValueOnce({
      grant: { role: "COO_EXECUTIVE", teamIds: [], duties: [] },
      financial: true,
      account: { revision: 3 },
      bpo: { demoRun: 0 },
    });
    await expect(reviewOutcome("reviewer", input)).rejects.toThrow(/review/i);
    await expect(
      reviewOutcome("reviewer", { ...input, version: 2 }),
    ).rejects.toThrow(/stale/i);
  });
  it("persists a return and rationale in the audit history", async () => {
    const details = await outcomeReviewDetails("reviewer", input);
    await reviewOutcome("reviewer", {
      ...input,
      evidenceRevision: details.evidenceRevision,
      evidenceFingerprint: details.evidenceFingerprint,
    });
    expect(mocks.tx.pulseIntervention.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "RETURNED" }),
      }),
    );
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.anything(),
      "org",
      "reviewer",
      "RETURNED",
      "action",
      expect.objectContaining({
        rationale: "Incomplete",
        correctiveAction: "Add records",
      }),
      "account",
    );
  });
  it("rejects verification if the evidence fingerprint changes without a revision change", async () => {
    const date = new Date("2026-01-02");
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      {
        kind: "WORK_ITEM",
        occurredAt: date,
        payload: { arrivedAt: "2026-01-02", workTypeId: "w" },
      },
      {
        kind: "TIME_ENTRY",
        occurredAt: date,
        payload: { category: "PRODUCTIVE", hours: 2 },
      },
    ]);
    mocks.tx.pulseWorkType.findMany.mockResolvedValue([
      { id: "w", standardMinutes: 30, complexity: 1 },
    ]);
    const details = await outcomeReviewDetails("reviewer", input);
    mocks.tx.pulseWorkType.findMany.mockResolvedValue([
      { id: "w", standardMinutes: 60, complexity: 1 },
    ]);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        decision: "VERIFY",
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/evidence changed/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("rejects a return when evidence changed after the reviewer opened it", async () => {
    const details = await outcomeReviewDetails("reviewer", input);
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      {
        kind: "TIME_ENTRY",
        occurredAt: new Date("2026-01-02"),
        payload: { hours: 2 },
      },
    ]);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/evidence changed/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("does not accept review decisions before observation closes", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      end: new Date(Date.now() + 86400000),
    });
    const details = await outcomeReviewDetails("reviewer", input);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/window is still open/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("does not treat an unrelated historical work item as observation evidence", async () => {
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      {
        kind: "WORK_ITEM",
        occurredAt: new Date("2025-12-02"),
        payload: { arrivedAt: "2025-12-02" },
      },
      {
        kind: "TIME_ENTRY",
        occurredAt: new Date("2026-01-02"),
        payload: { category: "PRODUCTIVE", hours: 2 },
      },
    ]);
    const details = await outcomeReviewDetails("reviewer", input);
    expect(details.evidenceReady).toBe(false);
  });
  it("returns the persisted review snapshot with financial fields hidden", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "RETURNED",
      observation: { backlog: 9, finance: { revenue: 100 } },
    });
    mocks.access.mockResolvedValue({
      grant: { role: "TEAM_LEAD", teamIds: [] },
      financial: false,
      account: { revision: 3 },
      bpo: { demoRun: 0 },
    });
    const details = await outcomeReviewDetails("viewer", input);
    expect(details.observation).toEqual({ backlog: 9 });
    expect(mocks.tx.pulseRecord.findMany).not.toHaveBeenCalled();
  });
  it("records the checked evidence fingerprint alongside a verification", async () => {
    const date = new Date("2026-01-02");
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      {
        kind: "WORK_ITEM",
        occurredAt: date,
        payload: { arrivedAt: "2026-01-02" },
      },
      {
        kind: "TIME_ENTRY",
        occurredAt: date,
        payload: { category: "PRODUCTIVE", hours: 2 },
      },
    ]);
    const details = await outcomeReviewDetails("reviewer", input);
    await reviewOutcome("reviewer", {
      ...input,
      decision: "VERIFY",
      evidenceRevision: details.evidenceRevision,
      evidenceFingerprint: details.evidenceFingerprint,
    });
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.anything(),
      "org",
      "reviewer",
      "VERIFIED",
      "action",
      expect.objectContaining({
        evidenceFingerprint: details.evidenceFingerprint,
      }),
      "account",
    );
  });
  it("reopens only the exact verified snapshot and redacts the audit copy", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    const occurredAt = new Date("2026-01-02");
    mocks.tx.pulseRecord.findMany.mockResolvedValue([
      { kind: "WORK_ITEM", occurredAt, payload: { arrivedAt: "2026-01-02" } },
      {
        kind: "TIME_ENTRY",
        occurredAt,
        payload: { category: "PRODUCTIVE", hours: 2 },
      },
    ]);
    const details = await outcomeReviewDetails("reviewer", input);
    await reviewOutcome("reviewer", {
      ...input,
      decision: "VERIFY",
      evidenceRevision: details.evidenceRevision,
      evidenceFingerprint: details.evidenceFingerprint,
    });
    const detail = mocks.audit.mock.calls[0]![5];
    mocks.tx.pulseAuditEvent.findMany.mockResolvedValue([
      { action: "VERIFIED", detail },
    ]);
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "VERIFIED",
      observation: structuredClone(detail.observation),
    });
    const saved = await outcomeReviewDetails("reviewer", input);
    expect(saved.evidenceReady).toBe(true);
    expect(saved.history[0]?.detail).not.toHaveProperty("observation");
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "VERIFIED",
      observation: { ...detail.observation, paidHours: 99 },
    });
    expect((await outcomeReviewDetails("reviewer", input)).evidenceReady).toBe(
      false,
    );
  });
  it("rejects verification when observations lack the required evidence", async () => {
    const details = await outcomeReviewDetails("reviewer", input);
    expect(details.evidenceReady).toBe(false);
    await expect(
      reviewOutcome("reviewer", {
        ...input,
        decision: "VERIFY",
        evidenceRevision: details.evidenceRevision,
        evidenceFingerprint: details.evidenceFingerprint,
      }),
    ).rejects.toThrow(/insufficient observed/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("records an insufficient evidence decision without verifying", async () => {
    const details = await outcomeReviewDetails("reviewer", input);
    await reviewOutcome("reviewer", {
      ...input,
      decision: "INSUFFICIENT_EVIDENCE",
      evidenceRevision: details.evidenceRevision,
      evidenceFingerprint: details.evidenceFingerprint,
    });
    expect(mocks.tx.pulseIntervention.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "INSUFFICIENT_EVIDENCE" }),
      }),
    );
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.anything(),
      "org",
      "reviewer",
      "INSUFFICIENT_EVIDENCE",
      "action",
      expect.objectContaining({
        rationale: "Incomplete",
        evidenceReady: false,
      }),
      "account",
    );
    expect(mocks.tx.pulseReservation.updateMany).not.toHaveBeenCalled();
  });
  it.each(["RETURNED", "INSUFFICIENT_EVIDENCE"])(
    "allows the owner to resubmit a %s outcome and appends history",
    async (status) => {
      const action = await mocks.tx.pulseIntervention.findFirst();
      mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
        ...action,
        status,
      });
      await resubmitOutcome("owner", input);
      expect(mocks.tx.pulseIntervention.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { status: "COMPLETED", version: { increment: 1 } },
        }),
      );
      expect(mocks.audit).toHaveBeenCalledWith(
        expect.anything(),
        "org",
        "owner",
        "RESUBMITTED",
        "action",
        { previous: status },
        "account",
      );
    },
  );
  it("rejects resubmission by anyone except the intervention owner", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "RETURNED",
    });
    await expect(resubmitOutcome("reviewer", input)).rejects.toThrow(
      /only the intervention owner/i,
    );
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
  it("rejects repeated or stale verification without writing another review", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "VERIFIED",
      version: 2,
    });
    await expect(
      reviewOutcome("reviewer", { ...input, decision: "VERIFY" }),
    ).rejects.toThrow(/stale/i);
    await expect(
      reviewOutcome("reviewer", { ...input, version: 2, decision: "VERIFY" }),
    ).rejects.toThrow(/stale/i);
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
  it("rejects review when account access is denied", async () => {
    mocks.access.mockRejectedValue(new Error("Client or team access denied"));
    await expect(reviewOutcome("reviewer", input)).rejects.toThrow(
      /access denied/i,
    );
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("rejects a review outside the reviewer's team scope", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      scenario: { ...action.scenario, teamIds: ["other-team"] },
    });
    mocks.access.mockResolvedValue({
      grant: { role: "TEAM_LEAD", teamIds: ["my-team"] },
      financial: false,
      account: { revision: 3 },
      bpo: { demoRun: 0 },
    });
    await expect(reviewOutcome("reviewer", input)).rejects.toThrow(
      /outside your scope/i,
    );
    expect(mocks.tx.pulseIntervention.update).not.toHaveBeenCalled();
  });
});
