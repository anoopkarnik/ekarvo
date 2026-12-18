import { beforeEach, expect, it, vi } from "vitest";
import { changeFrontline } from "./commands";

const tx = vi.hoisted(() => ({
  pulseAuditEvent: { findUnique: vi.fn(), create: vi.fn() },
  pulseFrontlineEntry: {
    findFirst: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
    findUniqueOrThrow: vi.fn(),
  },
  pulseWorkType: { findFirst: vi.fn() },
  pulseWorker: { findFirst: vi.fn() },
  pulseTeam: { findFirst: vi.fn() },
}));
vi.mock("@workspace/database/client", () => ({ default: {} }));
vi.mock("../access", () => ({
  serial: (fn: (client: typeof tx) => unknown) => fn(tx),
  json: (value: unknown) => value,
  accountAccess: async (actor: string) => ({
    grant: {
      role: actor === "owner" ? "OPERATOR" : "OPS_MANAGER",
      workerId: actor,
    },
    bpo: { timezone: "UTC", demoRun: 1 },
  }),
}));
vi.mock("./evidence", () => ({
  writeFrontlineEvidence: async () => ({ id: "raw" }),
}));
vi.mock("../recovery-board", () => ({ readRecoveryBoard: vi.fn() }));

const scope = {
  organizationId: "org",
  accountId: "account",
  operatingDate: "2026-11-09",
  requestId: "e16a1001-10aa-42c7-98bc-0ad1e1235021",
};
const work = {
  teamId: "team",
  workerId: "owner",
  revision: 2,
  id: "item",
  kind: "WORK",
  status: "IN_PROGRESS",
  operatingDate: scope.operatingDate,
  details: { units: 8, remaining: 8, arrivedAt: "2026-11-09T08:00:00Z" },
};
beforeEach(() => vi.resetAllMocks());

it("writes zero outstanding units through QA and restores the balance on rejection", async () => {
  tx.pulseFrontlineEntry.findFirst.mockResolvedValueOnce(work);
  tx.pulseFrontlineEntry.updateMany.mockResolvedValue({ count: 1 });
  tx.pulseFrontlineEntry.findUniqueOrThrow.mockResolvedValue(work);
  const action = { ...scope, entryId: work.id, revision: work.revision };
  await changeFrontline("owner", {
    ...action,
    action: "complete",
    note: "output",
  });
  const submitted = tx.pulseFrontlineEntry.updateMany.mock.calls[0]![0].data;
  expect(submitted).toMatchObject({
    status: "AWAITING_QA",
    details: { remaining: 0, completedBy: "owner" },
  });
  tx.pulseFrontlineEntry.findFirst.mockResolvedValueOnce({
    ...work,
    status: submitted.status,
    details: submitted.details,
  });
  tx.pulseFrontlineEntry.create.mockResolvedValueOnce({ id: "review" });
  await changeFrontline("lead", {
    ...action,
    action: "fail",
    defect: "Incorrect total",
  });
  const rejected = tx.pulseFrontlineEntry.updateMany.mock.calls[1]![0].data;
  expect(rejected).toMatchObject({
    status: "REWORK",
    details: { remaining: 8, reworked: true },
  });
  expect(rejected.details).not.toHaveProperty("completedAt");
});

it.each(["LEAVE", "WORK"])(
  "checks overlapping %s before writing any overnight splits",
  async (kind) => {
    tx.pulseFrontlineEntry.findFirst
      .mockResolvedValueOnce({
        ...work,
        kind: "SHIFT",
        status: "PUBLISHED",
        startsAt: new Date("2026-11-09T22:00Z"),
        endsAt: new Date("2026-11-10T06:00Z"),
      })
      .mockImplementation(({ where }) =>
        where.kind === kind ? { id: "conflict" } : null,
      );
    tx.pulseWorkType.findFirst.mockResolvedValue({ id: "support" });
    await expect(
      changeFrontline("lead", {
        ...scope,
        entryId: work.id,
        revision: work.revision,
        action: "reallocate",
        workTypeId: "support",
        from: "03:00",
        through: "04:00",
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
    expect(tx.pulseFrontlineEntry.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          kind,
          workerId: "owner",
          startsAt: { lt: new Date("2026-11-10T04:00Z") },
          endsAt: { gt: new Date("2026-11-10T03:00Z") },
        }),
      }),
    );
    expect(tx.pulseFrontlineEntry.create).not.toHaveBeenCalled();
    expect(tx.pulseAuditEvent.create).not.toHaveBeenCalled();
  },
);

it("rejects a manager auditing their own work", async () => {
  tx.pulseWorker.findFirst.mockResolvedValue({ id: "lead", teamId: "team" });
  tx.pulseTeam.findFirst.mockResolvedValue({ id: "team" });
  await expect(
    changeFrontline("lead", {
      ...scope,
      action: "recordAudit",
      workerId: "lead",
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(tx.pulseFrontlineEntry.create).not.toHaveBeenCalled();
});
