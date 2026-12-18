import "dotenv/config";
import {
  test,
  expect,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import db from "@workspace/database/client";
import { createManagedCredentials } from "@workspace/database/managed-credentials";
import { PULSE_DEMO_PERSONAS } from "@workspace/database/pulse-demo-users";
import { randomUUID } from "node:crypto";
import {
  prototypeAccountId,
  prototypeQueueId,
  prototypeTeamId,
  prototypeWorkerId,
} from "@workspace/database/pulse-prototype";
import { pulseMenus } from "./pulse-menu.fixture";
import { pulseParityPanels } from "./pulse-parity.fixture";
import { makeSignature } from "better-auth/crypto";

test.skip(
  process.env.PULSE_LIVE_TESTS !== "1",
  "Explicit opt-in: exercises the seeded database and real sessions.",
);
const origin = `http://localhost:${process.env.EKARVO_TEST_PORT ?? 3010}`;
const period = { from: "2026-11-01", through: "2026-11-11" };
const cookiePrefix =
  process.env.NEXT_PUBLIC_SAAS_NAME?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "better-auth";
const authSessionCookieName = `${cookiePrefix}.session_token`;
const read = (api: APIRequestContext, name: string, input?: unknown) =>
  api.get(
    `/api/trpc/${name}${input ? `?input=${encodeURIComponent(JSON.stringify(input))}` : ""}`,
  );
const write = (api: APIRequestContext, name: string, input: unknown) =>
  api.post(`/api/trpc/${name}`, { data: input });
async function login(api: APIRequestContext, email: string) {
  const response = await api.post("/api/auth/sign-in/email", {
    data: { email, password: "password" },
    headers: { Origin: origin },
  });
  expect(response.status(), `Password login for ${email}`).toBe(200);
}
async function signOut(api: APIRequestContext) {
  await api.post("/api/auth/sign-out", {
    data: {},
    headers: { Origin: origin },
  });
}
async function uiLogin(page: Page, email: string) {
  await page.goto("/sign-in", { waitUntil: "networkidle" });
  await submitLoginForm(page, email);
}
async function submitLoginForm(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/pulse"), {
    timeout: 45_000,
  });
}
async function demo() {
  const orgs = await db.organization.findMany({
    where: { bpo: { is: { seeded: true } } },
    include: {
      members: {
        include: {
          user: true,
          bpoAdmin: true,
          pulseGrants: { include: { teams: true } },
        },
      },
    },
  });
  expect(orgs).toHaveLength(1);
  return orgs[0]!;
}
test.afterAll(async () => {
  await db.$disconnect();
});

test("membership failure rolls back the newly created login and credential in PostgreSQL", async () => {
  const email = `rollback-${randomUUID()}@pulse-demo.test`;
  let id = "";
  try {
    await expect(
      db.$transaction(async (tx) => {
        const user = await createManagedCredentials(tx, {
          name: "Rollback test",
          email,
          password: "password",
        });
        id = user.id;
        await tx.member.create({
          data: {
            organizationId: `missing-${randomUUID()}`,
            userId: id,
            role: "member",
          },
        });
      }),
    ).rejects.toThrow();
    expect(id).not.toBe("");
    expect(await db.user.findUnique({ where: { email } })).toBeNull();
    expect(await db.account.count({ where: { userId: id } })).toBe(0);
  } finally {
    await db.user.deleteMany({ where: { email, role: "user" } });
  }
});

test("the featured demo logins enforce their real BPO/client/team scope", async ({
  browser,
}) => {
  const org = await demo();
  const emails = new Set(
    PULSE_DEMO_PERSONAS.map(({ key }) => `${key}@pulse-demo.test`),
  );
  const members = org.members.filter(({ user }) => emails.has(user.email));
  expect(members).toHaveLength(PULSE_DEMO_PERSONAS.length);
  for (const member of members) {
    const context = await browser.newContext();
    try {
      await login(context.request, member.user.email);
      const bootstrap = await (
        await read(context.request, "pulse.bootstrap")
      ).json();
      const bpo = bootstrap.result.data.organizations.find(
        (o: { id: string }) => o.id === org.id,
      );
      expect(bpo.isItAdmin).toBe(!!member.bpoAdmin);
      if (member.bpoAdmin) {
        expect(bpo.accounts).toHaveLength(0);
        for (const path of [
          "portfolio",
          "donors",
          "dashboard",
          "scenarios",
          "commercial",
        ]) {
          const response = await read(context.request, `pulse.${path}`, {
            ...period,
            organizationId: org.id,
            accountId: prototypeAccountId(org.id, "meridian"),
          });
          expect(response.status(), `IT ${path}`).toBe(403);
        }
        expect(
          (
            await read(context.request, "pulse.administration", {
              organizationId: org.id,
            })
          ).status(),
        ).toBe(200);
        expect(
          (
            await write(context.request, "pulse.member", {
              organizationId: org.id,
              memberId: member.id,
              grants: [
                {
                  accountId: prototypeAccountId(org.id, "meridian"),
                  role: "COO_EXECUTIVE",
                  teamIds: [],
                },
              ],
            })
          ).status(),
        ).toBe(403);
      } else {
        const grant = member.pulseGrants.find((row) =>
          bpo.accounts.some(
            (account: { id: string }) => account.id === row.accountId,
          ),
        )!;
        const scope = {
          ...period,
          organizationId: org.id,
          accountId: grant.accountId,
        };
        const response = await read(context.request, "pulse.dashboard", scope);
        if (grant.role === "OPERATOR") {
          expect(response.status()).toBe(403);
          const personal = await read(
            context.request,
            "pulse.frontline.board",
            {
              ...scope,
              page: "my-day",
              operatingDate: "2026-11-09",
            },
          );
          expect(personal.status()).toBe(200);
          const d = (await personal.json()).result.data;
          expect(d.workers.map((worker: { id: string }) => worker.id)).toEqual([
            grant.workerId,
          ]);
          expect(
            (
              await read(context.request, "pulse.frontline.board", {
                ...scope,
                page: "qa-desk",
                operatingDate: "2026-11-09",
              })
            ).status(),
          ).toBe(403);
          continue;
        }
        expect(response.status()).toBe(200);
        const d = (await response.json()).result.data;
        expect(d.role).toBe(grant.role);
        if (grant.role === "TEAM_LEAD") {
          expect(d.metrics).not.toHaveProperty("finance");
          expect(d.teams.map((t: { id: string }) => t.id)).toEqual(
            grant.teams.map((t) => t.teamId),
          );
          const otherTeam = await db.pulseTeam.findFirstOrThrow({
            where: {
              organizationId: org.id,
              accountId: grant.accountId,
              id: { not: grant.teams[0]!.teamId },
            },
          });
          expect(
            (
              await read(context.request, "pulse.dashboard", {
                ...scope,
                teamIds: [otherTeam.id],
              })
            ).status(),
          ).toBe(403);
        } else expect(d.metrics).toHaveProperty("finance");
        const foreign = await db.clientAccount.findFirst({
          where: {
            organizationId: org.id,
            id: { notIn: member.pulseGrants.map((g) => g.accountId) },
          },
        });
        if (foreign)
          expect(
            (
              await read(context.request, "pulse.dashboard", {
                ...scope,
                accountId: foreign.id,
              })
            ).status(),
          ).toBe(403);
        expect(
          (
            await write(context.request, "pulse.createUser", {
              organizationId: org.id,
              name: "Denied",
              email: "denied@pulse-demo.test",
              password: "password",
              grants: [
                {
                  accountId: grant.accountId,
                  role: "OPS_MANAGER",
                  teamIds: [],
                },
              ],
            })
          ).status(),
        ).toBe(403);
      }
    } finally {
      await signOut(context.request);
      await context.close();
    }
  }
});

test("IT cannot read actuals/export/AI with a legacy mixed grant, and failed account creation publishes nothing", async ({
  page,
}) => {
  const org = await demo(),
    it = org.members.find((m) => m.bpoAdmin)!;
  const grant = await db.pulseAccountGrant.create({
    data: {
      organizationId: org.id,
      memberId: it.id,
      accountId: prototypeAccountId(org.id, "meridian"),
      role: "COO_EXECUTIVE",
    },
  });
  const invalidEmail = `invalid-${randomUUID()}@pulse-demo.test`;
  try {
    await login(page.request, it.user.email);
    const scope = {
      ...period,
      organizationId: org.id,
      accountId: grant.accountId,
    };
    for (const name of ["dashboard", "portfolio", "donors"])
      expect((await read(page.request, `pulse.${name}`, scope)).status()).toBe(
        403,
      );
    const boot = await (await read(page.request, "pulse.bootstrap")).json();
    expect(boot.result.data.organizations[0].accounts).toEqual([]);
    const params = new URLSearchParams(scope);
    expect(
      (await page.request.get(`/api/pulse/export?${params}`)).status(),
    ).toBe(403);
    expect(
      (
        await page.request.post("/api/pulse/intelligence", {
          data: { ...scope, question: "Show the operational results" },
        })
      ).status(),
    ).toBe(403);
    const bad = await write(page.request, "pulse.createUser", {
      organizationId: org.id,
      name: "Invalid scope",
      email: invalidEmail,
      password: "password",
      grants: [
        {
          accountId: grant.accountId,
          role: "TEAM_LEAD",
          teamIds: ["foreign-team"],
        },
      ],
    });
    expect(bad.status()).toBe(400);
    expect(
      await db.user.findUnique({ where: { email: invalidEmail } }),
    ).toBeNull();
    const existing = org.members.find(
      (m) => m.user.email === "coo@pulse-demo.test",
    )!;
    const before = await db.account.findMany({
      where: { userId: existing.userId },
      select: { id: true, password: true },
    });
    expect(
      (
        await write(page.request, "pulse.createUser", {
          organizationId: org.id,
          name: "Duplicate",
          email: existing.user.email,
          password: "different-password",
          grants: [
            { accountId: grant.accountId, role: "COO_EXECUTIVE", teamIds: [] },
          ],
        })
      ).status(),
    ).toBe(409);
    expect(
      await db.account.findMany({
        where: { userId: existing.userId },
        select: { id: true, password: true },
      }),
    ).toEqual(before);
  } finally {
    await db.pulseAccountGrant.delete({ where: { id: grant.id } });
    await signOut(page.request);
  }
});

test("IT creates a staff login in the browser and that user lands in their scoped Pulse dashboard", async ({
  page,
  browser,
}) => {
  const email = `browser-${randomUUID()}@pulse-demo.test`;
  let staffContext: Awaited<ReturnType<typeof browser.newContext>> | undefined;
  try {
    await uiLogin(page, "itadmin@pulse-demo.test");
    await expect(page).toHaveURL(/\/pulse\/admin/);
    await page
      .getByRole("navigation", { name: "Workspace navigation" })
      .getByRole("link", { name: "People & client access", exact: true })
      .click();
    await page
      .getByLabel("Name", { exact: true })
      .fill("Browser-created staff");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Initial password", { exact: true }).fill("password");
    await page
      .getByRole("button", { name: "Add client assignment", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Create user", exact: true })
      .click();
    await expect(
      page.getByRole("status").filter({ hasText: "User created." }),
    ).toBeVisible();
    await expect(
      page.getByLabel("Initial password", { exact: true }),
    ).toHaveValue("");
    const user = await db.user.findUniqueOrThrow({ where: { email } });
    expect(user.role).toBe("user");
    staffContext = await browser.newContext();
    await login(staffContext.request, email);
    const staffPage = await staffContext.newPage();
    await staffPage.goto("/");
    await expect(staffPage).toHaveURL(/\/pulse$/);
    await expect(
      staffPage.getByRole("heading", { name: "Operations desk", exact: true }),
    ).toBeVisible();
    const boot = await (
      await read(staffContext.request, "pulse.bootstrap")
    ).json();
    expect(boot.result.data.organizations[0].accounts).toHaveLength(1);
  } finally {
    if (staffContext) {
      await signOut(staffContext.request);
      await staffContext.close();
    }
    await signOut(page.request);
    await db.user.deleteMany({ where: { email, role: "user" } });
  }
});

test("switching demo accounts in the same tab replaces the previous sidebar", async ({ page }) => {
  await page.route("**/api/pulse/demo-accounts", (route) => route.fulfill({ json: null }));
  const navigation = page.getByRole("navigation", { name: "Workspace navigation" });

  try {
    await uiLogin(page, "coo@pulse-demo.test");
    await expect(navigation.getByRole("link")).toHaveText([...pulseMenus.COO_EXECUTIVE]);
    await page.getByRole("button", { name: /coo@pulse-demo\.test/ }).press("Enter");
    await page.getByRole("menuitem", { name: "Log out", exact: true }).press("Enter");
    await expect(page).toHaveURL(/\/landing$/);

    await page.locator(".header-login").click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await submitLoginForm(page, "asha@pulse-demo.test");
    await expect(page.getByRole("button", { name: /asha@pulse-demo\.test/ })).toBeVisible();
    await expect(navigation.getByRole("link")).toHaveText([...pulseMenus.OPERATOR], { timeout: 8_000 });
  } finally {
    await signOut(page.request);
  }
});

const expectedHeadingByTab: Record<string, string> = {
  Portfolio: "Command center",
  "Forecast & FTE": "Demand & FTE outlook",
  "Quality & coverage": "Quality intelligence",
  "Work redesign": "Human–AI redesign",
  "Work & coaching": "Work execution & coaching",
  "Work queues": "Work management",
  "Leave & availability": "Team requests",
  "Team performance": "Performance explorer",
  "Capability radar": "Skills & development",
  "Skills & readiness": "Skills & development",
  "Recovery options": "Coverage options",
  "Assigned work": "My work & coaching",
};

for (const [email, role] of [
  ["coo@pulse-demo.test", "COO_EXECUTIVE"],
  ["manager1@pulse-demo.test", "OPS_MANAGER"],
  ["teamlead01@pulse-demo.test", "TEAM_LEAD"],
  ["asha@pulse-demo.test", "OPERATOR"],
] as const) {
  test(`${email}: real session opens all prototype tabs in order`, async ({
    page,
  }) => {
    try {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await uiLogin(page, email);
      await expect(page).toHaveURL(/\/pulse$/);
      const nav = page.getByRole("navigation", {
        name: "Workspace navigation",
      });
      await expect(nav.getByRole("link")).toHaveText([...pulseMenus[role]]);
      for (const tab of pulseMenus[role]) {
        const link = nav.getByRole("link", { name: tab, exact: true });
        await link.click();
        await expect(link).toHaveAttribute("aria-current", "page");
        if (tab === "Workspace settings") {
          await expect(
            page
              .getByRole("heading", {
                level: 2,
                name: "Dataset preset & demo reset",
                exact: true,
              })
              .first(),
          ).toBeVisible();
        } else {
          await expect(
            page
              .getByRole("heading", {
                level: 1,
                name: expectedHeadingByTab[tab] ?? tab,
                exact: true,
              })
              .first(),
          ).toBeVisible();
        }
        await expect(
          page.getByText(
            /cannot read properties|unable to load pulse|cannot find module|unexpected server error/i,
          ),
        ).toHaveCount(0);
        if (tab === "Portfolio" && role === "COO_EXECUTIVE") {
          await expect(
            page.getByRole("combobox", { name: "Portfolio scope" }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: "Export CSV" }),
          ).toBeEnabled();
        }
        if (tab === "Forecast & FTE") {
          await expect(
            page.getByRole("combobox", { name: "Forecast version" }),
          ).toBeVisible();
          await expect(
            page.getByRole("button", { name: "Download forecast CSV" }),
          ).toBeVisible();
        }
        if (tab === "Operating model" && role === "COO_EXECUTIVE") {
          await page.getByRole("combobox", { name: "Client account" })
            .selectOption({ label: "Meridian Healthcare" });
        }
        const panels: Record<string, string> = pulseParityPanels[role];
        if (tab === "Assigned work" && role === "OPERATOR") {
          await expect(page.getByText("Remaining / rework")).toBeVisible();
          await expect(page.getByText("Open coaching")).toBeVisible();
        } else {
          await expect(
            page.getByRole("heading", { name: panels[tab], exact: true }).first(),
            `${role} · ${tab} loaded feature content`,
          ).toBeVisible();
        }
      }
      await page.reload();
      await expect(
        nav.getByRole("link", { name: pulseMenus[role].at(-1)!, exact: true }),
      ).toHaveAttribute("aria-current", "page");
      expect(errors).toEqual([]);
    } finally {
      await signOut(page.request);
    }
  });
}

test("the existing platform admin lands in platform administration with preserved credentials", async ({
  page,
  context,
}) => {
  // A short-lived trusted test session exercises the real existing admin without
  // reading/changing their password. Only this test's session is deleted.
  const org = await demo(),
    ownerId = org.slug.slice("pulse-demo-".length),
    token = randomUUID();
  const session = await db.session.create({
    data: { userId: ownerId, token, expiresAt: new Date(Date.now() + 600000) },
  });
  try {
    const signed = encodeURIComponent(
      `${token}.${await makeSignature(token, process.env.BETTER_AUTH_SECRET!)}`,
    );
    await context.addCookies([
      {
        name: authSessionCookieName,
        value: signed,
        domain: "localhost",
        path: "/",
        httpOnly: true,
        secure: true,
        sameSite: "None",
      },
    ]);
    await page.goto("/");
    await expect(page).toHaveURL(/\/admin\/bpos$/);
    await expect(
      page.getByRole("heading", { name: "BPO workspaces", exact: true }),
    ).toBeVisible();
  } finally {
    await db.session.deleteMany({ where: { id: session.id } });
  }
});

test("published capacity connects Operator dispatch, QA rework, coaching and leave", async ({
  browser,
}) => {
  const org = await demo();
  const operatingDate = "2026-11-16";
  const accountId = prototypeAccountId(org.id, "meridian");
  const route = { organizationId: org.id, accountId };
  const queueId = prototypeQueueId(org.id, "meridian", "q1");
  const teamId = prototypeTeamId(org.id, "meridian", "p3");
  const workerId = prototypeWorkerId(org.id, "meridian", "p1");
  const existingMira = org.members.find(
    ({ user, pulseGrants }) =>
      user.email === "mira@pulse-demo.test" &&
      pulseGrants.some(
        (grant) => grant.role === "OPERATOR" && grant.accountId === accountId,
      ),
  );
  const secondaryEmail =
    existingMira?.user.email ??
    `operator-check-${randomUUID()}@pulse-demo.test`;
  let temporaryOperatorId: string | undefined;
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
    browser.newContext(),
  ]);
  const [operations, senior, asha, mira, leadership] = contexts.map(
    (context) => context.request,
  ) as [
    APIRequestContext,
    APIRequestContext,
    APIRequestContext,
    APIRequestContext,
    APIRequestContext,
  ];
  const entityIds: string[] = [];
  const auditEntity = (result: { id: string }) => {
    entityIds.push(result.id);
    return result.id;
  };
  const value = async (response: Awaited<ReturnType<typeof read>>) => {
    const result = await response.json();
    expect(response.status(), result.error?.message).toBe(200);
    return result.result.data;
  };
  const change = (
    api: APIRequestContext,
    action: string,
    fields: object = {},
  ) =>
    write(api, "pulse.frontline.change", {
      ...route,
      operatingDate,
      requestId: randomUUID(),
      action,
      ...fields,
    });
  const forecast = (api: APIRequestContext) =>
    read(api, "pulse.planning.forecast", {
      ...route,
      operatingDate,
      start: operatingDate,
      horizon: 4,
      grain: "WEEK",
      queueId,
    });
  try {
    if (!existingMira) {
      temporaryOperatorId = await db.$transaction(async (tx) => {
        const user = await createManagedCredentials(tx, {
          name: "Mira Sen",
          email: secondaryEmail,
          password: "password",
        });
        const member = await tx.member.create({
          data: { organizationId: org.id, userId: user.id, role: "member" },
        });
        await tx.pulseAccountGrant.create({
          data: {
            ...route,
            memberId: member.id,
            role: "OPERATOR",
            workerId: prototypeWorkerId(org.id, "meridian", "p2"),
          },
        });
        return user.id;
      });
    }
    await Promise.all([
      login(operations, "manager1@pulse-demo.test"),
      login(senior, "teamlead01@pulse-demo.test"),
      login(asha, "asha@pulse-demo.test"),
      login(mira, secondaryEmail),
      login(leadership, "coo@pulse-demo.test"),
    ]);
    const saved = auditEntity(
      await value(
        await write(operations, "pulse.planning.saveCapacity", {
          ...route,
          queueId,
          week: operatingDate,
          expectedVersion: 0,
          arrivals: 200,
          openingBacklog: 0,
          rework: 0,
          unitsPerHour: 10,
          grossHours: 40,
          leaveHours: 0,
          supportHours: 0,
          source: "Signed-in acceptance plan",
        }),
      ),
    );
    expect((await value(await forecast(operations))).totals[0].source).not.toBe(
      "PUBLISHED",
    );
    auditEntity(
      await value(
        await write(senior, "pulse.planning.reviewCapacity", {
          ...route,
          planId: saved,
          status: "ENDORSED",
          evidence: "Validated queue volumes.",
        }),
      ),
    );
    await value(
      await write(operations, "pulse.planning.publishCapacity", {
        ...route,
        planId: saved,
      }),
    );
    expect((await value(await forecast(operations))).totals[0]).toMatchObject({
      source: "PUBLISHED",
      plannedHours: 40,
    });

    const shift = auditEntity(
      await value(
        await change(operations, "createShift", {
          workerId,
          workTypeId: queueId,
          from: "09:00",
          through: "17:00",
        }),
      ),
    );
    await value(
      await change(operations, "publish", { entryId: shift, revision: 1 }),
    );
    const work = auditEntity(
      await value(
        await change(senior, "createWork", {
          teamId,
          workTypeId: queueId,
          subject: `Acceptance case ${randomUUID()}`,
          priority: "HIGH",
        }),
      ),
    );
    await value(
      await change(senior, "assign", {
        entryId: work,
        revision: 1,
        workerId,
        from: "09:00",
        through: "10:00",
      }),
    );
    expect(
      (await change(mira, "start", { entryId: work, revision: 2 })).status(),
    ).toBe(403);
    await value(await change(asha, "start", { entryId: work, revision: 2 }));
    await value(
      await change(asha, "complete", {
        entryId: work,
        revision: 3,
        note: "Output submitted for audit.",
      }),
    );
    await value(
      await change(senior, "fail", {
        entryId: work,
        revision: 4,
        defect: "Documentation",
        rubric: "1",
      }),
    );
    const failed = await db.pulseFrontlineEntry.findFirstOrThrow({
      where: { sourceId: work, kind: "QA", status: "FAILED" },
    });
    entityIds.push(failed.id);
    const coaching = auditEntity(
      await value(
        await change(senior, "createCoaching", {
          sourceId: failed.id,
          note: "Complete the documentation checklist.",
        }),
      ),
    );
    await value(
      await change(senior, "recordSession", {
        entryId: coaching,
        revision: 1,
        note: "Practiced the correction.",
        from: "10:00",
        through: "10:15",
      }),
    );
    await value(
      await change(senior, "assign", {
        entryId: work,
        revision: 5,
        workerId,
        from: "10:15",
        through: "11:00",
      }),
    );
    await value(await change(asha, "start", { entryId: work, revision: 6 }));
    await value(
      await change(asha, "complete", {
        entryId: work,
        revision: 7,
        note: "Corrected work submitted.",
      }),
    );
    await value(
      await change(senior, "pass", { entryId: work, revision: 8, rubric: "1" }),
    );
    const passed = await db.pulseFrontlineEntry.findFirstOrThrow({
      where: { sourceId: work, kind: "QA", status: "PASSED" },
    });
    entityIds.push(passed.id);
    await value(
      await change(senior, "resolveCoaching", {
        entryId: coaching,
        revision: 2,
        sourceId: passed.id,
      }),
    );
    expect(
      await db.pulseFrontlineEntry.findUnique({
        where: { id: coaching },
        select: { status: true },
      }),
    ).toEqual({ status: "COMPLETED" });

    const leave = auditEntity(
      await value(
        await change(asha, "requestLeave", {
          from: "14:00",
          through: "15:00",
          note: "Personal time",
        }),
      ),
    );
    await value(
      await change(operations, "approve", { entryId: leave, revision: 1 }),
    );
    expect(
      (await value(await forecast(operations))).totals[0].plannedHours,
    ).toBe(39);

    const launch = await value(
      await write(operations, "pulse.planning.saveLaunch", {
        ...route,
        queueId,
        reference: randomUUID(),
        name: "Signed-in acceptance intake",
        startDate: operatingDate,
        recurrence: "ONE_OFF",
        units: 25,
        staffing: "EXISTING",
        staffingFte: 0,
      }),
    );
    auditEntity(launch);
    expect((await value(await forecast(operations))).totals[0].arrivals).toBe(
      200,
    );
    await value(
      await write(leadership, "pulse.planning.reviewLaunch", {
        ...route,
        launchId: launch.id,
        revision: launch.revision,
        status: "APPROVED",
      }),
    );
    expect((await value(await forecast(operations))).totals[0]).toMatchObject({
      arrivals: 225,
      approvedUnits: 25,
    });
    const appeals = prototypeQueueId(org.id, "meridian", "q2");
    await value(
      await change(operations, "reallocate", {
        entryId: shift,
        revision: 2,
        workTypeId: appeals,
        from: "12:00",
        through: "13:00",
      }),
    );
    const splits = await db.pulseFrontlineEntry.findMany({
      where: { ...route, sourceId: shift },
    });
    entityIds.push(...splits.map(({ id }) => id));
    expect(splits).toHaveLength(3);
    const evidence = await db.pulseRecord.findMany({
      where: {
        ...route,
        kind: "SHIFT",
        externalId: { in: [shift, ...splits.map(({ id }) => id)] },
      },
    });
    expect(
      evidence.find(({ externalId }) => externalId === shift),
    ).toMatchObject({
      revision: 2,
      payload: { status: "REPLACED", hours: 0 },
    });
    expect(
      evidence.find(
        ({ externalId }) =>
          externalId ===
          splits.find(({ workTypeId }) => workTypeId === appeals)?.id,
      ),
    ).toMatchObject({
      payload: { status: "PUBLISHED", workTypeId: appeals, hours: 1 },
    });
  } finally {
    const records = await db.pulseRecord.findMany({
      where: {
        ...route,
        source: { startsWith: "pulse-frontline:" },
        OR: entityIds.flatMap((id) => [
          { externalId: id },
          { externalId: { startsWith: `${id}:` } },
        ]),
      },
      select: { id: true },
    });
    await db.pulseRecord.deleteMany({
      where: { id: { in: records.map(({ id }) => id) } },
    });
    await db.pulseFrontlineEntry.deleteMany({
      where: { ...route, id: { in: entityIds } },
    });
    await db.pulseLaunch.deleteMany({
      where: { ...route, id: { in: entityIds } },
    });
    await db.pulseCapacityPlan.deleteMany({
      where: { ...route, id: { in: entityIds } },
    });
    await db.pulseAuditEvent.deleteMany({
      where: { ...route, entityId: { in: entityIds } },
    });
    await Promise.all(contexts.map((context) => context.close()));
    if (temporaryOperatorId)
      await db.user.delete({ where: { id: temporaryOperatorId } });
  }
});

test("the product entry, account search and dated page jump preserve Meridian scope", async ({ page }) => {
  await page.goto("/landing/products/operations-os");
  await page.getByRole("link", { name: "Open Pulse", exact: true }).first().click();
  await expect(page).toHaveURL(/\/sign-in/);
  await submitLoginForm(page, "manager1@pulse-demo.test");
  const org = await demo();
  const account = prototypeAccountId(org.id, "meridian");
  await page.goto("/workspace");
  await page.getByRole("button", { name: /Search & Jump/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox").fill("Meridian Healthcare");
  await expect(dialog.getByRole("option", { name: /Open Meridian Healthcare/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.pathname === "/pulse" && url.searchParams.get("account") === account);
  await page.goto(`/pulse?account=${encodeURIComponent(account)}&date=2026-11-09&from=2026-11-01&through=2026-11-11`);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: /Find a page/ })).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(dialog.getByRole("option", { name: /Contract & margin/ })).toHaveCount(0);
  await dialog.getByRole("combobox").fill("Capacity planning");
  await expect(dialog.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url => url.searchParams.get("page") === "capacity-planning");
  await page.reload();
  await expect(page.getByRole("button", { name: /Find a page/ })).toBeVisible();
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toMatchObject({
    account, date: "2026-11-09", from: "2026-11-01", through: "2026-11-11", page: "capacity-planning",
  });
  const response = await page.request.post("/api/pulse/intelligence", {
    data: { organizationId: org.id, accountId: account, ...period, question: "What is our SLA?" },
  });
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    mode: "EVIDENCE_ONLY", answer: null, evidence: { account: "Meridian Healthcare" },
  });
});
