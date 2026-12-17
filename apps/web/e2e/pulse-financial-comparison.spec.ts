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
for (const duty of ["FINANCE_CONTROLLER", "OUTCOME_REVIEWER"] as const) {
  test(`${duty}: financial comparison workflow`, async ({ page, context }) => {
    const role = "COO_EXECUTIVE" as const;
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
    const scopedTeams = teams;
    const scopedFacts = facts;
    const scopedMetrics = calculateMetrics(scopedFacts, types, period);
    const d = {
      scope: { role, teamIds: [] },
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
      active: workspace,
      organizations: [workspace],
      invitations: [],
    };
    const writes: Array<{ name: string; input: Record<string, unknown> }> = [];
    const action = { id: "fixture-action", status: duty === "FINANCE_CONTROLLER" ? "APPROVED" : "VERIFIED", start: "2026-10-01T00:00:00Z", end: "2026-10-31T00:00:00Z" };
    const claims: Array<Record<string, unknown>> = duty === "FINANCE_CONTROLLER" ? [] : [
      { id: "base", version: 1, stage: "BASELINE", disposition: "RECORDED", actorId: "controller", createdAt: "2026-09-01T00:00:00Z", detail: { closeId: "baseline-close" } },
      { id: "observed", version: 2, stage: "OBSERVATION", disposition: "RECORDED", actorId: "controller", createdAt: "2026-11-01T00:00:00Z", detail: { closeId: "observation-close", currency: "USD", minorUnitExponent: 2, contributionChangeMinor: -1000 } },
    ];
    const output: Record<string, unknown> = {
      "pulse.bootstrap": { userId: user.id, platformAdmin: false, organizations: [{ id: organizationId, name: "Browser BPO", isItAdmin: false, suspended: false, accounts: [{ id: accountId, name: account.name, role, duties: [duty], teamIds: [] }] }] },
      "organization.current": currentWorkspace, "notification.unreadCount": 0,
      "pulse.dashboard": d, "pulse.workspace.decisionLog": { receipts: [], leadership: false },
      "pulse.scenarios": [{ id: "fixture-scenario", name: "Fixture intervention", workflow: "SERVICE_RECOVERY", start: action.start, end: action.end, baseline: {}, result: {}, interventions: [action] }],
      "pulse.financialClaims": claims,
      "pulse.financialCloses": [{ id: "baseline-close", fromDate: "2026-09-01", throughDate: "2026-09-30", currency: "USD", sourceRef: "fixture-journal", version: 1 }, { id: "observation-close", fromDate: "2026-10-01", throughDate: "2026-10-31", currency: "USD", sourceRef: "fixture-journal2", version: 1 }],
    };
    await page.route("**/api/trpc/**", async (route) => {
      const url = new URL(route.request().url());
      const names = decodeURIComponent(url.pathname.split("/api/trpc/")[1] || "").split(",");
      const requests = route.request().method() === "POST" ? route.request().postDataJSON() : JSON.parse(url.searchParams.get("input") || "{}");
      await route.fulfill({ json: names.map((name, index) => {
        const input = requests[String(index)] ?? requests;
        if (["pulse.freezeFinancialBaseline", "pulse.recordFinancialObservation", "pulse.verifyFinancialClaim", "pulse.reverseFinancialClaim"].includes(name)) {
          writes.push({ name, input });
          const stage = name === "pulse.freezeFinancialBaseline" ? "BASELINE" : name === "pulse.recordFinancialObservation" ? "OBSERVATION" : name === "pulse.verifyFinancialClaim" ? "VERIFIED" : "REVERSED";
          if (stage === "REVERSED") {
            const target = claims.find((row) => row.id === input.targetId);
            if (target) target.disposition = "REVERSED";
          }
          const version = claims.length + 1;
          claims.push({ id: `claim-${version}`, version, stage, disposition: "RECORDED", actorId: user.id, createdAt: "2026-11-02T00:00:00Z", detail: { closeId: input.closeId, rationale: input.rationale } });
          if (stage === "BASELINE") action.status = "VERIFIED";
          return { result: { data: { id: `claim-${version}`, version } } };
        }
        return name in output ? { result: { data: output[name] } } : { error: { message: "Fixture unavailable", code: -32001, data: { code: "UNAUTHORIZED", httpStatus: 401 } } };
      }) });
    });
    await page.goto("/pulse?page=decision-history");
    await expect(page.getByText("A reviewed contribution change is a comparison of attested source copies. Attribution is not established, and it is not realized accounting savings.")).toBeVisible({ timeout: 20000 });
    await page.getByRole("combobox", { name: "Intervention", exact: true }).selectOption("fixture-action");
    if (duty === "FINANCE_CONTROLLER") {
      await expect(page.getByLabel("Review or reversal rationale")).toHaveCount(0);
      await page.getByRole("combobox", { name: "Attested source copy" }).selectOption("baseline-close");
      await page.getByRole("button", { name: "Freeze baseline" }).click();
      await expect.poll(() => writes.length).toBe(1);
      await expect(page.getByText("Frozen baseline", { exact: false }).first()).toBeVisible();
      await page.reload();
      await page.getByRole("combobox", { name: "Intervention", exact: true }).selectOption("fixture-action");
      await page.getByRole("combobox", { name: "Attested source copy" }).selectOption("observation-close");
      await page.getByRole("button", { name: "Record observation" }).click();
      await expect.poll(() => writes.length).toBe(2);
      expect(writes.map((write) => write.name)).toEqual(["pulse.freezeFinancialBaseline", "pulse.recordFinancialObservation"]);
      expect(writes.map((write) => write.input.version)).toEqual([0, 1]);
    } else {
      await expect(page.getByLabel("Attested source copy")).toHaveCount(0);
      await page.getByLabel("Review or reversal rationale").fill("Independent check");
      await page.getByRole("button", { name: "Review comparison" }).click();
      await expect.poll(() => writes.length).toBe(1);
      await page.getByLabel("Review or reversal rationale").fill("Reversal reason");
      await page.getByRole("button", { name: "Reverse review" }).click();
      await expect.poll(() => writes.length).toBe(2);
      expect(writes.map((write) => write.name)).toEqual(["pulse.verifyFinancialClaim", "pulse.reverseFinancialClaim"]);
      expect(writes.map((write) => write.input.version)).toEqual([2, 3]);
    }
  });
}
