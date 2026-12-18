import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PULSE_DEMO_PASSWORD } from "@workspace/database/pulse-demo-users";

// Requires a separately started app at localhost:3124 with disposable, seeded data.
// This flow authenticates through the sign-in page and changes real queue policies.
test.skip(
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  process.env.PULSE_OPERATING_MODEL_E2E !== "1",
  "Opt in to the disposable Pulse operating-model environment.",
);

const queueName = "Denial follow-up";
const accountName = "Meridian Healthcare";
const elapsedDayMs = 24 * 60 * 60 * 1_000;

async function signIn(page: Page, email: string) {
  const origin = `http://localhost:${process.env.EKARVO_TEST_PORT ?? 3124}`;
  const signedIn = await page.request.post(`${origin}/api/auth/sign-in/email`, {
    headers: { Origin: origin },
    data: { email, password: PULSE_DEMO_PASSWORD },
    timeout: 45_000,
  });
  expect(signedIn.status()).toBe(200);
  await page.goto(`${origin}/pulse`, {
    waitUntil: "domcontentloaded",
    timeout: 65_000,
  });
  await expect(page).toHaveURL(/\/pulse(?:\?|$)/);
}

function panel(page: Page, title: string) {
  return page.locator("section").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });
}

async function selectAccount(page: Page, label = accountName) {
  await page
    .getByRole("combobox", { name: /^Client account/ })
    .selectOption({ label });
}

async function selectQueue(page: Page) {
  const queue = page.getByRole("combobox", { name: /^Work queue/ });
  const queueId = await queue.selectOption({ label: queueName });
  await expect(page).toHaveURL(
    (url) => url.searchParams.get("queue") === queueId[0],
  );
  await expect(panel(page, "Effective queue policy")).toContainText(
    "Technical & Billing Denial Management",
  );
}

async function publish(
  page: Page,
  input: {
    scope: "archetype" | "queue";
    days: number | null;
    reason: string;
    effectiveAt?: string;
  },
) {
  const form = panel(page, "Publish a policy revision");
  await form
    .getByRole("combobox", { name: /^Policy scope/ })
    .selectOption(input.scope);
  await form
    .getByRole("combobox", { name: /^Service commitment/ })
    .selectOption(input.days === null ? "none" : "relative");
  if (input.days !== null) {
    await form
      .getByLabel("Turnaround duration", { exact: true })
      .fill(String(input.days));
    await form
      .getByRole("combobox", { name: /^Time unit/ })
      .selectOption("days");
  }
  await form
    .getByLabel("Effective time in UTC (blank for now)", { exact: true })
    .fill(input.effectiveAt ?? "");
  await form
    .getByLabel("Reason for change", { exact: true })
    .fill(input.reason);
  await form
    .getByRole("button", { name: "Review policy change", exact: true })
    .click();
  await expect(
    form.getByRole("region", { name: "Review policy change" }),
  ).toContainText(input.reason);
  await form
    .getByRole("button", { name: "Publish policy", exact: true })
    .click();
  await expect(
    panel(page, "Configuration history").getByRole("row", {
      name: new RegExp(input.reason),
    }),
  ).toBeVisible();
}

async function register(
  page: Page,
  input: {
    ref: string;
    units: number;
    priority: number;
    overrideDays?: number;
  },
) {
  const form = panel(page, "Register batch");
  await form.getByLabel("Batch reference", { exact: true }).fill(input.ref);
  await form
    .getByLabel("Units received", { exact: true })
    .fill(String(input.units));
  await form
    .getByLabel("Priority (0–100)", { exact: true })
    .fill(String(input.priority));
  const team = form.getByRole("combobox", { name: /^Delivery team/ });
  const teamValue = await team
    .locator("option:enabled")
    .first()
    .getAttribute("value");
  expect(
    teamValue,
    "Denial follow-up has an authorized delivery team",
  ).toBeTruthy();
  await team.selectOption(teamValue!);
  await form
    .getByRole("combobox", { name: /^Service commitment/ })
    .selectOption(input.overrideDays ? "relative" : "inherit");
  if (input.overrideDays) {
    await form
      .getByLabel("Turnaround duration", { exact: true })
      .fill(String(input.overrideDays));
    await form
      .getByRole("combobox", { name: /^Time unit/ })
      .selectOption("days");
  }
  await form
    .getByLabel("Intake reason or source", { exact: true })
    .fill("Seeded acceptance demonstration");
  await form
    .getByRole("button", { name: "Register batch", exact: true })
    .click();
  await expect(batchRow(page, input.ref)).toBeVisible();
}

function batchRow(page: Page, reference: string) {
  return panel(page, "Batch commitments")
    .getByRole("row")
    .filter({
      has: page.getByRole("cell", { name: reference, exact: true }),
    });
}

async function expectBatch(
  page: Page,
  reference: string,
  days: number,
  units: number,
) {
  const row = batchRow(page, reference);
  const cells = row.getByRole("cell");
  const deadline = await cells.nth(2).innerText();
  const arrivalInstant = await cells
    .nth(1)
    .locator("time")
    .getAttribute("datetime");
  const deadlineInstant = await cells
    .nth(2)
    .locator("time")
    .getAttribute("datetime");
  expect(Date.parse(deadlineInstant!) - Date.parse(arrivalInstant!)).toBe(
    days * elapsedDayMs,
  );
  await expect(cells.nth(4)).toHaveText(String(units));
  await expect(cells.nth(5)).toHaveText(String(units));
  return deadline;
}

async function screenshot(page: Page, name: string) {
  const path = test.info().outputPath(`${name}.png`);
  await page.screenshot({ path, fullPage: true });
  await test.info().attach(name, { path, contentType: "image/png" });
}

test("Meridian queue and batch commitments survive policy revisions and real sign-ins", async ({
  browser,
  page: leadership,
}) => {
  const run = randomUUID().slice(0, 8);
  const refs = {
    override: `Priority arrival ${run}`,
    inherited: `Standard arrival ${run}`,
    revised: `New-policy arrival ${run}`,
    noDefault: `Deadline-bearing arrival ${run}`,
  };

  await test.step("A COO publishes archetype and queue policy revisions", async () => {
    await signIn(leadership, "coo@pulse-demo.test");
    await leadership
      .getByRole("link", { name: "Operating model", exact: true })
      .click({ noWaitAfter: true });
    await expect(
      leadership.getByRole("heading", { name: "Operating model", exact: true }),
    ).toBeVisible();
    await selectAccount(leadership);
    await selectQueue(leadership);

    await publish(leadership, {
      scope: "archetype",
      days: 9,
      reason: `Archetype baseline ${run}`,
    });
    const current = panel(leadership, "Effective queue policy");
    // A prior run can already have published a queue policy; always prove
    // that this run's archetype revision itself persisted in the history.
    await expect(
      panel(leadership, "Configuration history").getByRole("row", {
        name: new RegExp(`Archetype baseline ${run}`),
      }),
    ).toContainText("Work archetype");

    await publish(leadership, {
      scope: "queue",
      days: 7,
      reason: `Queue baseline ${run}`,
    });
    await expect(current).toContainText("7 days");
    await expect(current).toContainText("Queue policy");
    await screenshot(leadership, "01-queue-policy-and-history");
  });

  const operations = await browser.newContext({
    locale: "en-US",
    timezoneId: "UTC",
  });
  try {
    const jordan = await operations.newPage();
    await test.step("Jordan registers separate four-day and inherited seven-day batches from Operations Desk", async () => {
      await signIn(jordan, "manager1@pulse-demo.test");
      await jordan
        .getByRole("button", { name: "Register batch", exact: true })
        .click({ noWaitAfter: true });
      await selectQueue(jordan);
      await expect(panel(jordan, "Effective queue policy")).toContainText(
        "7 days",
      );

      await register(jordan, {
        ref: refs.override,
        units: 500,
        priority: 90,
        overrideDays: 4,
      });
      await register(jordan, { ref: refs.inherited, units: 120, priority: 30 });
      const overrideDeadline = await expectBatch(jordan, refs.override, 4, 500);
      const inheritedDeadline = await expectBatch(
        jordan,
        refs.inherited,
        7,
        120,
      );
      expect(overrideDeadline).not.toBe(inheritedDeadline);

      const demand = panel(jordan, "Remaining batch demand by deadline");
      await expect(
        demand.getByRole("row", { name: new RegExp(overrideDeadline) }),
      ).toContainText("500");
      await expect(
        demand.getByRole("row", { name: new RegExp(inheritedDeadline) }),
      ).toContainText("120");
      await expect(panel(jordan, "Effective queue policy")).toContainText(
        "7 days",
      );
      await screenshot(jordan, "02-batch-commitments-and-demand");

      const preview = panel(jordan, "Qualified capacity preview");
      await preview
        .getByLabel("Window start in UTC")
        .fill(new Date(Date.now() - 60_000).toISOString().slice(0, 16));
      await preview
        .getByLabel("Window end in UTC")
        .fill(
          new Date(Date.now() + elapsedDayMs * 10).toISOString().slice(0, 16),
        );
      await preview
        .getByRole("button", { name: "Calculate capacity", exact: true })
        .click();
      await preview
        .getByRole("button", { name: "Check preview freshness", exact: true })
        .click();
      await expect(preview).toContainText(
        "The preview still matches the current inputs.",
      );
    });

    await test.step("A scheduled five-day policy only changes newly arrived work", async () => {
      // The browser date field accepts minute precision. Give the review and
      // pre-effective read time to complete before waiting for activation.
      const effectiveAtMs = Math.ceil((Date.now() + 40_000) / 60_000) * 60_000;
      const reason = `Prospective five-day policy ${run}`;
      await publish(leadership, {
        scope: "queue",
        days: 5,
        reason,
        effectiveAt: new Date(effectiveAtMs).toISOString().slice(0, 16),
      });
      await expect(
        panel(leadership, "Configuration history").getByRole("row", {
          name: new RegExp(reason),
        }),
      ).toContainText("Scheduled");
      await expect(panel(leadership, "Effective queue policy")).toContainText(
        "7 days",
      );
      await screenshot(leadership, "03-scheduled-policy-change");
      const preview = panel(jordan, "Qualified capacity preview");
      await preview
        .getByRole("button", { name: "Check preview freshness", exact: true })
        .click();
      await expect(preview).toContainText(
        "Inputs changed. Calculate a new preview.",
      );
      await screenshot(jordan, "06-stale-capacity-preview");

      await expect
        .poll(() => Date.now(), {
          timeout: Math.max(5_000, effectiveAtMs - Date.now() + 10_000),
          intervals: [1_000],
          message: "Wait for the real scheduled effective time",
        })
        .toBeGreaterThan(effectiveAtMs);
      await jordan.reload();
      await expect(panel(jordan, "Effective queue policy")).toContainText(
        "5 days",
      );
      await register(jordan, { ref: refs.revised, units: 80, priority: 50 });

      await expectBatch(jordan, refs.override, 4, 500);
      await expectBatch(jordan, refs.inherited, 7, 120);
      await expectBatch(jordan, refs.revised, 5, 80);
      await screenshot(jordan, "04-old-and-new-deadlines");
    });

    await test.step("A queue without a deadline accepts a batch with its own deadline", async () => {
      await publish(leadership, {
        scope: "queue",
        days: null,
        reason: `Explicit no deadline ${run}`,
      });
      await jordan.reload();
      await expect(panel(jordan, "Effective queue policy")).toContainText(
        "No deadline",
      );
      await register(jordan, {
        ref: refs.noDefault,
        units: 15,
        priority: 40,
        overrideDays: 4,
      });
      await expectBatch(jordan, refs.noDefault, 4, 15);
      await expect(panel(jordan, "Effective queue policy")).toContainText(
        "No deadline",
      );

      const inflowPath =
        new URL(jordan.url()).pathname + new URL(jordan.url()).search;
      const session = await browser.newContext({
        locale: "en-US",
        timezoneId: "UTC",
      });
      try {
        const reopened = await session.newPage();
        await signIn(reopened, "manager1@pulse-demo.test");
        await reopened.goto(inflowPath);
        await expectBatch(reopened, refs.override, 4, 500);
        await expectBatch(reopened, refs.inherited, 7, 120);
        await expectBatch(reopened, refs.revised, 5, 80);
        await expectBatch(reopened, refs.noDefault, 4, 15);
        await screenshot(reopened, "05-persisted-in-a-new-session");
      } finally {
        await session.close();
      }
    });

    await test.step("Jordan can inspect history while policy publication stays with account leadership", async () => {
      await jordan
        .getByRole("button", { name: "Commitment policies", exact: true })
        .click();
      await expect(panel(jordan, "Configuration history")).toContainText(
        `Queue baseline ${run}`,
      );
      await expect(panel(jordan, "Configuration history")).toContainText(
        `Prospective five-day policy ${run}`,
      );
      await expect(
        jordan.getByRole("button", { name: "Publish policy", exact: true }),
      ).toHaveCount(0);
      await leadership.reload();
      await expect(panel(leadership, "Configuration history")).toContainText(
        `Explicit no deadline ${run}`,
      );
    });
  } finally {
    await operations.close();
  }
});
