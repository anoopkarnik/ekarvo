import { test, expect } from "@playwright/test";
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
for (const role of ["COO_EXECUTIVE", "TEAM_LEAD"] as const) {
  test(`${role}: outcome reviewer journey`, async ({
    page,
    context,
  }, testInfo) => {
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
      delete (scopedMetrics as Partial<ReturnType<typeof calculateMetrics>>)
        .finance;
    const d = {
      scope: { role, teamIds: role === "TEAM_LEAD" ? [teams[0]!.id] : [] },
      account: {
        ...account,
        approvalLimits: {
          TEAM_LEAD: 40,
          OPS_MANAGER: 140,
          COO_EXECUTIVE: 220,
        },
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
    // In-memory browser fixture only: mutations never leave Playwright.
    const reviews = ["Verify", "Return", "Evidence"].map((name, index) => ({
      id: `scenario-${index}`,
      name: `${name} fixture`,
      workflow: "SERVICE_RECOVERY",
      start: "2026-11-01T00:00:00Z",
      end: "2026-11-07T00:00:00Z",
      baseline: { backlog: 100, capacityHours: 40, demandHours: 50 },
      result: {
        projectedBacklog: 80,
        capacityHours: 50,
        demandHours: 50,
        comparableBaseline: { backlog: 100, capacityHours: 40, demandHours: 50 },
      },
      interventions: [
        {
          id: `action-${index}`,
          ownerId: role === "TEAM_LEAD" ? user.id : "fixture-owner",
          status: role === "TEAM_LEAD" ? "RETURNED" : "COMPLETED",
          start: "2026-11-01T00:00:00Z",
          end: "2026-11-07T00:00:00Z",
          version: 1,
        },
      ],
      history: [] as {
        action: string;
        actorId: string;
        createdAt: string;
        detail: unknown;
      }[],
    }));
    const reviewWrites: Record<string, unknown>[] = [];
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
      "pulse.workspace.decisionLog": {
        receipts: [],
        leadership: role === "COO_EXECUTIVE",
      },
      "pulse.workspace.automation": {
        queues: [],
        studies: [],
        canApprove: role === "COO_EXECUTIVE",
      },
      "pulse.scenarios": reviews,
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
      const requests =
        route.request().method() === "POST"
          ? route.request().postDataJSON()
          : JSON.parse(url.searchParams.get("input") || "{}");
      if (
        names.some((name) =>
          [
            "pulse.outcomeReviewDetails",
            "pulse.reviewOutcome",
            "pulse.resubmitOutcome",
          ].includes(name),
        )
      ) {
        await route.fulfill({
          json: names.map((name, index) => {
            const input = requests[String(index)] ?? requests;
            const row = reviews.find(
              (scenario) => scenario.interventions[0]!.id === input.id,
            )!;
            const action = row?.interventions[0];
            if (name === "pulse.outcomeReviewDetails")
              return {
                result: {
                  data: {
                    version: action!.version,
                    evidenceRevision: 1,
                    evidenceFingerprint: "fixture-fingerprint",
                    observation: {
                      backlog: 90,
                      capacityHours: 42,
                      demandHours: 50,
                    },
                    baselineValid: true,
                    evidenceReady: true,
                    observationClosed: true,
                    canReview:
                      role === "COO_EXECUTIVE" &&
                      action!.status === "COMPLETED",
                    history: row!.history,
                  },
                },
              };
            if (
              name === "pulse.reviewOutcome" ||
              name === "pulse.resubmitOutcome"
            ) {
              reviewWrites.push(input);
              action!.status =
                name === "pulse.resubmitOutcome"
                  ? "COMPLETED"
                  : input.decision === "VERIFY"
                    ? "VERIFIED"
                    : input.decision === "RETURN"
                      ? "RETURNED"
                      : "INSUFFICIENT_EVIDENCE";
              action!.version++;
              row!.history.push({
                action:
                  name === "pulse.resubmitOutcome"
                    ? "RESUBMITTED"
                    : action!.status,
                actorId: user.id,
                createdAt: new Date().toISOString(),
                detail: input,
              });
              return { result: { data: { success: true } } };
            }
            return { result: { data: output[name] } };
          }),
        });
        return;
      }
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
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/pulse");
    if (role === "COO_EXECUTIVE") {
      await page.goto("/pulse?page=decision-history");
      for (const [name, button] of [
        ["Verify", "Verify outcome"],
        ["Return", "Return"],
        ["Evidence", "Insufficient evidence"],
      ] as const) {
        await page
          .getByRole("button", { name: new RegExp(`${name} fixture`) })
          .click();
        if (name === "Verify") {
          await expect(page.getByLabel("Review rationale")).toBeVisible();
          await expect(page.getByRole("columnheader", { name: "Baseline (normalized)", exact: true })).toBeVisible();
          await expect(
            page.getByText(/Baseline hours are scaled to the observation duration/),
          ).toBeVisible();
          await expect(
            page.getByText(/Demand hours are unavailable for comparison/),
          ).toBeVisible();
          for (const [label, width, height] of [
            ["desktop", 1440, 900],
            ["laptop", 1024, 768],
            ["mobile", 390, 844],
          ] as const) {
            await page.setViewportSize({ width, height });
            await page.screenshot({
              path: testInfo.outputPath(`review-${label}.png`),
              fullPage: true,
            });
            const overflow = await page.evaluate(() => ({
              width: document.documentElement.scrollWidth,
              viewport: innerWidth,
              elements: Array.from(document.querySelectorAll("body *"))
                .filter(
                  (el) => el.getBoundingClientRect().right > innerWidth + 1,
                )
                .slice(0, 12)
                .map((el) => ({
                  tag: el.tagName,
                  className: el.className,
                  text: el.textContent?.slice(0, 60),
                  right: el.getBoundingClientRect().right,
                })),
            }));
            expect(
              overflow.width,
              `${label}: ${JSON.stringify(overflow)}`,
            ).toBeLessThanOrEqual(overflow.viewport);
          }
          await page.setViewportSize({ width: 1280, height: 720 });
        }
        await page.getByLabel("Review rationale").fill(`${name} rationale`);
        if (name === "Return")
          await page
            .getByLabel("Corrective action (required when returning)")
            .fill("Supply corrected records");
        await page.getByRole("button", { name: button, exact: true }).click();
        await expect
          .poll(() => reviewWrites.length)
          .toBe(name === "Verify" ? 1 : name === "Return" ? 2 : 3);
        await expect(
          page.getByText(`${name} rationale`, { exact: true }),
        ).toBeVisible();
      }
      expect(reviewWrites.map((write) => write.decision)).toEqual([
        "VERIFY",
        "RETURN",
        "INSUFFICIENT_EVIDENCE",
      ]);
      expect(reviewWrites[1]!.correctiveAction).toBe(
        "Supply corrected records",
      );
      await page.reload();
      await expect(
        page.getByRole("button", { name: /Verify fixture.*verified/ }),
      ).toBeVisible();
    }
    if (role === "TEAM_LEAD") {
      await page.goto("/pulse?page=team-day-board");
      await page.getByRole("button", { name: /Return fixture/ }).click();
      await page.getByRole("button", { name: "Resubmit for review" }).click();
      await expect(
        page.getByRole("button", { name: /Return fixture.*completed/ }),
      ).toBeVisible();
      await expect(page.getByText(/resubmitted · fixture-user/)).toBeVisible();
      expect(reviewWrites[0]!.id).toBe("action-1");
      await page.reload();
      await expect(
        page.getByRole("button", { name: /Return fixture.*completed/ }),
      ).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}
