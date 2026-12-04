import { randomUUID } from "node:crypto";
import db from "./client";
import type { Prisma } from "./generated/prisma/client";
import {
  buildPulseDemoUsers,
  PULSE_DEMO_PASSWORD,
  type DemoGrant,
  type DemoUser,
} from "./pulseDemoUsers";
import {
  buildPulsePrototypeSeed,
  PULSE_DEMO_DATA_VERSION,
  PULSE_DEMO_OPERATING_DAY,
} from "./pulsePrototype";
import { createManagedCredentials } from "./managedCredentials";

type SeedOptions = { dryRun?: boolean };
type IdentityOptions = {
  legacy?: DemoUser;
  preserveMissing?: boolean;
  archivedAccountIds?: ReadonlySet<string>;
};
type IdentityPlan = {
  fixture: DemoUser;
  result: string;
  memberId?: string;
  action?: "create" | "migrate";
  warning?: string;
  rename?: boolean;
};

function comparableGrants(grants: DemoGrant[]) {
  return JSON.stringify(
    grants
      .map(({ accountId, role, teamIds, workerId }) => ({
        accountId,
        role,
        teamIds: [...teamIds].sort(),
        workerId: workerId ?? null,
      }))
      .sort((a, b) => a.accountId.localeCompare(b.accountId)),
  );
}

async function reviewDemoUser(
  tx: Prisma.TransactionClient,
  organizationId: string,
  fixture: DemoUser,
  options: IdentityOptions,
): Promise<IdentityPlan> {
  const existing = await tx.user.findUnique({
    where: { id: fixture.id },
    include: {
      accounts: { where: { providerId: "credential" }, select: { id: true } },
      members: { select: { organizationId: true } },
    },
  });
  if (!existing) {
    if (
      await tx.user.findFirst({
        where: { email: { equals: fixture.email, mode: "insensitive" } },
        select: { id: true },
      })
    )
      throw new DemoIdentityError(
        `A login with ${fixture.email} already exists under a different identity.`,
      );
    if (options.preserveMissing)
      return {
        fixture,
        result: "Missing login kept inactive",
        warning: "Previously seeded login is missing",
      };
    return { fixture, result: "Create a new demo login", action: "create" };
  }
  if (existing.email !== fixture.email || existing.role !== "user")
    throw new DemoIdentityError(
      `Demo identity ownership mismatch for ${fixture.email}.`,
    );
  if (existing.accounts.length > 1)
    throw new DemoIdentityError(
      `Multiple credential accounts exist for ${fixture.email}.`,
    );
  if (!existing.accounts.length)
    return {
      fixture,
      result: "Existing account kept without a credential",
      warning: "Existing login is missing its credential",
    };

  const member = await tx.member.findUnique({
    where: { organizationId_userId: { organizationId, userId: fixture.id } },
    include: { bpoAdmin: true, pulseGrants: { include: { teams: true } } },
  });
  if (!member)
    return {
      fixture,
      result: "Existing login kept without demo membership",
      warning: "Existing login is missing its membership",
    };

  const actual = member.pulseGrants.map((entry) => ({
    accountId: entry.accountId,
    role: entry.role,
    workerId: entry.workerId ?? undefined,
    teamIds: entry.teams.map((team) => team.teamId),
  }));
  const active = actual.filter(
    (entry) => !options.archivedAccountIds?.has(entry.accountId),
  );
  const rename =
    existing.name !== fixture.name &&
    existing.members.length === 1 &&
    existing.members[0]?.organizationId === organizationId;
  if (
    !!member.bpoAdmin === fixture.isItAdmin &&
    comparableGrants(active) === comparableGrants(fixture.grants)
  )
    return {
      fixture,
      rename,
      result: rename
        ? "Update display name and keep existing login and assignments"
        : "Existing login and assignments preserved",
    };
  if (
    options.legacy &&
    !!member.bpoAdmin === options.legacy.isItAdmin &&
    comparableGrants(actual) === comparableGrants(options.legacy.grants)
  )
    return {
      fixture,
      result: "Prototype grants updated and existing login kept",
      action: "migrate",
      memberId: member.id,
      rename,
    };
  return {
    fixture,
    rename,
    result: "Existing assignments differ and were preserved",
    warning: "Custom or revoked grants were preserved",
  };
}

async function applyDemoUser(
  tx: Prisma.TransactionClient,
  organizationId: string,
  plan: IdentityPlan,
) {
  if (plan.rename)
    await tx.user.update({
      where: { id: plan.fixture.id },
      data: { name: plan.fixture.name },
    });
  if (!plan.action) return;
  let memberId = plan.memberId;
  if (plan.action === "create") {
    await createManagedCredentials(tx, {
      ...plan.fixture,
      password: PULSE_DEMO_PASSWORD,
    });
    const member = await tx.member.create({
      data: {
        id: `${plan.fixture.id}:member`,
        userId: plan.fixture.id,
        organizationId,
        role: "member",
      },
    });
    memberId = member.id;
    if (plan.fixture.isItAdmin)
      await tx.bpoAdminGrant.create({ data: { memberId, organizationId } });
  }
  if (!memberId) throw new Error("Demo membership is unavailable.");
  for (const grant of plan.fixture.grants)
    await tx.pulseAccountGrant.create({
      data: {
        memberId,
        organizationId,
        accountId: grant.accountId,
        role: grant.role,
        workerId: grant.workerId,
        teams: { create: grant.teamIds.map((teamId) => ({ teamId })) },
      },
    });
}

export async function reconcileDemoUser(
  tx: Prisma.TransactionClient,
  organizationId: string,
  fixture: DemoUser,
  options: IdentityOptions = {},
) {
  const plan = await reviewDemoUser(tx, organizationId, fixture, options);
  await applyDemoUser(tx, organizationId, plan);
  return plan.result;
}

function legacyInventory(organizationId: string) {
  const accounts = Array.from({ length: 6 }, (_, index) => ({
    id: `${organizationId}:client:${index}`,
    code: `PULSE-${index + 1}`,
  }));
  const teams = accounts.flatMap(({ id }) =>
    [0, 1].map((slot) => ({ id: `${id}:team:${slot}`, accountId: id })),
  );
  return {
    accounts,
    users: buildPulseDemoUsers(organizationId, accounts, teams),
  };
}

export async function seedPulseDemo(
  adminEmail?: string,
  { dryRun = false }: SeedOptions = {},
) {
  return db.$transaction(
    async (tx) => {
      const candidates = await tx.organization.findMany({
        where: { bpo: { is: { seeded: true } } },
        include: { bpo: true },
      });
      if (candidates.length > 1)
        throw new Error(
          "Multiple seeded BPOs found. Refusing to select or create another demo.",
        );
      const existing = candidates[0];
      if (existing && !existing.slug.startsWith("pulse-demo-"))
        throw new Error(
          "Unrecognized seeded BPO ownership. Refusing to change it.",
        );
      const legacyOwnerId = existing?.slug.slice("pulse-demo-".length);
      const owners = await tx.user.findMany({
        where: {
          role: "admin",
          banned: false,
          ...(legacyOwnerId ? { id: legacyOwnerId } : {}),
          ...(adminEmail
            ? { email: { equals: adminEmail.trim(), mode: "insensitive" } }
            : {}),
        },
        select: { id: true },
      });
      if (owners.length !== 1)
        throw new Error(
          "Specify --admin-email for the existing platform admin who owns this demo. No admin login will be created or changed.",
        );

      const organizationId = existing?.id ?? randomUUID();
      const organizationName = existing?.name ?? "Pulse demonstration BPO";
      const previousVersion = existing?.bpo?.demoDataVersion;
      const dataset = buildPulsePrototypeSeed(organizationId);
      const legacy = legacyInventory(organizationId);
      const blockers: string[] = [];
      const warnings: string[] = [];
      const archivedAccounts: string[] = [];
      const archiveIds: string[] = [];
      let hasLegacyAccounts = false;
      if (previousVersion && previousVersion !== PULSE_DEMO_DATA_VERSION)
        blockers.push(
          `Demo dataset ${previousVersion} cannot be replaced by ${PULSE_DEMO_DATA_VERSION} by this seed.`,
        );
      const oldIds = new Set(legacy.accounts.map(({ id }) => id));
      if (existing) {
        const known = [...legacy.accounts, ...dataset.accounts];
        const knownById = new Map(known.map(({ id, code }) => [id!, code]));
        const stored = await tx.clientAccount.findMany({
          where: {
            organizationId,
            OR: [
              { id: { in: known.map(({ id }) => id!) } },
              { code: { in: known.map(({ code }) => code) } },
            ],
          },
          select: { id: true, name: true, code: true, archived: true },
        });
        for (const account of stored) {
          if (knownById.get(account.id) !== account.code) {
            blockers.push(
              `Account identity conflict for ${account.name} (${account.code}).`,
            );
            continue;
          }
          if (oldIds.has(account.id)) hasLegacyAccounts = true;
          if (!previousVersion && !account.archived && oldIds.has(account.id)) {
            const unrelated = await tx.pulseRecord.count({
              where: {
                organizationId,
                accountId: account.id,
                source: { not: "pulse-demo" },
              },
            });
            if (unrelated)
              blockers.push(
                `${account.name} has ${unrelated} non-demo records. Review them before archiving this client.`,
              );
            archiveIds.push(account.id);
            archivedAccounts.push(account.name);
          }
        }
      }

      const plans: IdentityPlan[] = [];
      for (const fixture of buildPulseDemoUsers(organizationId)) {
        const legacyFixture = legacy.users.find(
          (user) => user.key === fixture.key,
        );
        try {
          const plan = await reviewDemoUser(tx, organizationId, fixture, {
            legacy: existing && !previousVersion ? legacyFixture : undefined,
            archivedAccountIds: previousVersion ? oldIds : undefined,
            preserveMissing:
              !!previousVersion || (hasLegacyAccounts && !!legacyFixture),
          });
          if (plan.warning)
            warnings.push(`${fixture.email} · ${plan.warning}.`);
          plans.push(plan);
        } catch (error) {
          if (!(error instanceof DemoIdentityError)) throw error;
          blockers.push(error.message);
        }
      }
      const report = {
        organizationId,
        organizationName,
        version: PULSE_DEMO_DATA_VERSION,
        dryRun,
        archivedAccounts,
        blockers,
        warnings,
        users: plans.map(({ fixture, result, action }) => ({
          ...fixture,
          result:
            !dryRun && action === "create" ? "Created demo login" : result,
        })),
        accounts: dataset.accounts.map(({ id, name, demoTier }) => ({
          id: id!,
          name,
          demoTier,
        })),
        teams: dataset.teams.map(({ id, name }) => ({ id: id!, name })),
      };
      if (dryRun) return report;
      if (blockers.length) throw new Error(blockers.join("\n"));

      const seedAnchor = new Date(`${PULSE_DEMO_OPERATING_DAY}T00:00:00Z`);
      if (!existing)
        await tx.organization.create({
          data: {
            id: organizationId,
            name: organizationName,
            slug: `pulse-demo-${owners[0]!.id}`,
            bpo: {
              create: {
                seeded: true,
                seedAnchor,
                demoDataVersion: PULSE_DEMO_DATA_VERSION,
                demoPreset: "client-demo-3",
              },
            },
          },
        });

      await tx.clientAccount.createMany({
        data: dataset.accounts,
        skipDuplicates: true,
      });
      await tx.pulseSite.createMany({
        data: dataset.sites,
        skipDuplicates: true,
      });
      await tx.pulseProcess.createMany({
        data: dataset.processes,
        skipDuplicates: true,
      });
      await tx.pulseTeam.createMany({
        data: dataset.teams,
        skipDuplicates: true,
      });
      await tx.pulseWorker.createMany({
        data: dataset.workers,
        skipDuplicates: true,
      });
      await tx.pulseWorkType.createMany({
        data: dataset.workTypes,
        skipDuplicates: true,
      });
      await tx.pulseQueueTeam.createMany({
        data: dataset.queueTeams,
        skipDuplicates: true,
      });
      await tx.pulseRecord.createMany({
        data: dataset.records,
        skipDuplicates: true,
      });
      for (const plan of plans) await applyDemoUser(tx, organizationId, plan);
      if (archiveIds.length)
        await tx.clientAccount.updateMany({
          where: { organizationId, id: { in: archiveIds } },
          data: { archived: true, revision: { increment: 1 } },
        });
      if (existing && !previousVersion)
        await tx.bpoProfile.update({
          where: { organizationId },
          data: {
            seedAnchor,
            demoDataVersion: PULSE_DEMO_DATA_VERSION,
            demoPreset: "client-demo-3",
          },
        });
      if (!previousVersion)
        await tx.pulseAuditEvent.create({
          data: {
            organizationId,
            actorId: owners[0]!.id,
            action: "DEMO_PROTOTYPE_SEEDED",
            entityId: organizationId,
            detail: {
              datasetVersion: PULSE_DEMO_DATA_VERSION,
              archivedAccounts: archiveIds,
              warnings,
            },
          },
        });
      return report;
    },
    { isolationLevel: "Serializable", timeout: 300000 },
  );
}

class DemoIdentityError extends Error {}
