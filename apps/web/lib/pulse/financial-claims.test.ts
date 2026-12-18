import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  audit: vi.fn(),
  tx: {
    pulseIntervention: { findFirst: vi.fn() },
    pulseFinancialClose: { findFirst: vi.fn() },
    pulseFinancialClaim: { findMany: vi.fn(), create: vi.fn() },
    pulseAuditEvent: { findFirst: vi.fn() },
  },
}));
vi.mock("./access", () => ({
  accountAccess: mocks.access,
  audit: mocks.audit,
  json: (v: unknown) => v,
  serial: (fn: (tx: unknown) => unknown) => fn(mocks.tx),
}));
import {
  financialClaims,
  freezeFinancialBaseline,
  recordFinancialObservation,
  reverseFinancialClaim,
  verifyFinancialClaim,
} from "./financial-claims";

const evidence = {
  currency: "USD",
  reportingTimezone: "UTC",
  minorUnitExponent: 2,
  complete: true,
  controller: "controller",
  source: "journal",
  closedAt: "2026-09-01T00:00:00.000Z",
  window: { from: "2026-08-02", through: "2026-08-31" },
  scopes: [{ accountId: "account", teamId: "team" }],
  rows: [
    {
      id: "invoice",
      sourceRef: "inv",
      kind: "INVOICE",
      status: "POSTED",
      accountId: "account",
      teamId: "team",
      date: "2026-08-03",
      amountMinor: 12000,
      currency: "USD",
      creditTreatment: "SEPARATE",
    },
    {
      id: "cost",
      sourceRef: "cost",
      kind: "COST",
      status: "POSTED",
      accountId: "account",
      teamId: "team",
      date: "2026-08-03",
      amountMinor: 2000,
      currency: "USD",
    },
  ],
};
const observation = { arrivals: 5, paidHours: 2 };
const verification = {
  actorId: "reviewer",
  detail: {
    evidenceReady: true,
    evidenceFingerprint: "a".repeat(64),
    observation,
  },
};
const input = {
  organizationId: "org",
  id: "action",
  closeId: "close",
  version: 0,
};
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-09-30T00:00:00Z"));
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({
    grant: {
      role: "COO_EXECUTIVE",
      duties: ["FINANCE_CONTROLLER"],
      teamIds: [],
    },
    bpo: { timezone: "UTC", demoRun: 0 },
  });
  mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
    id: "action",
    organizationId: "org",
    accountId: "account",
    ownerId: "owner",
    observation,
    status: "APPROVED",
    start: new Date("2026-10-01T00:00:00Z"),
    end: new Date("2026-10-31T00:00:00Z"),
    scenario: {
      organizationId: "org",
      accountId: "account",
      creatorId: "proposer",
      teamIds: ["team"],
      demoRun: 0,
    },
  });
  mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
    id: "close",
    version: 1,
    evidenceHash: "hash",
    evidence,
    createdAt: new Date("2026-09-02T00:00:00Z"),
  });
  mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([]);
  mocks.tx.pulseFinancialClaim.create.mockResolvedValue({
    id: "claim",
    version: 1,
  });
  mocks.tx.pulseAuditEvent.findFirst.mockImplementation(async ({ where }) => {
    if (where.action === "VERIFIED") return verification;
    if (where.action === "APPROVED") return { actorId: "approver" };
    return ["approver", "reviewer"].some((actor) =>
      where.actorId.in.includes(actor),
    )
      ? { id: "conflict" }
      : null;
  });
});
describe("independent financial verification", () => {
  it.each([
    null,
    { actorId: "reviewer", detail: { evidenceReady: true } },
    {
      ...verification,
      detail: { ...verification.detail, evidenceReady: false },
    },
    {
      ...verification,
      detail: { ...verification.detail, observation: { arrivals: 100 } },
    },
    { ...verification, actorId: "owner" },
  ])(
    "rejects unsubstantiated VERIFIED status with an invalid operational receipt %o",
    async (receipt) => {
      const action = await mocks.tx.pulseIntervention.findFirst();
      mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
        ...action,
        status: "VERIFIED",
      });
      mocks.access.mockResolvedValue({
        grant: {
          role: "COO_EXECUTIVE",
          teamIds: [],
          duties: ["OUTCOME_REVIEWER"],
        },
        bpo: { timezone: "UTC", demoRun: 0 },
      });
      vi.setSystemTime(new Date("2026-11-15"));
      mocks.tx.pulseAuditEvent.findFirst
        .mockResolvedValueOnce({ actorId: "approver" })
        .mockResolvedValueOnce(receipt);
      await expect(
        verifyFinancialClaim("reviewer", { ...input, rationale: "checked" }),
      ).rejects.toThrow(/operational/i);
      expect(mocks.tx.pulseAuditEvent.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            organizationId: "org",
            accountId: "account",
            entityId: "action",
            action: "VERIFIED",
          },
        }),
      );
      expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
    },
  );
  it("rejects a foreign scenario for every financial operation", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      scenario: { ...action.scenario, organizationId: "foreign" },
    });
    const review = { ...input, targetId: "verified", rationale: "checked" };
    for (const fn of [
      financialClaims,
      freezeFinancialBaseline,
      recordFinancialObservation,
      verifyFinancialClaim,
      reverseFinancialClaim,
    ]) {
      await expect(fn("controller", review)).rejects.toThrow(/scope/i);
    }
    expect(mocks.tx.pulseFinancialClaim.findMany).not.toHaveBeenCalled();
    expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
  });
  it("rejects a legacy role-only reviewer for a new financial claim", async () => {
    mocks.access.mockResolvedValue({
      grant: { role: "OPS_MANAGER", duties: undefined, teamIds: [] },
      bpo: { timezone: "UTC", demoRun: 0 },
    });
    await expect(
      verifyFinancialClaim("manager", {
        organizationId: "org",
        id: "action",
        version: 2,
        rationale: "evidence checked",
      }),
    ).rejects.toThrow(/review/i);
    expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
  });
  it("rejects self-review and verifies a comparable observation with an independent reviewer", async () => {
    vi.setSystemTime(new Date("2026-11-15T00:00:00Z"));
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "VERIFIED",
      ownerId: "owner",
    });
    mocks.access.mockResolvedValue({
      grant: {
        role: "COO_EXECUTIVE",
        duties: ["OUTCOME_REVIEWER"],
        teamIds: [],
      },
      bpo: { timezone: "UTC", demoRun: 0 },
    });
    const follow = {
      ...evidence,
      controller: "other-controller",
      closedAt: "2026-11-01T00:00:00Z",
      window: { from: "2026-10-01", through: "2026-10-30" },
      rows: evidence.rows.map((row) => ({
        ...row,
        date: row.date.replace("08-", "10-"),
      })),
    };
    const base = {
      id: "base",
      version: 1,
      controllerId: "controller",
      evidenceHash: "baseline-hash",
      evidence,
      createdAt: new Date("2026-09-02"),
    };
    const current = {
      id: "current",
      version: 1,
      controllerId: "other-controller",
      evidenceHash: "current-hash",
      evidence: follow,
      createdAt: new Date("2026-11-02"),
    };
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string; fromDate?: string } }) =>
        where.id === "base" || where.fromDate === "2026-08-02" ? base : current,
    );
    const records = [
      {
        id: "baseline",
        version: 1,
        stage: "BASELINE",
        actorId: "controller",
        detail: {
          closeId: "base",
          closeVersion: 1,
          evidenceHash: "baseline-hash",
          frozenAt: "2026-09-30T00:00:00.000Z",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
      {
        id: "observation",
        version: 2,
        stage: "OBSERVATION",
        actorId: "recorder",
        detail: {
          baselineCloseId: "base",
          closeId: "current",
          closeVersion: 1,
          evidenceHash: "current-hash",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ];
    mocks.tx.pulseFinancialClaim.findMany.mockImplementation(
      async ({ where }: { where: { interventionId?: string } }) =>
        where.interventionId ? records : [],
    );
    mocks.tx.pulseFinancialClaim.create.mockResolvedValue({
      id: "verified",
      version: 3,
    });
    const review = {
      organizationId: "org",
      id: "action",
      version: 2,
      rationale: "Source and comparison reviewed",
    };
    await expect(verifyFinancialClaim("owner", review)).rejects.toThrow(
      /review/i,
    );
    await expect(verifyFinancialClaim("approver", review)).rejects.toThrow(
      /review/i,
    );
    await expect(verifyFinancialClaim("controller", review)).rejects.toThrow(
      /review/i,
    );
    mocks.tx.pulseFinancialClaim.findMany.mockImplementation(
      async ({ where }: { where: { interventionId?: string } }) =>
        where.interventionId
          ? records
          : [
              {
                stage: "VERIFIED",
                detail: { from: "2026-10-10", through: "2026-11-01" },
              },
            ],
    );
    await expect(verifyFinancialClaim("reviewer", review)).rejects.toThrow(
      /overlap/i,
    );
    mocks.tx.pulseFinancialClaim.findMany.mockImplementation(
      async ({ where }: { where: { interventionId?: string } }) =>
        where.interventionId ? records : [],
    );
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string; fromDate?: string } }) =>
        where.fromDate === "2026-08-02"
          ? { ...base, id: "corrected" }
          : where.id === "base"
            ? base
            : current,
    );
    await expect(verifyFinancialClaim("reviewer", review)).rejects.toThrow(
      /changed/i,
    );
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string; fromDate?: string } }) =>
        where.id === "base" || where.fromDate === "2026-08-02" ? base : current,
    );
    mocks.tx.pulseFinancialClaim.findMany.mockImplementation(
      async ({ where }: { where: { interventionId?: string } }) =>
        where.interventionId
          ? records
          : [
              {
                id: "other",
                stage: "VERIFIED",
                detail: { from: "2026-10-10", through: "2026-11-01" },
              },
              {
                id: "reversal",
                stage: "REVERSED",
                detail: { reverses: "other" },
              },
            ],
    );
    await expect(verifyFinancialClaim("reviewer", review)).resolves.toEqual({
      id: "verified",
      version: 3,
    });
  });
});
describe("financial observation", () => {
  it("records a complete matched close after the intervention window", async () => {
    vi.setSystemTime(new Date("2026-11-15T00:00:00Z"));
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "COMPLETED",
    });
    const follow = {
      ...evidence,
      closedAt: "2026-11-01T00:00:00Z",
      window: { from: "2026-10-01", through: "2026-10-30" },
      rows: evidence.rows.map((row) => ({
        ...row,
        date: row.date.replace("08-", "10-"),
      })),
    };
    const base = {
      id: "base",
      version: 1,
      evidenceHash: "baseline-hash",
      evidence,
      createdAt: new Date("2026-09-02"),
    };
    const current = {
      id: "current",
      version: 1,
      evidenceHash: "current-hash",
      evidence: follow,
      createdAt: new Date("2026-11-02"),
    };
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string; fromDate?: string } }) =>
        where.id === "base" || where.fromDate === "2026-08-02" ? base : current,
    );
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      {
        version: 1,
        stage: "BASELINE",
        detail: {
          closeId: "base",
          closeVersion: 1,
          evidenceHash: "baseline-hash",
          frozenAt: "2026-09-30T00:00:00.000Z",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ]);
    mocks.tx.pulseFinancialClaim.create.mockResolvedValue({
      id: "observation",
      version: 2,
    });
    for (const actor of ["owner", "proposer", "approver", "reviewer"]) {
      await expect(
        recordFinancialObservation(actor, {
          ...input,
          closeId: "current",
          version: 1,
        }),
      ).rejects.toThrow(/independent/i);
    }
    expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
    await expect(
      recordFinancialObservation("controller", {
        ...input,
        closeId: "current",
        version: 1,
      }),
    ).resolves.toEqual({ id: "observation", version: 2 });
    expect(mocks.tx.pulseFinancialClaim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ stage: "OBSERVATION" }),
      }),
    );
  });
});
describe("financial comparison reversal", () => {
  it("appends a reversal without modifying the original verification", async () => {
    const action = await mocks.tx.pulseIntervention.findFirst();
    mocks.tx.pulseIntervention.findFirst.mockResolvedValue({
      ...action,
      status: "VERIFIED",
      ownerId: "owner",
    });
    mocks.access.mockResolvedValue({
      grant: {
        role: "COO_EXECUTIVE",
        duties: ["OUTCOME_REVIEWER"],
        teamIds: [],
      },
      bpo: { timezone: "UTC", demoRun: 0 },
    });
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      {
        id: "baseline",
        version: 1,
        stage: "BASELINE",
        actorId: "freezer",
        detail: { closeId: "base" },
      },
      {
        id: "observation",
        version: 2,
        stage: "OBSERVATION",
        actorId: "recorder",
        detail: {},
      },
      {
        id: "verified",
        version: 3,
        stage: "VERIFIED",
        detail: {
          baselineCloseId: "base",
          observedCloseId: "observed",
          observationId: "observation",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ]);
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id: string } }) => ({
        controllerId: where.id === "base" ? "controller" : "other-controller",
      }),
    );
    mocks.tx.pulseFinancialClaim.create.mockResolvedValue({
      id: "reversal",
      version: 4,
    });
    await expect(
      reverseFinancialClaim("reviewer", {
        organizationId: "org",
        id: "action",
        targetId: "verified",
        version: 3,
        rationale: "Source correction",
      }),
    ).resolves.toEqual({ id: "reversal", version: 4 });
    expect(mocks.tx.pulseFinancialClaim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stage: "REVERSED",
          detail: expect.objectContaining({ reverses: "verified" }),
        }),
      }),
    );
    await expect(
      reverseFinancialClaim("controller", {
        organizationId: "org",
        id: "action",
        targetId: "verified",
        version: 3,
        rationale: "Correct source",
      }),
    ).rejects.toThrow(/review/i);
    await expect(
      reverseFinancialClaim("recorder", {
        organizationId: "org",
        id: "action",
        targetId: "verified",
        version: 3,
        rationale: "Correct source",
      }),
    ).rejects.toThrow(/review/i);
  });
});
describe("financial claim history", () => {
  it("marks a baseline superseded when its source has a newer version", async () => {
    mocks.access.mockResolvedValue({
      financial: true,
      grant: {
        role: "COO_EXECUTIVE",
        duties: ["OUTCOME_REVIEWER"],
        teamIds: [],
      },
      bpo: { timezone: "UTC", demoRun: 0 },
    });
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      {
        id: "baseline",
        version: 1,
        stage: "BASELINE",
        detail: {
          closeId: "base",
          closeVersion: 1,
          evidenceHash: "old",
          frozenAt: "2026-09-01T00:00:00Z",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ]);
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string } }) =>
        where.id
          ? {
              id: "base",
              fromDate: "2026-08-02",
              throughDate: "2026-08-31",
              evidenceHash: "old",
            }
          : { id: "new" },
    );
    await expect(
      financialClaims("reviewer", { organizationId: "org", id: "action" }),
    ).resolves.toEqual([
      expect.objectContaining({ id: "baseline", disposition: "SUPERSEDED" }),
    ]);
  });
  it("does not present a baseline using a changed reporting timezone as current", async () => {
    mocks.access.mockResolvedValue({
      financial: true,
      grant: {
        role: "COO_EXECUTIVE",
        duties: ["OUTCOME_REVIEWER"],
        teamIds: [],
      },
      bpo: { timezone: "Asia/Kolkata", demoRun: 0 },
    });
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      {
        id: "baseline",
        version: 1,
        stage: "BASELINE",
        detail: {
          closeId: "base",
          closeVersion: 1,
          evidenceHash: "old",
          frozenAt: "2026-09-02T00:00:00Z",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ]);
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      id: "base",
      fromDate: "2026-08-02",
      throughDate: "2026-08-31",
      evidenceHash: "old",
      evidence,
    });
    await expect(
      financialClaims("reviewer", { organizationId: "org", id: "action" }),
    ).resolves.toEqual([
      expect.objectContaining({ disposition: "SUPERSEDED" }),
    ]);
  });
});
afterEach(() => vi.useRealTimers());
describe("financial baseline binding", () => {
  it.each(["owner", "proposer", "approver"])(
    "rejects a baseline bound by the %s",
    async (actor) => {
      await expect(freezeFinancialBaseline(actor, input)).rejects.toThrow(
        /independent/i,
      );
      expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
    },
  );
  it("rejects indirect binding of an owner's attestation", async () => {
    const close = await mocks.tx.pulseFinancialClose.findFirst();
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      ...close,
      controllerId: "owner",
    });
    await expect(freezeFinancialBaseline("controller", input)).rejects.toThrow(
      /independent/i,
    );
    expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
  });
  it("freezes current matched evidence before the intervention starts", async () => {
    await expect(freezeFinancialBaseline("controller", input)).resolves.toEqual(
      { id: "claim", version: 1 },
    );
    expect(mocks.tx.pulseFinancialClaim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stage: "BASELINE",
          actorId: "controller",
        }),
      }),
    );
  });
  it("rejects a baseline after the intervention begins", async () => {
    vi.setSystemTime(new Date("2026-10-01T00:00:00Z"));
    await expect(freezeFinancialBaseline("controller", input)).rejects.toThrow(
      /before/i,
    );
    expect(mocks.tx.pulseFinancialClaim.create).not.toHaveBeenCalled();
  });
  it("rejects mismatched scopes and stale claim versions", async () => {
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([{ version: 1 }]);
    await expect(freezeFinancialBaseline("controller", input)).rejects.toThrow(
      /stale/i,
    );
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([]);
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      id: "close",
      version: 1,
      evidenceHash: "hash",
      evidence: {
        ...evidence,
        scopes: [{ accountId: "account", teamId: "other" }],
      },
      createdAt: new Date("2026-09-02"),
    });
    await expect(freezeFinancialBaseline("controller", input)).rejects.toThrow(
      /scope|evidence/i,
    );
  });
  it("preserves an old baseline while binding a corrected close before execution", async () => {
    const older = {
      id: "old",
      version: 1,
      evidenceHash: "old-hash",
      evidence: {
        ...evidence,
        rows: evidence.rows.map((row) => ({ ...row, status: undefined })),
      },
      createdAt: new Date("2026-09-02T00:00:00Z"),
    };
    const corrected = {
      id: "close",
      version: 2,
      evidenceHash: "new-hash",
      evidence,
      createdAt: new Date("2026-09-03T00:00:00Z"),
    };
    mocks.tx.pulseFinancialClaim.findMany.mockResolvedValue([
      {
        id: "old-binding",
        version: 1,
        stage: "BASELINE",
        detail: {
          closeId: "old",
          closeVersion: 1,
          evidenceHash: "old-hash",
          frozenAt: "2026-09-02T00:00:00Z",
          from: "2026-10-01",
          through: "2026-10-30",
        },
      },
    ]);
    mocks.tx.pulseFinancialClose.findFirst.mockImplementation(
      async ({ where }: { where: { id?: string } }) =>
        where.id === "old" ? older : corrected,
    );
    mocks.tx.pulseFinancialClaim.create.mockResolvedValue({
      id: "new-binding",
      version: 2,
    });
    await expect(
      freezeFinancialBaseline("controller", { ...input, version: 1 }),
    ).resolves.toEqual({ id: "new-binding", version: 2 });
    expect(mocks.tx.pulseFinancialClaim.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          detail: expect.objectContaining({ supersedes: "old-binding" }),
        }),
      }),
    );
  });
});
