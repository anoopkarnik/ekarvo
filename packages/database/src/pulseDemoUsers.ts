import type { PulseRole } from "./generated/prisma/client";
import {
  prototypeAccountId,
  prototypeTeamId,
  prototypeWorkerId,
  pulsePrototype,
} from "./pulsePrototype";

export const PULSE_DEMO_PASSWORD = "password";

export type DemoGrant = {
  accountId: string;
  role: PulseRole;
  teamIds: string[];
  workerId?: string;
};
export type DemoUser = {
  id: string;
  key: string;
  name: string;
  email: string;
  isItAdmin: boolean;
  grants: DemoGrant[];
};
function demoUser(
  organizationId: string,
  key: string,
  name: string,
  grants: DemoGrant[],
  isItAdmin = false,
): DemoUser {
  return {
    id: `${organizationId}:demo-user:${key}`,
    key,
    name,
    email: `${key}@pulse-demo.test`,
    isItAdmin,
    grants,
  };
}

const grant = (
  accountId: string,
  role: DemoGrant["role"],
  teamIds: string[] = [],
  workerId?: string,
): DemoGrant => ({
  accountId,
  role,
  teamIds,
  ...(workerId ? { workerId } : {}),
});

// These are the four representative identities provisioned by the Pulse prototype.
export const PULSE_DEMO_PERSONAS = [
  { key: "itadmin", role: "itAdmin", name: "Demo IT Admin" },
  { key: "coo", role: "COO_EXECUTIVE", name: "David Vance" },
  { key: "manager1", role: "OPS_MANAGER", name: "Jordan Malik" },
  { key: "teamlead01", role: "TEAM_LEAD", name: "Dev Kapoor" },
  { key: "asha", role: "OPERATOR", name: "Asha Rao" },
] as const;

function prototypeDemoUsers(organizationId: string): DemoUser[] {
  const account = (key: string) => prototypeAccountId(organizationId, key);
  const meridian = account("meridian");
  const grants: Record<
    (typeof PULSE_DEMO_PERSONAS)[number]["role"],
    DemoGrant[]
  > = {
    itAdmin: [],
    COO_EXECUTIVE: pulsePrototype.accounts.map(({ id }) =>
      grant(account(id), "COO_EXECUTIVE"),
    ),
    OPS_MANAGER: [grant(meridian, "OPS_MANAGER")],
    TEAM_LEAD: [
      grant(meridian, "TEAM_LEAD", [
        prototypeTeamId(organizationId, "meridian", "p3"),
      ]),
    ],
    OPERATOR: [
      grant(
        meridian,
        "OPERATOR",
        [],
        prototypeWorkerId(organizationId, "meridian", "p1"),
      ),
    ],
  };
  return PULSE_DEMO_PERSONAS.map(({ key, name, role }) =>
    demoUser(organizationId, key, name, grants[role], role === "itAdmin"),
  );
}

export function buildPulseDemoUsers(organizationId: string): DemoUser[];
export function buildPulseDemoUsers(
  organizationId: string,
  inputAccounts: { id: string; code: string }[],
  inputTeams: { id: string; accountId: string }[],
): DemoUser[];
export function buildPulseDemoUsers(
  organizationId: string,
  inputAccounts?: { id: string; code: string }[],
  inputTeams?: { id: string; accountId: string }[],
): DemoUser[] {
  if (!inputAccounts || !inputTeams) return prototypeDemoUsers(organizationId);
  const accounts = [...inputAccounts].sort((a, b) =>
    a.code.localeCompare(b.code, "en", { numeric: true }),
  );
  const teams = [...inputTeams].sort(
    (a, b) =>
      accounts.findIndex((v) => v.id === a.accountId) -
        accounts.findIndex((v) => v.id === b.accountId) ||
      a.id.localeCompare(b.id),
  );
  if (
    accounts.length !== 6 ||
    teams.length !== 12 ||
    accounts.some((a) => teams.filter((t) => t.accountId === a.id).length !== 2)
  )
    throw new Error(
      "Demo staff require six reference clients with two teams each.",
    );
  const user = (
    key: string,
    name: string,
    grants: DemoGrant[],
    admin = false,
  ) => demoUser(organizationId, key, name, grants, admin);
  return [
    user("itadmin", "Demo IT Admin", [], true),
    user(
      "coo",
      "Demo COO",
      accounts.map((a) => grant(a.id, "COO_EXECUTIVE")),
    ),
    ...[0, 1].map((i) =>
      user(
        `manager${i + 1}`,
        `Demo Operations Manager ${i + 1}`,
        accounts.slice(i * 3, i * 3 + 3).map((a) => grant(a.id, "OPS_MANAGER")),
      ),
    ),
    ...teams.map((t, i) =>
      user(
        `teamlead${String(i + 1).padStart(2, "0")}`,
        `Demo Team Lead ${i + 1}`,
        [grant(t.accountId, "TEAM_LEAD", [t.id])],
      ),
    ),
  ];
}
