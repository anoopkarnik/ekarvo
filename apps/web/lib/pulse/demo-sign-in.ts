import { verifyPassword } from "better-auth/crypto";
import db from "@workspace/database/client";
import {
  PULSE_DEMO_PASSWORD,
  PULSE_DEMO_PERSONAS,
} from "@workspace/database/pulse-demo-users";
import { logger } from "@workspace/observability/winston-logger";

const demoEmail = (key: string) => `${key}@pulse-demo.test`;

type DemoPersonaKey = (typeof PULSE_DEMO_PERSONAS)[number]["key"];
const passwordChecks = new Map<DemoPersonaKey, { hash: string; result: Promise<boolean> }>();

// Keep one verification per persona. Eligibility and the current hash still come from the database.
function verifyDemoPassword(key: DemoPersonaKey, hash: string): Promise<boolean> {
  const cached = passwordChecks.get(key);
  if (cached?.hash === hash) return cached.result;

  const result = verifyPassword({ hash, password: PULSE_DEMO_PASSWORD }).catch(() => {
    if (passwordChecks.get(key)?.result === result) passwordChecks.delete(key);
    return false;
  });
  passwordChecks.set(key, { hash, result });
  return result;
}

export async function getDemoSignIn() {
  // eslint-disable-next-line turbo/no-undeclared-env-vars -- Next.js sets NODE_ENV.
  if (process.env.NODE_ENV !== "development") return;

  try {
    const members = await db.member.findMany({
      where: {
        userId: { contains: ":demo-user:" },
        organization: {
          slug: { startsWith: "pulse-demo-" },
          bpo: { is: { seeded: true, suspended: false } },
        },
        user: {
          email: { in: PULSE_DEMO_PERSONAS.map(({ key }) => demoEmail(key)) },
          role: "user",
          emailVerified: true,
          banned: false,
        },
      },
      select: {
        organizationId: true,
        userId: true,
        bpoAdmin: { select: { memberId: true } },
        pulseGrants: {
          where: { account: { archived: false } },
          select: { role: true },
        },
        user: {
          select: {
            email: true,
            members: { select: { organizationId: true } },
            accounts: {
              where: { providerId: "credential" },
              select: { password: true },
            },
          },
        },
      },
    });

    const groups = (
      await Promise.all(
        PULSE_DEMO_PERSONAS.map(async ({ key, name, role }) => {
          const email = demoEmail(key);
          const member = members.find(
            (candidate) =>
              candidate.user.email === email &&
              candidate.userId ===
                `${candidate.organizationId}:demo-user:${key}` &&
              candidate.user.members.length === 1 &&
              (role === "itAdmin"
                ? !!candidate.bpoAdmin
                : !candidate.bpoAdmin &&
                  candidate.pulseGrants.some((grant) => grant.role === role)),
          );
          const hash = member?.user.accounts[0]?.password;
          if (
            member?.user.accounts.length !== 1 ||
            !hash ||
            !(await verifyDemoPassword(key, hash))
          )
            return;

          return { role, users: [{ name, email }] };
        }),
      )
    ).filter((group) => group !== undefined);

    if (groups.length) return { password: PULSE_DEMO_PASSWORD, groups };
  } catch (error) {
    logger.warn("Demo sign-in accounts unavailable", { error });
  }
}
