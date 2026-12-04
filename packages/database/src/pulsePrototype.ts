import { createHash } from "node:crypto";
import type { Prisma, PulseRecordKind } from "./generated/prisma/client";
import fixture from "./pulsePrototypeFixture.json" with { type: "json" };

export const pulsePrototype = fixture;
export type PulseDemoSceneId = keyof typeof pulsePrototype.scenes;
export const PULSE_DEMO_OPERATING_DAY = pulsePrototype.meta.asOfDate;
export const PULSE_DEMO_DATA_VERSION = pulsePrototype.meta.datasetVersion;
export const PROTOTYPE_SEED_SOURCE = `pulse-prototype:${PULSE_DEMO_DATA_VERSION}`;

export const prototypeAccountId = (organizationId: string, key: string) =>
  `${organizationId}:prototype:${key}`;
export const prototypeQueueId = (
  organizationId: string,
  key: string,
  queue: string,
) => `${prototypeAccountId(organizationId, key)}:queue:${queue}`;
export const prototypeWorkerId = (
  organizationId: string,
  key: string,
  person: string,
) => `${prototypeAccountId(organizationId, key)}:person:${person}`;
export const prototypeTeamId = (
  organizationId: string,
  key: string,
  team: string,
) => `${prototypeAccountId(organizationId, key)}:team:${team}`;

const coreAccounts = new Set(
  pulsePrototype.presets["client-demo-3"].accountIds,
);
const archetypeByName = new Map(
  pulsePrototype.meridian.archetypes.map((archetype) => [
    archetype.name,
    archetype,
  ]),
);
const baseline = pulsePrototype.scenes["reset-baseline"];
const dayMillis = 86_400_000;
const shiftStamp = (day: string, minutes: number) =>
  new Date(Date.parse(`${day}T09:00:00+05:30`) + minutes * 60_000);
const dayStamp = (day: string) => new Date(`${day}T00:00:00+05:30`);

type QueueOwnership = {
  organizationId: string;
  accountId: string;
  workTypeId: string;
  teamId: string;
};

type FixtureRecord = Omit<Prisma.PulseRecordCreateManyInput, "payload"> & {
  payload: Prisma.InputJsonObject;
};

export function buildPulsePrototypeSeed(organizationId: string) {
  const accounts: (Prisma.ClientAccountCreateManyInput & {
    demoTier: "core" | "benchmark";
  })[] = [];
  const sites: Prisma.PulseSiteCreateManyInput[] = [];
  const processes: Prisma.PulseProcessCreateManyInput[] = [];
  const teams: Prisma.PulseTeamCreateManyInput[] = [];
  const workers: Prisma.PulseWorkerCreateManyInput[] = [];
  const workTypes: (Prisma.PulseWorkTypeCreateManyInput & {
    archetype: string;
  })[] = [];
  const queueTeams: QueueOwnership[] = [];
  const records: FixtureRecord[] = [];

  for (const account of pulsePrototype.accounts) {
    const accountId = prototypeAccountId(organizationId, account.id);
    const common = { organizationId, accountId };
    const siteId = `${accountId}:site`;
    const meridian = account.id === "meridian";
    const groups = meridian
      ? pulsePrototype.meridian.seniorOperators.map((person) => ({
          id: person.id,
          name: person.team,
        }))
      : [{ id: "operations", name: `${account.name} operations` }];

    const add = (
      kind: PulseRecordKind,
      externalId: string,
      occurredAt: Date,
      data: Prisma.InputJsonObject,
      scope?: { teamId: string; workerId: string },
      provenance:
        | "synthetic-observation"
        | "synthetic-schedule"
        | "synthetic-source" = "synthetic-source",
    ) => {
      const payload = {
        externalId,
        occurredAt: occurredAt.toISOString(),
        provenance,
        ...scope,
        ...data,
      };
      records.push({
        ...common,
        ...scope,
        id: `${accountId}:${externalId}`,
        kind,
        source: PROTOTYPE_SEED_SOURCE,
        externalId,
        occurredAt,
        payload,
        fingerprint: createHash("sha256")
          .update(JSON.stringify(payload))
          .digest("hex"),
      });
    };

    accounts.push({
      organizationId,
      id: accountId,
      code: account.id,
      name: account.name,
      vertical: account.sector,
      fenced: !account.redeployableSurplusEligible,
      targetSla: account.slaTarget,
      targetMargin: account.marginTarget,
      demoTier: coreAccounts.has(account.id) ? "core" : "benchmark",
    });
    sites.push({
      ...common,
      id: siteId,
      externalId: "delivery-site",
      name: account.location,
    });
    const processIds = new Map<string, string>();
    const processKeyFor = (queue: (typeof account.queues)[number]) =>
      (meridian ? archetypeByName.get(queue.archetype)?.phase : undefined) ??
      account.practice;
    for (const name of new Set(account.queues.map(processKeyFor))) {
      const key = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/g, "");
      const id = `${accountId}:process:${key}`;
      processIds.set(name, id);
      processes.push({ ...common, id, externalId: key, name });
    }
    const supervisorsByQueue = new Map<string, Set<string>>();
    if (meridian)
      for (const operator of pulsePrototype.meridian.operators) {
        const supervisors =
          supervisorsByQueue.get(operator.queueId) ?? new Set<string>();
        supervisors.add(operator.supervisorId);
        supervisorsByQueue.set(operator.queueId, supervisors);
      }
    const primaryProcess = (group: string) => {
      const queue =
        account.queues.find((entry) =>
          supervisorsByQueue.get(entry.id)?.has(group),
        ) ?? account.queues[0]!;
      return processIds.get(processKeyFor(queue))!;
    };
    for (const group of groups)
      teams.push({
        ...common,
        id: prototypeTeamId(organizationId, account.id, group.id),
        externalId: group.id,
        name: group.name,
        processId: primaryProcess(group.id),
        siteId,
      });
    for (const queue of account.queues) {
      const workTypeId = prototypeQueueId(organizationId, account.id, queue.id);
      workTypes.push({
        ...common,
        id: workTypeId,
        externalId: queue.id,
        name: queue.name,
        archetype: queue.archetype,
        processId: processIds.get(processKeyFor(queue))!,
        standardMinutes: 60 / queue.rate,
        requiredSkill: queue.skillTag,
      });
      const knownOwners = supervisorsByQueue.get(queue.id);
      const owners = knownOwners
        ? [...knownOwners]
        : meridian
          ? []
          : [groups[0]!.id];
      for (const owner of owners)
        queueTeams.push({
          ...common,
          workTypeId,
          teamId: prototypeTeamId(organizationId, account.id, owner),
        });
    }

    if (meridian) {
      const workerScopes = new Map<
        string,
        { teamId: string; workerId: string }
      >();
      const staff = [
        ...pulsePrototype.meridian.operators.map((operator) => ({
          ...operator,
          fte: 1,
          team: operator.supervisorId,
        })),
        ...pulsePrototype.meridian.seniorOperators.map((senior) => ({
          ...senior,
          fte: senior.productionFte,
          team: senior.id,
          status: undefined,
          archetype: undefined,
          credentialExpires: undefined,
        })),
      ];
      for (const staffMember of staff) {
        const scope = {
          workerId: prototypeWorkerId(
            organizationId,
            account.id,
            staffMember.id,
          ),
          teamId: prototypeTeamId(organizationId, account.id, staffMember.team),
        };
        workerScopes.set(staffMember.id, scope);
        workers.push({
          ...common,
          id: scope.workerId,
          externalId: staffMember.id,
          name: staffMember.name,
          teamId: scope.teamId,
          fte: staffMember.fte,
          hourlyRate: account.laborRatePerHr,
        });
        if (
          staffMember.status === "Live Certified" &&
          staffMember.credentialExpires &&
          staffMember.archetype
        ) {
          const expiration = dayStamp(staffMember.credentialExpires);
          const issued = new Date(
            Math.min(
              +dayStamp(PULSE_DEMO_OPERATING_DAY),
              +expiration - dayMillis,
            ),
          );
          add(
            "CERTIFICATION",
            `cert:${staffMember.id}`,
            issued,
            {
              skill: staffMember.archetype,
              validUntil: expiration.toISOString(),
              sourceRole: staffMember.role,
            },
            scope,
          );
        }
      }
      for (const block of baseline.board.blocks) {
        const scope = workerScopes.get(block.person)!;
        const start = shiftStamp(baseline.board.date, block.from);
        const end = shiftStamp(baseline.board.date, block.to);
        add(
          "SHIFT",
          `shift:${block.id}`,
          start,
          {
            hours: (block.to - block.from) / 60,
            start: start.toISOString(),
            end: end.toISOString(),
            workTypeId: prototypeQueueId(
              organizationId,
              account.id,
              block.queue,
            ),
          },
          scope,
          "synthetic-schedule",
        );
      }
      for (const [index, entry] of baseline.time.entries()) {
        const scope = workerScopes.get(entry.person)!;
        const start = shiftStamp(entry.date, entry.start);
        const end = shiftStamp(entry.date, entry.end);
        const category =
          entry.activity === "production"
            ? "PRODUCTIVE"
            : entry.activity === "leave"
              ? "LEAVE"
              : "DOWNTIME";
        add(
          "TIME_ENTRY",
          `time:${entry.person}:${entry.date}:${index}`,
          start,
          {
            hours: (entry.end - entry.start) / 60,
            category,
            hourlyRate: account.laborRatePerHr,
            overtime: false,
            overtimeMultiplier: 1.5,
            sourceActivity: entry.activity,
            start: start.toISOString(),
            end: end.toISOString(),
            ...(entry.queue
              ? {
                  workTypeId: prototypeQueueId(
                    organizationId,
                    account.id,
                    entry.queue,
                  ),
                }
              : {}),
          },
          scope,
          "synthetic-observation",
        );
      }
    }

    const close = account.monthlyCloseLedger;
    if (!close) continue;
    for (const line of close.lines) {
      const effectiveFrom = dayStamp(account.contractStartDate);
      const effectiveTo = dayStamp(account.contractEndDate);
      const workTypeId = prototypeQueueId(
        organizationId,
        account.id,
        line.queue,
      );
      add("CONTRACT", `contract:${line.id}`, effectiveFrom, {
        workTypeId,
        pricingModel:
          line.basis === "unit"
            ? "PER_UNIT"
            : line.basis === "flat"
              ? "HYBRID"
              : "FTE",
        ratePerUnit: line.basis === "unit" ? line.rate : 0,
        monthlyBaseFee: line.basis === "flat" ? line.rate : 0,
        ratePerFteMonthly: line.basis === "volume-fte" ? line.rate : 0,
        effectiveFrom: effectiveFrom.toISOString(),
        effectiveTo: effectiveTo.toISOString(),
        targetSla: account.slaTarget,
        penaltyMax: 0,
        sourceBasis: line.basis,
      });
      add(
        "FINANCE",
        `invoice:${line.id}`,
        dayStamp(close.closedDate),
        {
          workTypeId,
          category: "REVENUE",
          amount: line.posted,
          currency: account.currency,
          sourceBasis: line.basis,
          period: close.engagement.period,
        },
        undefined,
        "synthetic-observation",
      );
    }
    for (const cost of close.costs)
      add(
        "FINANCE",
        `cost:${cost.id}`,
        dayStamp(cost.date),
        {
          category:
            cost.category === "labor" ? "PAYROLL_RECONCILIATION" : "OVERHEAD",
          amount: cost.amount,
          currency: account.currency,
          sourceRef: cost.sourceRef,
          sourceCategory: cost.category,
          period: close.engagement.period,
        },
        undefined,
        "synthetic-observation",
      );
  }

  return {
    accounts,
    sites,
    processes,
    teams,
    workers,
    workTypes,
    queueTeams,
    records,
  };
}
