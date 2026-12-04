import db from "@workspace/database/client";
import {
  pulsePrototype,
  PULSE_DEMO_DATA_VERSION,
} from "@workspace/database/pulse-prototype";
import { TRPCError } from "@trpc/server";
import { accountAccess } from "./access";
import { enterpriseInventory } from "./enterprise-inventory";
import { periodBounds } from "./metrics";
import type { QueryInput } from "./queries";
import { activeRunEvidence, evidenceSource } from "./workspace-features";

export async function gatherWorkspaceEvidence(
  userId: string,
  input: QueryInput,
  format?: "qa" | "dataset" | "roster",
) {
  const access = await accountAccess(
    userId,
    input.organizationId,
    input.accountId,
    input.teamIds,
    db,
  );
  if (!access.financial) throw new TRPCError({ code: "FORBIDDEN" });
  const scope = {
    organizationId: input.organizationId,
    accountId: input.accountId,
  };
  const bounds = periodBounds(input.from, input.through, access.bpo.timezone);
  const [sources, records, queues, teams, workers] = await Promise.all([
    db.pulseRecord.groupBy({
      by: ["kind", "source"],
      where: {
        ...access.where,
        ...activeRunEvidence(access.bpo.demoRun),
        occurredAt: { gte: bounds.start, lt: bounds.end },
      },
      _count: { _all: true },
      _max: { occurredAt: true },
    }),
    db.pulseRecord.findMany({
      where: {
        ...access.where,
        ...activeRunEvidence(access.bpo.demoRun),
        occurredAt: { gte: bounds.start, lt: bounds.end },
        ...(format === "qa" ? { kind: "QA" } : {}),
      },
      select: {
        externalId: true,
        kind: true,
        source: true,
        occurredAt: true,
        revision: true,
        payload: true,
      },
      orderBy: [{ occurredAt: "desc" }, { externalId: "asc" }],
      take: format === "roster" ? 0 : format ? 10_000 : 250,
    }),
    db.pulseWorkType.findMany({
      where: scope,
      select: {
        id: true,
        externalId: true,
        name: true,
        archetype: true,
        standardMinutes: true,
        slaHours: true,
        processId: true,
        requiredSkill: true,
        queueTeams: { select: { teamId: true } },
        process: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.pulseTeam.findMany({
      where: {
        ...scope,
        ...(access.grant.teamIds.length
          ? { id: { in: access.grant.teamIds } }
          : {}),
      },
      select: { id: true, name: true, externalId: true, processId: true },
      orderBy: { name: "asc" },
    }),
    db.pulseWorker.findMany({
      where: {
        ...scope,
        ...(access.grant.teamIds.length
          ? { teamId: { in: access.grant.teamIds } }
          : {}),
      },
      select: {
        id: true,
        name: true,
        externalId: true,
        teamId: true,
        fte: true,
        active: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);
  const prototypeMeridian =
    access.bpo.demoDataVersion === PULSE_DEMO_DATA_VERSION &&
    access.account.code === "meridian";
  const referenceSeniors = new Set(
    prototypeMeridian
      ? pulsePrototype.meridian.seniorOperators.map(({ id }) => id)
      : [],
  );
  const visibleQueues = queues.filter(
    (queue) =>
      !access.grant.teamIds.length ||
      (queue.queueTeams.length
        ? queue.queueTeams.some(({ teamId }) =>
            access.grant.teamIds.includes(teamId),
          )
        : teams.some((team) => team.processId === queue.processId)),
  );
  return {
    account: { id: access.account.id, name: access.account.name },
    bounds,
    version: access.bpo.demoDataVersion,
    demo: access.bpo.seeded,
    preset: access.bpo.demoPreset,
    sources: sources.map(({ kind, source, _count, _max }) => ({
      kind,
      source,
      count: _count._all,
      latest: _max.occurredAt,
      basis: evidenceSource(source, access.bpo.seeded),
    })),
    records: records.map(({ payload, ...record }) => ({
      ...record,
      details: JSON.stringify(payload, null, 2),
      basis: evidenceSource(record.source, access.bpo.seeded),
    })),
    queues: visibleQueues,
    enterprise: prototypeMeridian && (!format || format === "dataset")
      ? enterpriseInventory(workers, teams, visibleQueues, !access.grant.teamIds.length)
      : null,
    teams: teams.map((team) => ({
      ...team,
      lead: prototypeMeridian
        ? (pulsePrototype.meridian.seniorOperators.find(
            ({ id }) => id === team.externalId,
          )?.name ?? null)
        : null,
    })),
    workers: workers.filter(
      ({ externalId }) => !referenceSeniors.has(externalId),
    ),
  };
}
