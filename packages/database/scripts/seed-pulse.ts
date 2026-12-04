import "dotenv/config";
import db from "../src/client";
import { seedPulseDemo } from "../src/pulseDemoSeed";
import { PULSE_DEMO_PASSWORD } from "../src/pulseDemoUsers";
const email = process.argv
  .find((a) => a.startsWith("--admin-email="))
  ?.slice("--admin-email=".length);
const dryRun = process.argv.includes("--dry-run");
const roleNames = {
  COO_EXECUTIVE: "Leadership",
  OPS_MANAGER: "Operations Lead",
  TEAM_LEAD: "Senior Operator",
  OPERATOR: "Operator",
};
try {
  const result = await seedPulseDemo(email, { dryRun });
  console.log(
    `${dryRun ? "Preview · " : ""}Demo BPO ${result.organizationName} (${result.organizationId}) · ${result.version}`,
  );
  if (result.archivedAccounts.length)
    console.log(
      `${dryRun ? "To archive" : "Archived"} · ${result.archivedAccounts.join(", ")}`,
    );
  result.warnings.forEach((warning) => console.warn(warning));
  result.blockers.forEach((blocker) => console.error(blocker));
  if (result.blockers.length) process.exitCode = 1;
  if (!dryRun)
    console.log(
      `New demo logins use the password '${PULSE_DEMO_PASSWORD}'. Existing passwords and edited assignments are preserved.`,
    );
  console.table(
    result.users.map((u) => ({
      email: u.email,
      role: u.isItAdmin ? "IT Admin" : roleNames[u.grants[0]!.role],
      clients: u.grants
        .map((g) => result.accounts.find((a) => a.id === g.accountId)!.name)
        .join(", "),
      teams: u.grants
        .flatMap((g) =>
          g.teamIds.map((id) => result.teams.find((t) => t.id === id)!.name),
        )
        .join(", "),
      result: u.result,
    })),
  );
} catch (e) {
  console.error(
    e instanceof Error ? e.message : "The demo seed transaction failed.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
