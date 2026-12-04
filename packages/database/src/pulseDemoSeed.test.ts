import { beforeEach, expect, it, vi } from "vitest";
const tx = vi.hoisted(() => ({
  $transaction: vi.fn(),
  organization: { findMany: vi.fn(), create: vi.fn() },
  bpoProfile: { update: vi.fn() },
  clientAccount: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    createMany: vi.fn(),
  },
  pulseRecord: { count: vi.fn(), createMany: vi.fn() },
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  account: { create: vi.fn() },
  member: { findUnique: vi.fn(), create: vi.fn() },
  bpoAdminGrant: { create: vi.fn() },
  pulseAccountGrant: { create: vi.fn() },
}));
vi.mock("./client", () => ({ default: tx }));
import { reconcileDemoUser, seedPulseDemo } from "./pulseDemoSeed";
const fixture = {
  id: "bpo:demo-user:coo",
  key: "coo",
  name: "Demo COO",
  email: "coo@pulse-demo.test",
  isItAdmin: false,
  grants: [
    { accountId: "client", role: "COO_EXECUTIVE" as const, teamIds: [] },
  ],
};
beforeEach(() => {
  vi.resetAllMocks();
  tx.$transaction.mockImplementation((fn) => fn(tx));
});
it("preserves a changed password and reports edited assignments on repeat seed", async () => {
  tx.user.findUnique.mockResolvedValue({
    ...fixture,
    role: "user",
    members: [{ organizationId: "bpo" }],
    accounts: [{ password: "changed-hash" }],
  });
  tx.member.findUnique.mockResolvedValue({
    id: "member",
    bpoAdmin: null,
    pulseGrants: [],
  });
  expect(await reconcileDemoUser(tx as never, "bpo", fixture)).toContain(
    "differ and were preserved",
  );
  expect(tx.account.create).not.toHaveBeenCalled();
  expect(tx.user.update).not.toHaveBeenCalled();
  expect(tx.pulseAccountGrant.create).not.toHaveBeenCalled();
});
it("rejects deterministic ID/email ownership mismatches without changes", async () => {
  tx.user.findUnique.mockResolvedValue({
    ...fixture,
    email: "different@example.test",
    role: "user",
  });
  await expect(reconcileDemoUser(tx as never, "bpo", fixture)).rejects.toThrow(
    "ownership mismatch",
  );
  expect(tx.member.create).not.toHaveBeenCalled();
});
it("refuses to adopt a matching email belonging to another ID", async () => {
  tx.user.findUnique.mockResolvedValue(null);
  tx.user.findFirst.mockResolvedValue({ id: "not-seed-owned" });
  await expect(reconcileDemoUser(tx as never, "bpo", fixture)).rejects.toThrow(
    "already exists",
  );
  expect(tx.member.create).not.toHaveBeenCalled();
});
it("refuses ambiguous seeded BPOs before creating another organization", async () => {
  tx.organization.findMany.mockResolvedValue([{ id: "one" }, { id: "two" }]);
  await expect(seedPulseDemo()).rejects.toThrow("Multiple seeded BPOs");
  expect(tx.organization.create).not.toHaveBeenCalled();
});

it("carries forward an unchanged legacy demo grant without replacing the password or archived grant", async () => {
  const oldGrant = {
    accountId: "old-client",
    role: "COO_EXECUTIVE" as const,
    teamIds: [],
  };
  tx.user.findUnique.mockResolvedValue({
    ...fixture,
    role: "user",
    members: [{ organizationId: "bpo" }],
    accounts: [{ id: "credential" }],
  });
  tx.member.findUnique.mockResolvedValue({
    id: "member",
    bpoAdmin: null,
    pulseGrants: [{ ...oldGrant, teams: [] }],
  });
  expect(
    await reconcileDemoUser(tx as never, "bpo", fixture, {
      legacy: { ...fixture, grants: [oldGrant] },
    }),
  ).toContain("updated");
  expect(tx.account.create).not.toHaveBeenCalled();
  expect(tx.user.update).not.toHaveBeenCalled();
  expect(tx.pulseAccountGrant.create).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      data: expect.objectContaining({
        accountId: "client",
        memberId: "member",
      }),
    }),
  );
});

it("updates the prototype display name without changing the email or password", async () => {
  tx.user.findUnique.mockResolvedValue({
    ...fixture,
    role: "user",
    members: [{ organizationId: "bpo" }],
    accounts: [{ id: "credential" }],
  });
  tx.member.findUnique.mockResolvedValue({
    id: "member",
    bpoAdmin: null,
    pulseGrants: fixture.grants.map((grant) => ({ ...grant, teams: [] })),
  });
  expect(
    await reconcileDemoUser(tx as never, "bpo", {
      ...fixture,
      name: "David Vance",
    }),
  ).toContain("Update display name");
  expect(tx.user.update).toHaveBeenCalledExactlyOnceWith({
    where: { id: fixture.id },
    data: { name: "David Vance" },
  });
  expect(tx.account.create).not.toHaveBeenCalled();
  expect(tx.pulseAccountGrant.create).not.toHaveBeenCalled();
});

it("dry-runs the in-place demo cutover without mutating any records", async () => {
  tx.organization.findMany.mockResolvedValue([
    {
      id: "bpo",
      slug: "pulse-demo-owner",
      name: "Existing demo",
      bpo: { demoDataVersion: null },
    },
  ]);
  tx.user.findMany.mockResolvedValue([{ id: "owner" }]);
  tx.clientAccount.findMany.mockResolvedValue([
    {
      id: "bpo:client:0",
      name: "Old Meridian",
      code: "PULSE-1",
      archived: false,
    },
  ]);
  tx.pulseRecord.count.mockResolvedValue(2);
  tx.user.findUnique.mockResolvedValue(null);
  const preview = await seedPulseDemo(undefined, { dryRun: true });
  expect(preview.organizationId).toBe("bpo");
  expect(preview.archivedAccounts).toEqual(["Old Meridian"]);
  expect(preview.blockers[0]).toContain("2 non-demo");
  expect(tx.clientAccount.updateMany).not.toHaveBeenCalled();
  expect(tx.organization.create).not.toHaveBeenCalled();
  expect(tx.member.create).not.toHaveBeenCalled();
  expect(tx.bpoProfile.update).not.toHaveBeenCalled();
});
