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
  test(`${duty}: financial close evidence`, async ({ page, context }) => {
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
    const writes: Array<Record<string, unknown>> = [];
    const output: Record<string, unknown> = {
      "pulse.bootstrap": { userId: user.id, platformAdmin: false, organizations: [{
        id: organizationId, name: "Browser BPO", isItAdmin: false, suspended: false,
        accounts: [{ id: accountId, name: account.name, role, duties: [duty], teamIds: [] }],
      }] },
      "organization.current": currentWorkspace,
      "notification.unreadCount": 0,
      "pulse.dashboard": d,
      "pulse.workspace.decisionLog": { receipts: [], leadership: false },
      "pulse.scenarios": [],
      "pulse.financialCloses": [],
      "pulse.financialCloseVersion": { version: 0 },
    };
    await page.route("**/api/trpc/**", async (route) => {
      const url = new URL(route.request().url());
      const names = decodeURIComponent(url.pathname.split("/api/trpc/")[1] || "").split(",");
      const requests = route.request().method() === "POST" ? route.request().postDataJSON() : JSON.parse(url.searchParams.get("input") || "{}");
      await route.fulfill({ json: names.map((name, index) => {
        if (name === "pulse.attestFinancialClose") {
          writes.push(requests[String(index)] ?? requests);
          return { result: { data: { id: "fixture-close", version: 1 } } };
        }
        return name in output ? { result: { data: output[name] } } : { error: { message: "Fixture unavailable", code: -32001, data: { code: "UNAUTHORIZED", httpStatus: 401 } } };
      }) });
    });
    await page.goto("/pulse?page=decision-history");
    await expect(page.getByText("Controller-copied source evidence. This does not verify or post data in an accounting system.")).toBeVisible({ timeout: 20000 });
    const submit = page.getByRole("button", { name: "Record attestation" });
    if (duty === "OUTCOME_REVIEWER") {
      await expect(submit).toHaveCount(0);
      expect(writes).toHaveLength(0);
      return;
    }
    await expect(submit).toBeDisabled();
    await page.getByLabel("Period start", { exact: true }).fill("2026-10-01");
    await page.getByLabel("Period end", { exact: true }).fill("2026-10-31");
    await page.getByLabel("Close time (your local time)").fill("2026-11-02T12:00");
    await page.getByLabel("Currency code (e.g. USD)").fill("USD");
    await page.getByLabel("Decimal places in the source currency").selectOption("2");
    await page.getByLabel("Close source reference").fill("fixture-journal");
    const invoice = page.getByRole("group", { name: "Source row 1" });
    const cost = page.getByRole("group", { name: "Source row 2" });
    for (const [row, id, source, amount] of [[invoice, "invoice-1", "inv-ref-1", "120.25"], [cost, "cost-1", "cost-ref-1", "20.00"]] as const) {
      await row.getByLabel("Source row ID").fill(id);
      await row.getByLabel("Row source reference").fill(source);
      await row.getByLabel("Posting date").fill("2026-10-15");
      await row.getByLabel("Amount in source currency").fill(amount);
    }
    await expect(invoice.getByRole("checkbox", { name: "I confirm this source row is posted" })).toBeVisible({ timeout: 5000 });
    await invoice.getByRole("checkbox", { name: "I confirm this source row is posted" }).check();
    await cost.getByRole("checkbox", { name: "I confirm this source row is posted" }).check();
    const confirmation = page.getByRole("checkbox", { name: /I attest that these copied source rows/ });
    await confirmation.check();
    await cost.getByLabel("Amount in source currency").fill("21.00");
    await expect(cost.getByRole("checkbox", { name: "I confirm this source row is posted" })).not.toBeChecked();
    await expect(confirmation).not.toBeChecked();
    await expect(submit).toBeDisabled();
    await cost.getByRole("checkbox", { name: "I confirm this source row is posted" }).check();
    await confirmation.check();
    await submit.click();
    await expect.poll(() => writes.length).toBe(1);
    await expect(page.getByText("Evidence copy recorded. It is not an accounting-system posting.")).toBeVisible({ timeout: 20000 });
    const write = writes[0] as { organizationId: string; accountId: string; version: number; evidence: { minorUnitExponent: number; rows: Array<{ amountMinor: number; sourceRef: string; status: string }> } };
    expect(write.organizationId).toBe(organizationId);
    expect(write.accountId).toBe(accountId);
    expect(write.version).toBe(0);
    expect(write.evidence.minorUnitExponent).toBe(2);
    expect(write.evidence.rows.map((row) => [row.sourceRef, row.amountMinor, row.status])).toEqual([["inv-ref-1", 12025, "POSTED"], ["cost-ref-1", 2100, "POSTED"]]);
    await expect(submit).toBeDisabled();
  });
}
