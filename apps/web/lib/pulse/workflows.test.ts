import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  audit: vi.fn(),
  db: {
    pulseIntervention: { findFirst: vi.fn(), update: vi.fn() },
    pulseReservation: {
      updateMany: vi.fn(),
      aggregate: vi.fn(),
      create: vi.fn(),
    },
    pulseTeam: { findFirst: vi.fn() },
    pulseRecord: { findMany: vi.fn() },
    pulseWorkType: { findMany: vi.fn() },
    pulseWorker: { findMany: vi.fn() },
    pulseScenario: { create: vi.fn() },
  },
}));
vi.mock("@workspace/database/client", () => ({ default: mocks.db }));
vi.mock("./notifications", () => ({ notifyActionOwner: vi.fn() }));
vi.mock("./access", () => ({
  accountAccess: mocks.access,
  audit: mocks.audit,
  json: (v: unknown) => v,
  serial: (fn: (tx: unknown) => unknown) => fn(mocks.db),
}));
import { saveScenario, transitionAction } from "./workflows";
const action = () => ({
  id: "action",
  organizationId: "bpo",
  accountId: "client",
  version: 1,
  ownerId: "u",
  status: "PROPOSED",
  start: new Date(Date.now() + 3600000),
  end: new Date(Date.now() + 2 * 3600000),
  scenario: {
    id: "scenario",
    teamIds: ["receiving"],
    workflow: "SERVICE_RECOVERY",
    accountRevision: 1,
    parameters: { overtimeHours: 40 },
    result: { sufficient: true },
  },
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.access.mockResolvedValue({
    grant: { role: "TEAM_LEAD", teamIds: ["receiving"] },
    financial: false,
    bpo: { timezone: "UTC" },
    account: { revision: 1, approvalLimits: { TEAM_LEAD: 40 } },
  });
  mocks.db.pulseIntervention.findFirst.mockResolvedValue(action());
  mocks.db.pulseReservation.aggregate.mockImplementation(({ where }) =>
    Promise.resolve({
      _sum: { overtimeHours: where.released === false ? 0 : 40 },
    }),
  );
});
describe("transactional intervention approvals", () => {
  it("rejects a donor already included in the receiving baseline", async () => {
    const saved = action();
    mocks.db.pulseIntervention.findFirst.mockResolvedValue({
      ...saved,
      scenario: {
        ...saved.scenario,
        parameters: {
          overtimeHours: 0,
          redeployFte: 1,
          donorTeamId: "receiving",
        },
      },
    });
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 1,
        status: "APPROVED",
      }),
    ).rejects.toThrow("outside the receiving");
    expect(mocks.db.pulseReservation.create).not.toHaveBeenCalled();
  });
  it("approves with reservations and an audit event without modifying actual records or the saved scenario", async () => {
    const saved = action();
    const snapshot = JSON.stringify(saved);
    mocks.db.pulseIntervention.findFirst.mockResolvedValue(saved);
    mocks.db.pulseReservation.aggregate.mockResolvedValue({
      _sum: { overtimeHours: 0 },
    });
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 1,
        status: "APPROVED",
      }),
    ).resolves.toEqual({ success: true });
    expect(mocks.db.pulseReservation.create).toHaveBeenCalled();
    expect(mocks.db.pulseIntervention.update).toHaveBeenCalledWith({
      where: { id: "action", version: 1 },
      data: { status: "APPROVED", version: { increment: 1 } },
    });
    expect(mocks.audit).toHaveBeenCalled();
    expect(JSON.stringify(saved)).toBe(snapshot);
    // This transaction mock deliberately exposes no raw-record or scenario
    // write delegates: approval must only mutate the action and reservations.
  });
  it("retains weekly overtime spending after a prior action releases its resource reservation", async () => {
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 1,
        status: "APPROVED",
      }),
    ).rejects.toThrow("Weekly overtime");
    expect(mocks.db.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("rejects stale revisions and duplicate approval transitions", async () => {
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 2,
        status: "APPROVED",
      }),
    ).rejects.toThrow("stale");
    mocks.db.pulseIntervention.findFirst.mockResolvedValue({
      ...action(),
      status: "APPROVED",
    });
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 1,
        status: "APPROVED",
      }),
    ).rejects.toThrow();
  });
  it("requires new simulation after raw records change", async () => {
    mocks.access.mockResolvedValue({
      grant: { role: "TEAM_LEAD", teamIds: ["receiving"] },
      financial: false,
      bpo: { timezone: "UTC" },
      account: { revision: 2, approvalLimits: { TEAM_LEAD: 40 } },
    });
    await expect(
      transitionAction("u", {
        organizationId: "bpo",
        id: "action",
        version: 1,
        status: "APPROVED",
      }),
    ).rejects.toThrow("Source data changed");
  });
});

describe("scenario baseline timing", () => {
  it("does not save a baseline when the action starts during evidence collection", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T23:59:59Z"));
    mocks.db.pulseRecord.findMany.mockImplementation(async () => {
      vi.setSystemTime(new Date("2026-12-11T00:00:00Z"));
      return [];
    });
    mocks.db.pulseWorkType.findMany.mockResolvedValue([]);
    mocks.db.pulseWorker.findMany.mockResolvedValue([]);
    try {
      await expect(saveScenario("u", {
        organizationId: "bpo", accountId: "client", name: "Scenario",
        workflow: "SERVICE_RECOVERY", parameters: {} as never,
        from: "2026-12-07", through: "2026-12-09",
        actionStart: "2026-12-11", actionEnd: "2026-12-12",
      })).rejects.toThrow(/already started/i);
      expect(mocks.db.pulseScenario.create).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
  it("rejects verification through the legacy transition path", async () => {
    await expect(transitionAction("u", {
      organizationId: "bpo", id: "action", version: 1, status: "VERIFIED",
    })).rejects.toThrow(/outcome review workflow/i);
    expect(mocks.db.pulseIntervention.update).not.toHaveBeenCalled();
  });
  it("saves the completed pre-intervention period as a frozen snapshot", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
    mocks.db.pulseRecord.findMany.mockResolvedValue([]);
    mocks.db.pulseWorkType.findMany.mockResolvedValue([]);
    mocks.db.pulseWorker.findMany.mockResolvedValue([]);
    mocks.db.pulseScenario.create.mockResolvedValue({ id: "scenario" });
    try {
      await expect(
        saveScenario("u", {
          organizationId: "bpo",
          accountId: "client",
          name: "Scenario",
          workflow: "SERVICE_RECOVERY",
          parameters: {} as never,
          from: "2026-12-07",
          through: "2026-12-09",
          actionStart: "2026-12-11",
          actionEnd: "2026-12-12",
        }),
      ).resolves.toEqual({ id: "scenario" });
      expect(mocks.db.pulseScenario.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            baseline: expect.objectContaining({
              evidence: expect.objectContaining({
                start: "2026-12-07T00:00:00.000Z",
                end: "2026-12-10T00:00:00.000Z",
              }),
            }),
          }),
        }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
  it.each([
    {
      from: "2026-12-09",
      through: "2026-12-11",
      actionStart: "2026-12-11",
      actionEnd: "2026-12-12",
    },
    {
      from: "2026-12-07",
      through: "2026-12-08",
      actionStart: "2026-12-09",
      actionEnd: "2026-12-11",
    },
    {
      from: "2026-12-09",
      through: "2026-12-10",
      actionStart: "2026-12-12",
      actionEnd: "2026-12-13",
    },
  ])(
    "rejects overlapping, already-started or incomplete baselines",
    async (dates) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-10T12:00:00Z"));
      try {
        await expect(
          saveScenario("u", {
            organizationId: "bpo",
            accountId: "client",
            name: "Scenario",
            workflow: "SERVICE_RECOVERY",
            parameters: {} as never,
            ...dates,
          }),
        ).rejects.toThrow(/baseline|started/i);
      } finally {
        vi.useRealTimers();
      }
    },
  );
});
