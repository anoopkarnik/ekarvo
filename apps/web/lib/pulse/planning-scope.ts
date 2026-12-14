import db from "@workspace/database/client";
import { TRPCError } from "@trpc/server";
import { accountAccess, type Tx } from "./access";

export type PlanningAccess = Awaited<ReturnType<typeof accountAccess>>;
export type PlanningScope = { organizationId: string; accountId: string };
export const planningRun = (access: PlanningAccess) =>
  access.bpo.demoDataVersion ? access.bpo.demoRun : 0;
const scopeFor = (access: PlanningAccess) => ({
  organizationId: access.organizationId,
  accountId: access.account.id,
});
export const capacityScope = (access: PlanningAccess) => ({
  ...scopeFor(access),
  runId: planningRun(access),
});

export function requirePlanningEditor(access: PlanningAccess) {
  if (!["COO_EXECUTIVE", "OPS_MANAGER"].includes(access.grant.role))
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "This action requires a planning manager.",
    });
}

export async function visiblePlanningAccounts(
  userId: string,
  scope: PlanningScope & { portfolio: boolean },
  client: Tx = db,
) {
  const access = await accountAccess(
    userId,
    scope.organizationId,
    scope.accountId,
    undefined,
    client,
  );
  if (!scope.portfolio) return [access];
  if (access.grant.role !== "COO_EXECUTIVE")
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Portfolio planning requires Leadership access.",
    });
  const other = access.grants.filter(
    (grant) =>
      grant.role === "COO_EXECUTIVE" && grant.accountId !== scope.accountId,
  );
  return [
    access,
    ...(await Promise.all(
      other.map((grant) =>
        accountAccess(
          userId,
          scope.organizationId,
          grant.accountId,
          undefined,
          client,
        ),
      ),
    )),
  ].sort((a, b) => a.account.name.localeCompare(b.account.name));
}

export async function visiblePlanningQueues(
  access: PlanningAccess,
  client: Tx = db,
) {
  const base = scopeFor(access);
  const teamIds = access.grant.teamIds;
  const rows = await client.pulseWorkType.findMany({
    where: base,
    select: {
      id: true,
      externalId: true,
      name: true,
      processId: true,
      standardMinutes: true,
      requiredSkill: true,
      archetype: true,
      slaHours: true,
    },
    orderBy: { name: "asc" },
  });
  if (!teamIds.length) return rows;
  const owners = await client.pulseQueueTeam.findMany({
    where: base,
    select: { workTypeId: true, teamId: true },
  });
  if (owners.length) {
    const allowed = new Set(
      owners
        .filter((owner) => teamIds.includes(owner.teamId))
        .map((owner) => owner.workTypeId),
    );
    return rows.filter((row) => allowed.has(row.id));
  }
  const teams = await client.pulseTeam.findMany({
    where: { ...base, id: { in: teamIds } },
    select: { processId: true },
  });
  const processes = new Set(teams.map((team) => team.processId));
  return rows.filter((row) => processes.has(row.processId));
}

export async function requirePlanningQueue(
  access: PlanningAccess,
  queueId: string,
  client: Tx = db,
) {
  const queue = (await visiblePlanningQueues(access, client)).find(
    (row) => row.id === queueId,
  );
  if (!queue)
    throw new TRPCError({ code: "FORBIDDEN", message: "Queue access denied." });
  return queue;
}
