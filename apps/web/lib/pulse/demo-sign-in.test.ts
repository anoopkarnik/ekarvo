import * as crypto from "better-auth/crypto";
import { afterEach, expect, it, vi } from "vitest";
import { getDemoSignIn } from "./demo-sign-in";
import { GET } from "@/app/api/pulse/demo-accounts/route";

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@workspace/database/client", () => ({
  default: { member: { findMany } },
}));
vi.mock("better-auth/crypto", { spy: true });

afterEach(() => {
  findMany.mockReset();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("keeps demo sign-in data out of production by default", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("PULSE_DEMO_SIGN_IN", undefined);
  expect((await GET()).status).toBe(404);
  expect(await getDemoSignIn()).toBeUndefined();
  expect(findMany).not.toHaveBeenCalled();
});

it.each(["development", "production"] as const)("serves only verified demo personas in %s when enabled", async (environment) => {
  vi.stubEnv("NODE_ENV", environment);
  vi.stubEnv("PULSE_DEMO_SIGN_IN", environment === "production" ? "true" : undefined);
  const password = await crypto.hashPassword("password");
  const rotatedPassword = await crypto.hashPassword("rotated-password");
  const member = (key: string, name: string, role: string, hash: string) => ({
    organizationId: "demo",
    userId: `demo:demo-user:${key}`,
    bpoAdmin: role === "itAdmin" ? { memberId: "it" } : null,
    pulseGrants: role === "itAdmin" ? [] : [{ role }],
    user: {
      name,
      email: `${key}@pulse-demo.test`,
      members: [{ organizationId: "demo" }],
      accounts: [{ password: hash }],
    },
  });
  findMany.mockResolvedValue([
    member("teamlead02", "Extra Senior Operator", "TEAM_LEAD", password),
    member("teamlead01", "Demo Team Lead 1", "TEAM_LEAD", password),
    member("mira", "Mira Sen", "OPERATOR", password),
    member("asha", "Asha Rao", "OPERATOR", password),
    member("itadmin", "Demo IT Admin", "itAdmin", password),
    member("manager1", "Demo Manager 1", "OPS_MANAGER", rotatedPassword),
    {
      ...member("coo", "Real Account", "COO_EXECUTIVE", password),
      userId: "some-other-id",
    },
  ]);

  const response = await GET();
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({
    password: "password",
    groups: [
      {
        role: "itAdmin",
        users: [{ name: "Demo IT Admin", email: "itadmin@pulse-demo.test" }],
      },
      {
        role: "TEAM_LEAD",
        users: [{ name: "Dev Kapoor", email: "teamlead01@pulse-demo.test" }],
      },
      {
        role: "OPERATOR",
        users: [{ name: "Asha Rao", email: "asha@pulse-demo.test" }],
      },
    ],
  });
});

it("reuses verification only while the seeded account has the same password hash", async () => {
  vi.stubEnv("NODE_ENV", "development");
  const verifyPassword = vi.mocked(crypto.verifyPassword);
  const password = await crypto.hashPassword("password");
  const rotatedPassword = await crypto.hashPassword("rotated-password");
  const credential = { password };
  findMany.mockResolvedValue([{
    organizationId: "demo",
    userId: "demo:demo-user:itadmin",
    bpoAdmin: { memberId: "it" },
    pulseGrants: [],
    user: {
      email: "itadmin@pulse-demo.test",
      members: [{ organizationId: "demo" }],
      accounts: [credential],
    },
  }]);

  const first = await getDemoSignIn();
  expect(first?.groups[0]?.users[0]?.email).toBe("itadmin@pulse-demo.test");
  expect(await getDemoSignIn()).toEqual(first);
  expect(verifyPassword).toHaveBeenCalledTimes(1);

  credential.password = rotatedPassword;
  expect(await getDemoSignIn()).toBeUndefined();
  expect(verifyPassword).toHaveBeenCalledTimes(2);
});
