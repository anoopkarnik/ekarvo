import { test, expect } from "@playwright/test";
import { pulseMenus } from "./pulse-menu.fixture";
import { buildPulseSeed } from "../../../packages/database/src/pulseSeed";
import { calculateMetrics, forecastDemand } from "../lib/pulse/metrics";
const organizationId = "pulse-browser-fixture",
  anchor = new Date("2026-11-08T12:00:00Z");
const seed = buildPulseSeed(organizationId, anchor),
  account = seed.accounts[0]!,
  accountId = account.id!;
const teams = seed.teams.filter((t) => t.accountId === accountId),
  types = seed.workTypes
    .filter((w) => w.accountId === accountId)
    .map((w) => ({ ...w, id: w.id!, complexity: w.complexity ?? 1 }));
const facts = seed.records
  .filter((r) => r.accountId === accountId)
  .map((r) => ({
    ...r,
    id: r.id!,
    occurredAt: r.occurredAt as Date,
    teamId: r.teamId ?? null,
    workerId: r.workerId ?? null,
  }));
const period = {
  start: new Date("2026-11-01T00:00:00Z"),
  end: anchor,
  asOf: anchor,
};
const metrics = calculateMetrics(facts, types, period);
for (const role of [
  "COO_EXECUTIVE",
  "OPS_MANAGER",
  "TEAM_LEAD",
  "OPERATOR",
] as const) {
  test(`${role}: prototype sidebar, deep links, and scoped controls`, async ({
    page,
    context,
  }) => {
    // Browser-only fixtures exercise the real Next/React UI. No database users,
    // real sessions, mutations, or emails are created by this test.
    await context.addCookies([
      {
        name: "ekarvo.session_token",
        value: "pulse-ui-fixture",
        domain: "localhost",
        path: "/",
      },
    ]);
    const user = {
      id: "fixture-user",
      name: "Pulse UI Test",
      email: "pulse-ui@example.test",
      role: "user",
      emailVerified: true,
    };
    await page.route("**/api/auth/get-session**", (r) =>
      r.fulfill({
        json: {
          user,
          session: {
            id: "fixture-session",
            userId: user.id,
            token: "fixture-token",
            expiresAt: "2030-01-01T00:00:00Z",
          },
        },
      }),
    );
    const scopedTeams = role === "TEAM_LEAD" ? teams.slice(0, 1) : teams;
    const scopedFacts =
      role === "TEAM_LEAD"
        ? facts.filter((r) => r.teamId === teams[0]!.id)
        : facts;
    const scopedMetrics = calculateMetrics(scopedFacts, types, period);
    if (role === "TEAM_LEAD")
      delete (scopedMetrics as Partial<typeof metrics>).finance;
    const d = {
      scope: { role, teamIds: role === "TEAM_LEAD" ? [teams[0]!.id] : [] },
      account: {
        ...account,
        approvalLimits: { TEAM_LEAD: 40, OPS_MANAGER: 140, COO_EXECUTIVE: 220 },
      },
      role,
      isItAdmin: false,
      seeded: true,
      timezone: "Asia/Kolkata",
      metrics: scopedMetrics,
      filterOptions: scopedTeams.map((tm) => ({
        id: tm.id,
        name: tm.name,
        processId: tm.processId,
        processName: seed.processes.find((p) => p.id === tm.processId)!.name,
      })),
      trends: [{ start: period.start.toISOString(), ...scopedMetrics }],
      teams: scopedTeams.map((tm) => ({
        ...tm,
        ...calculateMetrics(
          scopedFacts.filter((r) => r.teamId === tm.id),
          types,
          period,
        ),
      })),
      workers: seed.workers
        .filter((w) => scopedTeams.some((tm) => tm.id === w.teamId))
        .map((w) => ({
          id: w.id,
          name: w.name,
          teamId: w.teamId,
          active: true,
          fte: 1,
        })),
      workTypes: types.filter((w) =>
        scopedTeams.some((tm) => tm.processId === w.processId),
      ),
      forecast: forecastDemand(scopedFacts, anchor, "Asia/Kolkata"),
      opportunities: [],
      activities: [],
      evidence: [],
    };
    const workspace = {
      id: organizationId,
      name: "Browser BPO",
      slug: "browser-bpo",
      role: "member",
    };
    const currentWorkspace = {
      active: role === "COO_EXECUTIVE" ? null : workspace,
      organizations: [workspace],
      invitations: [],
    };
    const workspaceSelections: string[] = [];
    const output: Record<string, unknown> = {
      "pulse.bootstrap": {
        userId: user.id,
        platformAdmin: false,
        organizations: [
          {
            id: organizationId,
            name: "Browser BPO",
            isItAdmin: false,
            suspended: false,
            accounts: [
              {
                id: accountId,
                name: account.name,
                role,
                teamIds: d.scope.teamIds,
              },
            ],
          },
        ],
      },
      "pulse.dashboard": d,
      "pulse.portfolio": [
        {
          account: d.account,
          role,
          metrics: scopedMetrics,
          opportunities: [],
          fte: 12,
          teamCount: d.teams.length,
        },
      ],
      "pulse.planning.forecast": {
        totals: [],
        accounts: [],
        rows: [],
        queues: [],
        start: "2026-11-09",
        through: "2026-11-15",
      },
      "pulse.frontline.board": {
        role,
        timezone: "Asia/Kolkata",
        entries: [],
        evidence: [],
        queues: [],
        dayQueues: [],
        teams: [],
        workers: [],
        metrics: {},
        queuePerformance: [],
        qualityByWorker: [],
        capabilities: [],
      },
      "pulse.workspace.evidence": {
        account: d.account,
        version: null,
        sources: [],
        records: [],
        queues: [],
        teams: [],
        workers: [],
      },
      "pulse.workspace.decisionReference": { templates: [], receipts: [] },
      "pulse.workspace.leadership": null,
      "pulse.workspace.lab": null,
      "pulse.workspace.operations": null,
      "pulse.workspace.recovery": null,
      "pulse.workspace.automation": {
        queues: [],
        studies: [],
        canApprove: role === "COO_EXECUTIVE",
      },
      "pulse.scenarios": [],
      "pulse.audit": [],
      "pulse.donors": [],
      "pulse.commercial": [],
      "organization.current": currentWorkspace,
      "notification.unreadCount": 0,
    };
    await page.route("**/api/trpc/**", async (route) => {
      const url = new URL(route.request().url()),
        names = decodeURIComponent(
          url.pathname.split("/api/trpc/")[1] || "",
        ).split(",");
      if (names.includes("organization.setActive")) {
        const inputs = route.request().postDataJSON();
        const selectedId =
          inputs[String(names.indexOf("organization.setActive"))]
            .organizationId;
        workspaceSelections.push(selectedId);
        currentWorkspace.active =
          currentWorkspace.organizations.find((o) => o.id === selectedId) ??
          null;
        await route.fulfill({
          json: names.map((n) => ({
            result: {
              data:
                n === "organization.setActive"
                  ? { organizationId: selectedId }
                  : output[n],
            },
          })),
        });
        return;
      }
      if (names.every((n) => n in output)) {
        await route.fulfill({
          json: names.map((n) => ({ result: { data: output[n] } })),
        });
        return;
      }
      // Mixed batch: preserve known fixture operations, deny unrelated protected queries.
      await route.fulfill({
        json: names.map((n) =>
          n in output
            ? { result: { data: output[n] } }
            : {
                error: {
                  message: "UI fixture: unavailable",
                  code: -32001,
                  data: { code: "UNAUTHORIZED", httpStatus: 401 },
                },
              },
        ),
      });
    });
    const errors: string[] = [];
    const billingRequests: string[] = [];
    page.on("request", (request) => {
      if (
        request.url().includes("/api/trpc/") &&
        request.url().includes("billing.")
      )
        billingRequests.push(request.url());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    const navigation = page.getByRole("navigation", {
      name: "Workspace navigation",
    });
    const home =
      role === "COO_EXECUTIVE" ? "Command center" : pulseMenus[role][0];
    await page.goto("/pulse");
    await expect(navigation.getByRole("link")).toHaveText([
      ...pulseMenus[role],
    ]);
    await expect(
      page.getByRole("heading", { name: home, exact: true }),
    ).toBeVisible({ timeout: 20000 });
    await expect(
      page.getByRole("button", { name: "Usage", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Switch workspace", exact: true }),
    ).toHaveCount(0);
    const next = pulseMenus[role][1];
    const nextHeading = {
      COO_EXECUTIVE: "Demand & FTE outlook",
      OPS_MANAGER: "Demand & FTE outlook",
      TEAM_LEAD: "Work execution & coaching",
      OPERATOR: "My work & coaching",
    }[role];
    await navigation.getByRole("link", { name: next, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: nextHeading, exact: true, level: 1 }),
    ).toBeVisible({ timeout: 15000 });
    await page.reload();
    await expect(
      page.getByRole("heading", { name: nextHeading, exact: true, level: 1 }),
    ).toBeVisible({ timeout: 15000 });
    await page.goBack();
    await expect(
      page.getByRole("heading", { name: home, exact: true }),
    ).toBeVisible();
    await page.goForward();
    await expect(
      page.getByRole("heading", { name: nextHeading, exact: true, level: 1 }),
    ).toBeVisible({ timeout: 15000 });

    if (role === "OPERATOR") {
      await page.goto("/pulse?page=decision-lab");
      await expect(
        page.getByRole("heading", { name: "My day", exact: true }),
      ).toBeVisible();
    } else if (role === "OPS_MANAGER") {
      await page.goto("/pulse?suite=decision");
      await expect(
        page.getByRole("heading", { name: "Coverage options", level: 1 }),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        page.getByRole("button", { name: "Account margin recovery" }),
      ).toHaveCount(0);
    } else {
      await page.goto("/pulse?suite=decision");
      await expect(
        page.getByRole("button", { name: "Account margin recovery" }),
      ).toHaveCount(role === "TEAM_LEAD" ? 0 : 1);
      await page
        .getByRole("navigation", { name: "Decision steps" })
        .getByRole("button", { name: /Simulate/ })
        .click();
      await expect(page).toHaveURL(/step=simulate/);
      await expect(
        page.getByText(
          `${role === "TEAM_LEAD" ? 40 : 220} hours / week`,
        ),
      ).toBeVisible();
      await page
        .getByRole("combobox", { name: "Process", exact: true })
        .selectOption(scopedTeams[0]!.processId);
      const href = await page
        .getByRole("link", { name: "Export actuals", exact: true })
        .getAttribute("href");
      expect(
        new URL(href!, "http://localhost").searchParams.getAll("teamIds"),
      ).toEqual(
        scopedTeams
          .filter((team) => team.processId === scopedTeams[0]!.processId)
          .map((team) => team.id),
      );
      await page
        .getByRole("button", { name: "Pulse Intelligence", exact: true })
        .click();
      await expect(
        page.getByRole("dialog", { name: "Pulse Intelligence" }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("dialog", { name: "Pulse Intelligence" }),
      ).toHaveCount(0);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByRole("button", { name: "Toggle Sidebar", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Switch workspace", exact: true }),
    ).toHaveCount(0);
    await navigation
      .getByRole("link", { name: pulseMenus[role][0], exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: home, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog", { name: "Sidebar", exact: true }),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(billingRequests).toEqual([]);
    expect(errors).toEqual([]);
    expect(workspaceSelections).toEqual(
      role === "COO_EXECUTIVE" ? [organizationId] : [],
    );
  });
}

for (const role of ["IT_ADMIN", "PLATFORM_ADMIN"] as const) {
  test(`${role}: administration surfaces render without operational grants`, async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: "ekarvo.session_token",
        value: "pulse-ui-fixture",
        domain: "localhost",
        path: "/",
      },
    ]);
    const user = {
      id: "fixture-admin",
      name: "Administration Test",
      email: "admin@example.test",
      role: role === "PLATFORM_ADMIN" ? "admin" : "user",
      emailVerified: true,
    };
    await page.route("**/api/auth/get-session**", (r) =>
      r.fulfill({
        json: {
          user,
          session: {
            id: "s",
            userId: user.id,
            token: "fixture",
            expiresAt: "2030-01-01T00:00:00Z",
          },
        },
      }),
    );
    const outputs: Record<string, unknown> = {
      "pulse.bootstrap": {
        userId: user.id,
        platformAdmin: role === "PLATFORM_ADMIN",
        organizations: [
          {
            id: organizationId,
            name: "Browser BPO",
            isItAdmin: true,
            suspended: false,
            accounts: [],
          },
        ],
      },
      "pulse.administration": {
        accounts: seed.accounts,
        teams: seed.teams,
        sites: seed.sites,
        processes: seed.processes,
        workers: seed.workers,
        workTypes: seed.workTypes,
        members: [],
        invitations: [],
        imports: [],
        mappings: [],
      },
      "adminBpo.list": [
        {
          organizationId,
          suspended: false,
          organization: {
            id: organizationId,
            name: "Browser BPO",
            invitations: [],
          },
          admins: [],
        },
      ],
      "organization.current": {
        active: {
          id: organizationId,
          name: "Browser BPO",
          slug: "browser-bpo",
          role: "member",
        },
        organizations: [
          {
            id: organizationId,
            name: "Browser BPO",
            slug: "browser-bpo",
            role: "member",
          },
        ],
        invitations: [],
      },
      "notification.unreadCount": 0,
    };
    await page.route("**/api/trpc/**", (route) => {
      const names = decodeURIComponent(
        new URL(route.request().url()).pathname.split("/api/trpc/")[1] || "",
      ).split(",");
      return route.fulfill({
        json: names.map((n) =>
          n in outputs
            ? { result: { data: outputs[n] } }
            : {
                error: {
                  message: "Fixture unavailable",
                  code: -32001,
                  data: { code: "UNAUTHORIZED", httpStatus: 401 },
                },
              },
        ),
      });
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (role === "IT_ADMIN") {
      await page.goto("/pulse/admin?tab=imports");
      await expect(
        page.getByRole("heading", { name: "BPO administration", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "Data imports", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("combobox", { name: "Workspace", exact: true }),
      ).toHaveCount(0);
      for (const name of [
        "People & client access",
        "Organization & roster",
        "Data imports",
        "Source field mappings",
        "Client accounts",
      ]) {
        await page
          .getByRole("navigation", { name: "Workspace navigation" })
          .getByRole("link", { name, exact: true })
          .click();
        await expect(
          page.getByRole("heading", { name, exact: true }).first(),
        ).toBeVisible();
      }
      await page.reload();
      await expect(
        page.getByRole("heading", { name: "Client accounts", exact: true }),
      ).toBeVisible();
      await page.goto("/pulse");
      await expect(page).toHaveURL(/\/pulse\/admin$/);
      await expect(
        page.getByRole("heading", { name: "Command Center", exact: true }),
      ).toHaveCount(0);
    } else {
      await page.goto("/admin/bpos");
      await expect(
        page.getByRole("heading", { name: "BPO workspaces", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", {
          name: "Provision BPO",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Suspend access", exact: true }),
      ).toBeVisible();
    }
    await expect(
      page.getByRole("button", { name: "Switch workspace", exact: true }),
    ).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
