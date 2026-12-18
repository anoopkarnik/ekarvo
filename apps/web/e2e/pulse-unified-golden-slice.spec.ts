import "dotenv/config";
import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import db from "@workspace/database/client";
import { createManagedCredentials } from "@workspace/database/managed-credentials";
import { requireDisposablePulseDatabase } from "../lib/pulse/disposable-db";

test.skip(
  process.env.PULSE_LIVE_TESTS !== "1",
  "Explicit opt-in: runs connected Golden Vertical Slice against a disposable PostgreSQL DB.",
);

const PASSWORD = "GoldenSlicePassword1!";
const ORIGIN = `http://localhost:${process.env.EKARVO_TEST_PORT ?? 3016}`;

async function apiLogin(context: BrowserContext, email: string) {
  const signIn = () => context.request.post(`${ORIGIN}/api/auth/sign-in/email`, {
    data: { email, password: PASSWORD },
    headers: { Origin: ORIGIN },
    timeout: 45_000,
  });
  let response = await signIn();
  // A production build limits password sign-ins from one host to three per minute.
  // Honor that window for the separate browser sessions in this rehearsal.
  if (response.status() === 429) {
    const seconds = Number(response.headers()["retry-after"]);
    await new Promise(resolve => setTimeout(resolve, 1000 * (Number.isFinite(seconds) && seconds > 0 ? seconds + 1 : 61)));
    response = await signIn();
  }
  expect(response.status(), `Login ${email}`).toBe(200);
}

function panel(page: Page, title: string) {
  return page.locator("section").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });
}

test("Approved recovery through dispatch and QA, then separate historical outcome and close evidence", async ({
  browser,
}) => {
  requireDisposablePulseDatabase();

  const suffix = randomUUID().slice(0, 8);
  const orgId = `org-golden-e2e-${suffix}`;
  const accountId = `acct-golden-${suffix}`;
  const testStartMs = Date.now();
  const utcDay = (offsetDays: number) =>
    new Date(testStartMs + (offsetDays + 1) * 86_400_000).toISOString().slice(0, 10);
  const utcAt = (offsetDays: number, hhmm: string) =>
    new Date(`${utcDay(offsetDays)}T${hhmm}:00.000Z`);
  const operatingDate = utcDay(0);
  const shift4Start = new Date(
    Math.ceil((testStartMs + 98 * 3_600_000) / 60_000) * 60_000,
  );
  const shift4End = new Date(shift4Start.getTime() + 50 * 3_600_000);
  const createdUserIds: string[] = [];

  const emails = {
    it: `it-${suffix}@golden.test`,
    coo: `coo-${suffix}@golden.test`,
    jordan: `jordan-${suffix}@golden.test`,
    dev: `dev-${suffix}@golden.test`,
    asha: `asha-${suffix}@golden.test`,
    reviewer: `reviewer-${suffix}@golden.test`,
    controller: `controller-${suffix}@golden.test`,
  };

  let queueAId = "";
  let donorQueueId = "";
  let teamAId = "";
  let teamDonorId = "";
  let donorWorkerId = "";
  let recipientWorkerId = "";
  let leadId = "";

  const contexts: BrowserContext[] = [];
  const openContext = async (email: string) => {
    const ctx = await browser.newContext({
      locale: "en-US",
      timezoneId: "UTC",
    });
    contexts.push(ctx);
    await apiLogin(ctx, email);
    return ctx;
  };

  try {
    await db.organization.create({
      data: {
        id: orgId,
        name: `Golden Slice BPO ${suffix}`,
        slug: `golden-bpo-${suffix}`,
        bpo: { create: { timezone: "UTC", seeded: false, demoRun: 0 } },
      },
    });
    await db.clientAccount.create({
      data: {
        id: accountId,
        organizationId: orgId,
        code: `GLD-${suffix}`,
        name: `Golden Client ${suffix}`,
        vertical: "FINANCE_ACCOUNTING",
      },
    });
    const proc = await db.pulseProcess.create({
      data: {
        organizationId: orgId,
        accountId,
        externalId: `proc-${suffix}`,
        name: "Claims Reconciliation",
      },
    });
    const teamA = await db.pulseTeam.create({
      data: {
        organizationId: orgId,
        accountId,
        processId: proc.id,
        externalId: `team-a-${suffix}`,
        name: "Team Alpha",
      },
    });
    const teamDonor = await db.pulseTeam.create({
      data: {
        organizationId: orgId,
        accountId,
        processId: proc.id,
        externalId: `team-d-${suffix}`,
        name: "Team Donor",
      },
    });
    teamAId = teamA.id;
    teamDonorId = teamDonor.id;

    const queueA = await db.pulseWorkType.create({
      data: {
        organizationId: orgId,
        accountId,
        processId: proc.id,
        externalId: `queue-a-${suffix}`,
        name: `Queue A ${suffix}`,
        standardMinutes: 6, // 10 u/hr
        slaHours: 240,
        requiredSkill: "claims-l2",
        archetype: "claims-processing",
      },
    });
    const donorQ = await db.pulseWorkType.create({
      data: {
        organizationId: orgId,
        accountId,
        processId: proc.id,
        externalId: `donor-q-${suffix}`,
        name: `Donor Q ${suffix}`,
        standardMinutes: 6, // 10 u/hr
        slaHours: 168,
        archetype: "claims-support",
      },
    });
    queueAId = queueA.id;
    donorQueueId = donorQ.id;

    await db.pulseQueueTeam.createMany({
      data: [
        { organizationId: orgId, accountId, workTypeId: queueAId, teamId: teamAId },
        { organizationId: orgId, accountId, workTypeId: donorQueueId, teamId: teamDonorId },
      ],
    });

    const wA = await db.pulseWorker.create({
      data: {
        organizationId: orgId,
        accountId,
        teamId: teamAId,
        externalId: `w-a-${suffix}`,
        name: "Priya Recipient",
        hourlyRate: 25,
        active: true,
        fte: 1,
      },
    });
    const wD = await db.pulseWorker.create({
      data: {
        organizationId: orgId,
        accountId,
        teamId: teamDonorId,
        externalId: `w-d-${suffix}`,
        name: "Asha Golden",
        hourlyRate: 25,
        active: true,
        fte: 1,
      },
    });
    recipientWorkerId = wA.id;
    donorWorkerId = wD.id;

    const createUser = async (email: string, label: string) => {
      const user = await db.$transaction((tx) =>
        createManagedCredentials(tx, {
          name: label,
          email,
          password: PASSWORD,
        }),
      );
      createdUserIds.push(user.id);
      return user;
    };

    const uIt = await createUser(emails.it, "IT Admin");
    const uCoo = await createUser(emails.coo, "Leadership Base");
    const uJordan = await createUser(emails.jordan, "Jordan Lead");
    const uDev = await createUser(emails.dev, "Dev Senior");
    const uAsha = await createUser(emails.asha, "Asha Operator");
    const uReviewer = await createUser(emails.reviewer, "Independent Reviewer");
    const uController = await createUser(emails.controller, "Finance Controller");
    leadId = uDev.id;

    const mIt = await db.member.create({
      data: { organizationId: orgId, userId: uIt.id, role: "member" },
    });
    await db.bpoAdminGrant.create({
      data: { organizationId: orgId, memberId: mIt.id },
    });

    const addStaffGrant = async (
      userId: string,
      grants: {
        accountId: string;
        role: "COO_EXECUTIVE" | "OPS_MANAGER" | "TEAM_LEAD" | "OPERATOR";
        teamIds: string[];
        workerId?: string;
        duties?: ("FINANCE_CONTROLLER" | "OUTCOME_REVIEWER")[];
      }[],
    ) => {
      const m = await db.member.create({
        data: { organizationId: orgId, userId, role: "member" },
      });
      for (const g of grants) {
        const duties = g.duties ?? [];
        await db.pulseAccountGrant.create({
          data: {
            memberId: m.id,
            organizationId: orgId,
            accountId: g.accountId,
            role: g.role,
            duties,
            ...(g.workerId ? { workerId: g.workerId } : {}),
            teams: { create: g.teamIds.map((teamId) => ({ teamId })) },
            ...(g.role === "COO_EXECUTIVE" && duties.length
              ? {
                  dutyGrants: {
                    create: duties.map((duty) => ({
                      organizationId: orgId,
                      accountId: g.accountId,
                      duty,
                      grantedBy: uIt.id,
                      reason: "Golden slice normalized grant setup",
                    })),
                  },
                }
              : {}),
          },
        });
      }
    };

    await addStaffGrant(uCoo.id, [
      { accountId, role: "COO_EXECUTIVE", teamIds: [], duties: [] },
    ]);
    await addStaffGrant(uJordan.id, [
      { accountId, role: "OPS_MANAGER", teamIds: [] },
    ]);
    await addStaffGrant(uDev.id, [
      { accountId, role: "TEAM_LEAD", teamIds: [teamAId, teamDonorId] },
    ]);
    await addStaffGrant(uAsha.id, [
      { accountId, role: "OPERATOR", teamIds: [], workerId: donorWorkerId },
    ]);
    await addStaffGrant(uReviewer.id, [
      {
        accountId,
        role: "COO_EXECUTIVE",
        teamIds: [],
        duties: ["OUTCOME_REVIEWER"],
      },
    ]);
    await addStaffGrant(uController.id, [
      {
        accountId,
        role: "COO_EXECUTIVE",
        teamIds: [],
        duties: ["FINANCE_CONTROLLER"],
      },
    ]);

    // Ensure certification and qualified capacity geometry:
    // Urgent (2026-11-09 09:00 -> 2026-11-13 09:00): Queue A has 40h (400u), Donor has 25h (250u vs 100u demand = 150u spare)
    // Standard (up to 2026-11-16 09:00): Queue A has +50h in days 5-7 -> 900u total before transfer;
    // moving 10h (09:00-19:00 on 2026-11-09) adds 100u -> urgent 500 -> 0 shortfall, donor 150 -> 50 headroom,
    // standard 1300 total demand - (900 + 100) = 300 residual standard shortfall.
    const dayShiftStart = utcAt(0, "09:00");
    const dayShiftEnd = utcAt(0, "19:00"); // 10h donor transfer block
    await db.pulseFrontlineEntry.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          operatingDate,
          kind: "SHIFT",
          status: "PUBLISHED",
          teamId: teamDonorId,
          workerId: donorWorkerId,
          workTypeId: donorQueueId,
          subject: donorQ.name,
          startsAt: dayShiftStart,
          endsAt: dayShiftEnd,
          details: {},
        },
        // Additional donor shift hours before 4d urgent deadline so donor capacity = 250u (10h + 15h = 25h * 10 = 250u)
        {
          organizationId: orgId,
          accountId,
          operatingDate: utcDay(1),
          kind: "SHIFT",
          status: "PUBLISHED",
          teamId: teamDonorId,
          workerId: donorWorkerId,
          workTypeId: donorQueueId,
          subject: donorQ.name,
          startsAt: utcAt(1, "09:00"),
          endsAt: utcAt(2, "00:00"), // 15h = 150u
          details: {},
        },
        // Queue A shifts: 40h (400u) before 4d urgent deadline + 50h (500u) in days 4..6 (after 4d urgent, before 7d standard)
        {
          organizationId: orgId,
          accountId,
          operatingDate,
          kind: "SHIFT",
          status: "PUBLISHED",
          teamId: teamAId,
          workerId: recipientWorkerId,
          workTypeId: queueAId,
          subject: queueA.name,
          startsAt: utcAt(0, "09:00"),
          endsAt: utcAt(2, "01:00"), // 40h = 400u
          details: {},
        },
        {
          organizationId: orgId,
          accountId,
          operatingDate: shift4Start.toISOString().slice(0, 10),
          kind: "SHIFT",
          status: "PUBLISHED",
          teamId: teamAId,
          workerId: recipientWorkerId,
          workTypeId: queueAId,
          subject: queueA.name,
          startsAt: shift4Start,
          endsAt: shift4End, // 50h = 500u strictly between urgent (96h) and standard (168h)
          details: {},
        },
      ],
    });
    await db.pulseRecord.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          teamId: teamDonorId,
          workerId: donorWorkerId,
          kind: "CERTIFICATION",
          source: "golden-e2e",
          externalId: `cert-donor-${suffix}`,
          occurredAt: utcAt(-1, "00:00"),
          payload: {
            skill: "claims-l2",
            proficiency: 3,
            validUntil: "2028-01-01T00:00:00Z",
          },
          fingerprint: `cert-d-${suffix}`,
        },
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: recipientWorkerId,
          kind: "CERTIFICATION",
          source: "golden-e2e",
          externalId: `cert-rec-${suffix}`,
          occurredAt: utcAt(-1, "00:00"),
          payload: {
            skill: "claims-l2",
            proficiency: 3,
            validUntil: "2028-01-01T00:00:00Z",
          },
          fingerprint: `cert-a-${suffix}`,
        },
      ],
    });

    // 1. IT Admin checks reconciliation table + COO configures Operating Model 7d default
    await test.step("1. IT Admin governance view & COO 7d policy revision", async () => {
      const itCtx = await openContext(emails.it);
      const itPage = await itCtx.newPage();
      await itPage.goto("/pulse/admin");
      await expect(
        panel(itPage, "Duty governance & legacy reconciliation"),
      ).toContainText(emails.coo);
      await expect(
        panel(itPage, "Duty governance & legacy reconciliation"),
      ).toContainText("Explicit duty active");

      const cooCtx = await openContext(emails.coo);
      const cooPage = await cooCtx.newPage();
      await cooPage.goto(
        `/pulse?page=operating-model&account=${encodeURIComponent(accountId)}&queue=${encodeURIComponent(queueAId)}`,
      );
      const policyForm = panel(cooPage, "Publish a policy revision");
      await policyForm
        .getByRole("combobox", { name: /^Policy scope/ })
        .selectOption("queue");
      await policyForm
        .getByRole("combobox", { name: /^Service commitment/ })
        .selectOption("relative");
      await policyForm.getByLabel("Turnaround duration", { exact: true }).fill("7");
      await policyForm.getByRole("combobox", { name: /^Time unit/ }).selectOption("days");
      await policyForm
        .getByLabel("Reason for change", { exact: true })
        .fill("Golden 7d queue default");
      await policyForm.getByRole("button", { name: "Review policy change", exact: true }).click();
      await policyForm.getByRole("button", { name: "Publish policy", exact: true }).click();
      await expect(panel(cooPage, "Effective queue policy")).toContainText("7 days");
      await cooCtx.close();
      await itCtx.close();
    });

    // 2. Jordan registers 500u urgent (4d override) + 800u standard (inherited 7d) + 100u donor demand
    const jordanCtx = await openContext(emails.jordan);
    const jordanPage = await jordanCtx.newPage();
    await test.step("2. Jordan registers urgent 4d, standard 7d, and donor batches", async () => {
      await jordanPage.goto(
        `/pulse?page=operating-model&account=${encodeURIComponent(accountId)}&queue=${encodeURIComponent(queueAId)}`,
      );
      await jordanPage.getByRole("button", { name: "Batch inflow", exact: true }).click();
      const regForm = panel(jordanPage, "Register batch");
      // Register two lots at one explicit cutoff. Relative deadlines would
      // differ by the time taken to complete the second form.
      const urgentCutoff = new Date(testStartMs + 96 * 3_600_000).toISOString().slice(0, 16);
      for (const units of [400, 100]) {
        await regForm.getByLabel("Batch reference", { exact: true }).fill(`URG-${units}-${suffix}`);
        await regForm.getByLabel("Units received", { exact: true }).fill(String(units));
        await regForm.getByLabel("Priority (0–100)", { exact: true }).fill("90");
        await regForm.getByRole("combobox", { name: /^Service commitment/ }).selectOption("absolute");
        await regForm.locator('input[name="dueAt"]').fill(urgentCutoff);
        await regForm.getByLabel("Intake reason or source", { exact: true }).fill("Golden urgent");
        await regForm.getByRole("button", { name: "Register batch", exact: true }).click();
        await expect(panel(jordanPage, "Batch commitments")).toContainText(`URG-${units}-${suffix}`);
      }

      await regForm.getByLabel("Batch reference", { exact: true }).fill(`STD-800-${suffix}`);
      await regForm.getByLabel("Units received", { exact: true }).fill("800");
      await regForm.getByLabel("Priority (0–100)", { exact: true }).fill("50");
      await regForm.getByRole("combobox", { name: /^Service commitment/ }).selectOption("inherit");
      await regForm.getByLabel("Intake reason or source", { exact: true }).fill("Golden standard");
      await regForm.getByRole("button", { name: "Register batch", exact: true }).click();
      await expect(panel(jordanPage, "Batch commitments")).toContainText(`STD-800-${suffix}`);

      // Register 100u urgent donor queue demand so donor spare = 250 - 100 = 150u
      await jordanPage.getByRole("combobox", { name: /^Work queue/ }).selectOption(donorQueueId);
      await regForm.getByLabel("Batch reference", { exact: true }).fill(`DON-100-${suffix}`);
      await regForm.getByLabel("Units received", { exact: true }).fill("100");
      await regForm.getByLabel("Priority (0–100)", { exact: true }).fill("40");
      await regForm.getByRole("combobox", { name: /^Service commitment/ }).selectOption("relative");
      await regForm.getByLabel("Turnaround duration", { exact: true }).fill("4");
      await regForm.getByRole("combobox", { name: /^Time unit/ }).selectOption("days");
      await regForm.getByLabel("Intake reason or source", { exact: true }).fill("Donor baseline demand");
      await regForm.getByRole("button", { name: "Register batch", exact: true }).click();
      await expect(panel(jordanPage, "Batch commitments")).toContainText(`DON-100-${suffix}`);
    });

    // 3–6. Jordan simulates 10h @ 10 u/hr transfer on Capacity planning, checks residual 300u alert, approves
    await jordanPage.goto(
      `/pulse?page=capacity-planning&account=${encodeURIComponent(accountId)}&date=${operatingDate}&queue=${encodeURIComponent(queueAId)}`,
    );
    await jordanPage.getByLabel("Move start", { exact: true }).fill("09:00");
    await jordanPage.getByLabel("Move end", { exact: true }).fill("19:00");
    await jordanPage.getByLabel("Minimum donor coverage · people", { exact: true }).fill("0");

    await expect(jordanPage.getByText(/Recommended: Asha Golden/)).toBeVisible();
    await expect(
      jordanPage.getByText(
        "Before: 400 u · Recovered: 100 u · Residual queue risk: 300 u · Donor consumed: 100 u · Donor headroom: 50 u · New donor exposure: 0 u",
      ),
    ).toBeVisible();
    await expect(
      jordanPage.getByRole("alert").filter({
        hasText:
          "Urgent deadline resolves, but later recipient commitments still carry 300 uncovered units of SLA exposure.",
      }),
    ).toBeVisible();
    await expect(
      jordanPage.getByText(/Projected impact only — realized operational recovery/),
    ).toBeVisible();

    await jordanPage.getByRole("button", { name: "Approve transfer" }).click();
    await expect(
      jordanPage.getByRole("status").filter({ hasText: /saved/i }),
    ).toBeVisible();

    await jordanPage.reload();
    await jordanPage.getByText(`Asha Golden · ${donorQ.name} → ${queueA.name}`).click();
    await jordanPage.getByRole("button", { name: "Open receipt" }).click();
    await expect(jordanPage).toHaveURL(/receipt=/);
    const receiptUrl = jordanPage.url();
    await expect(jordanPage.getByText("Expected uncovered units:", { exact: false })).toBeVisible();

    await jordanCtx.close();

    // 7. Dev (team-day-board) and Asha (my-day) observe the approved transfer in distinct sessions
    const devCtx = await openContext(emails.dev);
    const devPage = await devCtx.newPage();
    await devPage.goto(
      `/pulse?page=team-day-board&account=${encodeURIComponent(accountId)}&date=${operatingDate}`,
    );
    await expect(
      devPage.getByText(`Asha Golden · ${donorQ.name} → ${queueA.name}`),
    ).toBeVisible();

    const ashaCtx = await openContext(emails.asha);
    const ashaPage = await ashaCtx.newPage();
    await ashaPage.goto(
      `/pulse?page=my-day&account=${encodeURIComponent(accountId)}&date=${operatingDate}`,
    );
    await expect(
      ashaPage.getByText(`Asha Golden · ${donorQ.name} → ${queueA.name}`),
    ).toBeVisible();

    // Dispatch the approved 100 units, without inserting new demand or changing team grants.
    const subject = `URG-100-${suffix}`;
    const batchWhere = { organizationId: orgId, accountId, kind: "WORK", subject };
    const lot = await db.pulseFrontlineEntry.findFirstOrThrow({ where: batchWhere });
    const outOfWindow = await devCtx.request.post("/api/trpc/pulse.frontline.change", {
      data: {
        organizationId: orgId, accountId, operatingDate, requestId: randomUUID(),
        action: "assign", entryId: lot.id, revision: lot.revision,
        workerId: donorWorkerId, from: "08:30", through: "10:00",
      },
    });
    expect(outOfWindow.status()).toBe(403);
    const openAction = async (page: Page, label: string) => {
      const row = page.locator("tr").filter({ hasText: subject });
      const form = row.locator("details").filter({ hasText: label });
      await form.locator("summary").click();
      return form;
    };
    const visit = (page: Page, name: string) =>
      page.goto(`/pulse?page=${name}&account=${encodeURIComponent(accountId)}&date=${operatingDate}`);
    await visit(devPage, "work-coaching");
    const dispatch = await openAction(devPage, "Assign work");
    await dispatch.locator("select[name=workerId]").selectOption(donorWorkerId);
    await dispatch.locator("input[name=from]").fill("09:00");
    await dispatch.locator("input[name=through]").fill("19:00");
    await dispatch.getByRole("button", { name: "Assign work" }).click();
    await expect(devPage.locator("tr").filter({ hasText: subject })).toContainText("Assigned");
    await visit(ashaPage, "assigned-work");
    const start = await openAction(ashaPage, "Start work");
    await start.getByRole("button", { name: "Start work" }).click();
    const finish = await openAction(ashaPage, "Submit for QA");
    await finish.locator("textarea[name=note]").fill("Reconciled the transferred 100 claims.");
    await finish.getByRole("button", { name: "Submit for QA" }).click();
    await expect(ashaPage.locator("tr").filter({ hasText: subject })).toContainText("Awaiting QA");
    await visit(devPage, "qa-desk");
    const review = await openAction(devPage, "Pass review");
    await review.getByRole("button", { name: "Pass review" }).click();
    await expect.poll(async () => (await db.pulseFrontlineEntry.findUniqueOrThrow({
      where: { id: lot.id },
    })).status).toBe("CLOSED");
    const closed = await db.pulseFrontlineEntry.findUniqueOrThrow({ where: { id: lot.id } });
    const sourceBlockId = new URL(receiptUrl).searchParams.get("receipt");
    expect(sourceBlockId).toBeTruthy();
    expect(closed).toMatchObject({
      workerId: donorWorkerId, teamId: teamAId, dueAt: lot.dueAt,
      details: { units: 100, remaining: 0, completedBy: uAsha.id, transferId: sourceBlockId },
    });
    expect(await db.pulseFrontlineEntry.count({ where: batchWhere })).toBe(1);
    const events = await db.pulseRecord.findMany({
      where: {
        organizationId: orgId, accountId, kind: "WORK_EVENT", workerId: donorWorkerId,
        externalId: { startsWith: `${lot.id}:` },
      },
      orderBy: { externalId: "asc" },
    });
    expect(events.map(({ payload }) => payload)).toMatchObject(
      ["ASSIGNED", "STARTED", "COMPLETED"].map(event => ({ event, transferId: sourceBlockId })),
    );

    await ashaCtx.close();
    await devCtx.close();

    // 8. Seed completed closed intervention + frozen pre-start baseline + post-window actuals
    const scenarioName = `Golden Vertical Scenario ${suffix}`;
    const baseline = {
      backlog: 100,
      capacityHours: 40,
      evidence: {
        start: "2024-12-01T00:00:00.000Z",
        end: "2024-12-31T23:59:59.000Z",
        rawRecords: 1,
        calculatorVersion: "pulse-raw-v1",
      },
    };
    const scenario = await db.pulseScenario.create({
      data: {
        organizationId: orgId,
        accountId,
        creatorId: uJordan.id,
        name: scenarioName,
        workflow: "SERVICE_RECOVERY",
        teamIds: [teamAId],
        demoRun: 0,
        calculatorVersion: "pulse-raw-v1",
        accountRevision: 1,
        start: new Date("2025-01-01T00:00:00.000Z"),
        end: new Date("2025-01-07T23:59:59.000Z"),
        createdAt: new Date("2025-01-01T00:00:00.000Z"),
        parameters: {},
        baseline,
        result: { projectedBacklog: 0, capacityHours: 50, finance: { netImpact: 3500 } },
      },
    });
    const action = await db.pulseIntervention.create({
      data: {
        organizationId: orgId,
        accountId,
        scenarioId: scenario.id,
        ownerId: leadId,
        status: "COMPLETED",
        start: new Date("2025-01-02T00:00:00.000Z"),
        end: new Date("2025-01-08T00:00:00.000Z"),
      },
    });
    await db.pulseAuditEvent.create({
      data: {
        organizationId: orgId,
        accountId,
        actorId: uJordan.id,
        action: "APPROVED",
        entityId: action.id,
        detail: {},
      },
    });
    await db.pulseRecord.createMany({
      data: [
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: donorWorkerId,
          kind: "WORK_ITEM",
          source: "golden-actual",
          externalId: `wi-actual-${suffix}`,
          occurredAt: new Date("2025-01-04T12:00:00.000Z"),
          payload: {
            arrivedAt: "2025-01-04T08:00:00.000Z",
            completedAt: "2025-01-04T12:00:00.000Z",
            dueAt: "2025-01-06T00:00:00.000Z",
            workTypeId: queueAId,
          },
          fingerprint: `wi-actual-${suffix}`,
        },
        {
          organizationId: orgId,
          accountId,
          teamId: teamAId,
          workerId: donorWorkerId,
          kind: "TIME_ENTRY",
          source: "golden-actual",
          externalId: `te-actual-${suffix}`,
          occurredAt: new Date("2025-01-04T18:00:00.000Z"),
          payload: { hours: 10, category: "PRODUCTIVE" },
          fingerprint: `te-actual-${suffix}`,
        },
      ],
    });

    // 9. Unauthorized non-duty COO cannot verify outcome; authorized Reviewer verifies in UI & persists
    const cooReviewCtx = await openContext(emails.coo);
    const cooPage = await cooReviewCtx.newPage();
    await cooPage.goto(
      `/pulse?page=decision-history&account=${encodeURIComponent(accountId)}`,
    );
    await cooPage.getByRole("button", { name: new RegExp(scenarioName) }).click();
    await expect(cooPage.getByRole("button", { name: "Verify outcome" })).toHaveCount(0);
    await expect(cooPage.getByRole("button", { name: "Record attestation" })).toHaveCount(0);
    await cooReviewCtx.close();

    const reviewerCtx = await openContext(emails.reviewer);
    const reviewerPage = await reviewerCtx.newPage();
    await reviewerPage.goto(
      `/pulse?page=decision-history&account=${encodeURIComponent(accountId)}`,
    );
    await reviewerPage.getByRole("button", { name: new RegExp(scenarioName) }).click();
    await expect(reviewerPage.getByText(/Assured benefit: unavailable/)).toBeVisible();
    await reviewerPage
      .getByLabel("Review rationale")
      .fill("Independent evidence verifies urgent recovery without automatic financial benefit.");
    await reviewerPage.getByRole("button", { name: "Verify outcome" }).click();
    await expect(
      reviewerPage.getByRole("button", { name: new RegExp(scenarioName) }),
    ).toContainText("verified");
    await reviewerPage.reload();
    await expect(
      reviewerPage.getByRole("button", { name: new RegExp(scenarioName) }),
    ).toContainText("verified");

    await reviewerCtx.close();

    // 10. Controller records financial close via FinancialClosePanel in browser & reloads
    const controllerCtx = await openContext(emails.controller);
    const controllerPage = await controllerCtx.newPage();
    await controllerPage.goto(
      `/pulse?page=decision-history&account=${encodeURIComponent(accountId)}`,
    );
    const closeSubmit = controllerPage.getByRole("button", { name: "Record attestation" });
    await expect(closeSubmit).toBeDisabled();
    await controllerPage.getByLabel("Period start", { exact: true }).fill("2025-01-02");
    await controllerPage.getByLabel("Period end", { exact: true }).fill("2025-01-08");
    await controllerPage.getByLabel("Close time (your local time)").fill("2025-01-10T12:00");
    await controllerPage.getByLabel("Currency code (e.g. USD)").fill("USD");
    await controllerPage.getByLabel("Decimal places in the source currency").selectOption("2");
    await controllerPage.getByLabel("Close source reference").fill(`golden-erp-${suffix}`);
    const row1 = controllerPage.getByRole("group", { name: "Source row 1" });
    const row2 = controllerPage.getByRole("group", { name: "Source row 2" });
    await row1.getByLabel("Source row ID").fill(`inv-${suffix}`);
    await row1.getByLabel("Row source reference").fill(`inv-ref-${suffix}`);
    await row1.getByLabel("Posting date").fill("2025-01-05");
    await row1.getByLabel("Amount in source currency").fill("120.00");
    await row2.getByLabel("Source row ID").fill(`cost-${suffix}`);
    await row2.getByLabel("Row source reference").fill(`cost-ref-${suffix}`);
    await row2.getByLabel("Posting date").fill("2025-01-05");
    await row2.getByLabel("Amount in source currency").fill("40.00");
    await row1.getByRole("checkbox", { name: "I confirm this source row is posted" }).check();
    await row2.getByRole("checkbox", { name: "I confirm this source row is posted" }).check();
    await controllerPage
      .getByRole("checkbox", { name: /I attest that these copied source rows/ })
      .check();
    await closeSubmit.click();
    await expect(
      controllerPage.getByText("Evidence copy recorded. It is not an accounting-system posting."),
    ).toBeVisible();
    await controllerPage.reload();
    await expect(controllerPage.getByText(`golden-erp-${suffix}`)).toBeVisible();

    await controllerCtx.close();

    // 11. Reopen original receipt in fresh Jordan context & verify baseline preserved
    const reopenCtx = await openContext(emails.jordan);
    const reopenPage = await reopenCtx.newPage();
    await reopenPage.goto(receiptUrl);
    await expect(reopenPage.getByText("Expected uncovered units:", { exact: false })).toBeVisible();
    const persistedScenario = await db.pulseScenario.findUniqueOrThrow({
      where: { id: scenario.id },
    });
    expect(persistedScenario.baseline).toEqual(baseline);
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
    await db.organization.deleteMany({ where: { id: orgId } });
    if (createdUserIds.length) {
      await db.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await db.$disconnect();
  }
});
