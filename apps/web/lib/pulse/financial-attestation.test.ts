import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  audit: vi.fn(),
  tx: {
    pulseFinancialClose: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
    },
    pulseTeam: { count: vi.fn() },
  },
}));
vi.mock("./access", () => ({
  accountAccess: mocks.access,
  audit: mocks.audit,
  json: (v: unknown) => v,
  serial: (fn: (tx: unknown) => unknown) => fn(mocks.tx),
}));
import {
  attestFinancialClose,
  financialCloses,
  financialCloseVersion,
} from "./financial-attestation";

const evidence = {
  currency: "USD",
  minorUnitExponent: 2,
  complete: true,
  controller: "client-supplied",
  reportingTimezone: "UTC",
  source: "journal",
  closedAt: "2026-10-01T00:00:00.000Z",
  window: { from: "2026-09-01", through: "2026-09-30" },
  scopes: [{ accountId: "account", teamId: "team" }],
  rows: [
    {
      id: "invoice",
      sourceRef: "inv",
      kind: "INVOICE",
      status: "POSTED",
      accountId: "account",
      teamId: "team",
      date: "2026-09-01",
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
      date: "2026-09-01",
      amountMinor: 2000,
      currency: "USD",
    },
  ],
};
const input = {
  organizationId: "org",
  accountId: "account",
  version: 0,
  evidence,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({
    financial: true,
    bpo: { timezone: "UTC" },
    grant: {
      role: "COO_EXECUTIVE",
      teamIds: [],
      duties: ["FINANCE_CONTROLLER"],
    },
  });
  mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue(null);
  mocks.tx.pulseFinancialClose.create.mockResolvedValue({
    id: "close-1",
    version: 1,
  });
  mocks.tx.pulseTeam.count.mockResolvedValue(1);
});
describe("financial close attestation", () => {
  it("records authenticated controller identity and account scope", async () => {
    await attestFinancialClose("controller-1", {
      ...input,
      evidence: { ...evidence, reportingTimezone: "America/New_York" },
    });
    expect(mocks.access).toHaveBeenCalledWith(
      "controller-1",
      "org",
      "account",
      undefined,
      mocks.tx,
    );
    expect(mocks.tx.pulseFinancialClose.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          controllerId: "controller-1",
          evidence: expect.objectContaining({
            controller: "controller-1",
            reportingTimezone: "UTC",
          }),
        }),
      }),
    );
  });
  it("does not require the client to supply a controller identity", async () => {
    const noController: Partial<typeof evidence> = { ...evidence };
    delete noController.controller;
    await expect(
      attestFinancialClose("controller-1", {
        ...input,
        evidence: noController,
      }),
    ).resolves.toEqual({ id: "close-1", version: 1 });
  });
  it("rejects an actor without attestation duty", async () => {
    mocks.access.mockResolvedValue({
      grant: { role: "COO_EXECUTIVE", teamIds: [], duties: [] },
    });
    await expect(attestFinancialClose("person", input)).rejects.toThrow(
      /attestation/i,
    );
    expect(mocks.tx.pulseFinancialClose.create).not.toHaveBeenCalled();
  });
  it("does not grant new attestation authority through a legacy role-only grant", async () => {
    mocks.access.mockResolvedValue({
      grant: { role: "OPS_MANAGER", teamIds: [], duties: undefined },
    });
    await expect(attestFinancialClose("legacy-manager", input)).rejects.toThrow(
      /attestation/i,
    );
    expect(mocks.tx.pulseFinancialClose.create).not.toHaveBeenCalled();
  });
  it("rejects stale versions and cross-account evidence", async () => {
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({ version: 1 });
    await expect(attestFinancialClose("controller-1", input)).rejects.toThrow(
      /stale/i,
    );
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue(null);
    await expect(
      attestFinancialClose("controller-1", {
        ...input,
        evidence: {
          ...evidence,
          scopes: [{ accountId: "other", teamId: "team" }],
        },
      }),
    ).rejects.toThrow(/scope|evidence/i);
    expect(mocks.tx.pulseFinancialClose.create).not.toHaveBeenCalled();
  });
  it("rejects unknown team scope before attesting", async () => {
    mocks.tx.pulseTeam.count.mockResolvedValue(0);
    await expect(attestFinancialClose("controller-1", input)).rejects.toThrow(
      /team/i,
    );
    expect(mocks.tx.pulseFinancialClose.create).not.toHaveBeenCalled();
  });
  it("does not let a correction silently replace a different scope", async () => {
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      version: 1,
      evidence: {
        ...evidence,
        scopes: [{ accountId: "account", teamId: "other" }],
      },
    });
    await expect(
      attestFinancialClose("controller-1", { ...input, version: 1 }),
    ).rejects.toThrow(/scope/i);
    expect(mocks.tx.pulseFinancialClose.create).not.toHaveBeenCalled();
  });
  it("allows a controller to replace a legacy close missing posting statuses without trusting its values", async () => {
    const old = {
      ...evidence,
      rows: evidence.rows.map((row) => ({ ...row, status: undefined })),
    };
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      version: 1,
      evidence: old,
    });
    await expect(
      attestFinancialClose("controller-1", { ...input, version: 1 }),
    ).resolves.toEqual({ id: "close-1", version: 1 });
  });
  it("does not expose an embedded foreign account through close lists or versions", async () => {
    const foreignScope = {
      ...evidence,
      scopes: [{ accountId: "foreign", teamId: "team" }],
    };
    const foreignRow = {
      ...evidence,
      rows: evidence.rows.map((row) => ({ ...row, accountId: "foreign" })),
    };
    mocks.tx.pulseFinancialClose.findMany.mockResolvedValue([
      { id: "foreign-scope", evidence: foreignScope },
      { id: "foreign-row", evidence: foreignRow },
      { id: "valid", evidence },
    ]);
    await expect(financialCloses("controller-1", input)).resolves.toEqual([
      { id: "valid", evidence },
    ]);
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      version: 3,
      evidence: foreignScope,
    });
    await expect(
      financialCloseVersion("controller-1", {
        ...input,
        fromDate: evidence.window.from,
        throughDate: evidence.window.through,
      }),
    ).rejects.toThrow(/scope/i);
  });
  it("checks posting teams as well as declared scopes when listing stored closes", async () => {
    mocks.access.mockResolvedValue({
      financial: true,
      grant: { role: "OPS_MANAGER", teamIds: ["team"] },
    });
    mocks.tx.pulseFinancialClose.findMany.mockResolvedValue([
      {
        id: "foreign",
        evidence: {
          ...evidence,
          rows: evidence.rows.map((row) => ({ ...row, teamId: "other" })),
        },
      },
      { id: "valid", evidence },
    ]);
    await expect(financialCloses("manager", input)).resolves.toEqual([
      { id: "valid", evidence },
    ]);
  });
  it("lists closes only to users with financial access", async () => {
    mocks.tx.pulseFinancialClose.findMany.mockResolvedValue([
      { id: "close-1", evidence },
    ]);
    await expect(financialCloses("controller-1", input)).resolves.toHaveLength(
      1,
    );
    mocks.access.mockResolvedValue({
      financial: false,
      grant: { role: "TEAM_LEAD", teamIds: ["team"] },
    });
    await expect(financialCloses("operator", input)).rejects.toThrow(
      /financial/i,
    );
  });
  it("reads the exact window version independently of the capped list", async () => {
    const window = {
      organizationId: "org",
      accountId: "account",
      fromDate: "2026-09-01",
      throughDate: "2026-09-30",
    };
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      version: 3,
      evidence,
    });
    await expect(
      financialCloseVersion("controller-1", window),
    ).resolves.toEqual({ version: 3 });
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue({
      version: 4,
      evidence: {
        ...evidence,
        rows: evidence.rows.map((row) => ({ ...row, status: undefined })),
      },
    });
    await expect(
      financialCloseVersion("controller-1", window),
    ).resolves.toEqual({ version: 4 });
    mocks.tx.pulseFinancialClose.findFirst.mockResolvedValue(null);
    await expect(
      financialCloseVersion("controller-1", window),
    ).resolves.toEqual({ version: 0 });
  });
});
