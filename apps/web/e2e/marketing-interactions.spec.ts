import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.setTimeout(90000);

function trackRequiredAssetFailures(page: Page, baseURL: string) {
  const origin = new URL(baseURL).origin;
  const failures: string[] = [];
  page.on("response", (r) => {
    if (
      new URL(r.url()).origin === origin &&
      r.status() >= 400 &&
      ["stylesheet", "script", "image", "font"].includes(
        r.request().resourceType(),
      )
    )
      failures.push(r.url());
  });
  return failures;
}

test("Required asset failures follow the configured origin on another port", async ({
  page,
}) => {
  const origin = "http://127.0.0.1:4187";
  const failedAssets = trackRequiredAssetFailures(page, origin);
  await page.route("**/*", (route) =>
    route.fulfill({
      status: route.request().resourceType() === "document" ? 200 : 503,
      contentType:
        route.request().resourceType() === "document"
          ? "text/html"
          : "image/png",
      body:
        route.request().resourceType() === "document"
          ? `<img src="${origin}/required.png"><img src="http://127.0.0.1:4188/foreign.png?source=${origin}">`
          : "Unavailable",
    }),
  );
  await page.goto(origin);
  expect(failedAssets).toEqual([`${origin}/required.png`]);
});

test("Products exposes both product destinations and interactive Pulse, Drive, conversation and outcome chapters", async ({ page }) => {
  await page.goto("/landing/products");
  const hero = page.locator(".ek-hero-stage");
  await expect(hero.getByRole("link", { name: "Explore Ekarvo Pulse" })).toHaveAttribute("href", "/landing/products/operations-os");
  await expect(hero.getByRole("link", { name: "Explore Ekarvo Drive" })).toHaveAttribute("href", "/landing/products/autonomous-execution");
  await expect(page.locator("main").getByRole("link", { name: "Request a private demo" }).first()).toBeVisible();

  // P1.2: Controlled two-product exhibition switching
  await page.getByRole("tab", { name: "Ekarvo Drive" }).click();
  await expect(page.getByText("Put enterprise expertise to work.")).toBeVisible();
  await page.getByRole("tab", { name: "Ekarvo Pulse" }).click();
  await expect(page.getByText("See the whole operation.")).toBeVisible();

  // P1.3: Execution breadth scenario selector
  await page.getByRole("button", { name: "Reconcile an invoice" }).click();
  await expect(page.getByText("Voucher #INV-912")).toBeVisible();

  // P1.4: Conversation workspace proposal staging
  await page.getByRole("button", { name: "Stage proposal" }).click();
  await expect(page.getByRole("button", { name: "Staged for approval" })).toBeVisible();
});

test("Products has both paths without JavaScript at mobile width", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/landing/products");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Scale delivery/);
    await expect(page.getByRole("link", { name: "Explore Ekarvo Pulse" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore Ekarvo Drive" })).toBeVisible();
    await expect(page.getByText("Two products. One connected operation.")).toBeVisible();
  } finally { await context.close(); }
});

test("Approach models two outcomes from the same cost reduction", async ({ page }) => {
  await page.goto("/landing/approach#contract-example");
  const exhibit = page.locator(".ed-econ");
  await expect(exhibit.getByText("−40%", { exact: true })).toBeVisible();
  await exhibit.getByRole("button", { name: "Fixed revenue" }).press("Enter");
  await expect(exhibit.getByText("+40%", { exact: true })).toBeVisible();
  await expect(exhibit.getByText("100 revenue · 65 cost · 35 contribution")).toBeVisible();
});

test("Platform switches emphasis across Operations, Execution and Governance modes", async ({ page }) => {
  await page.goto("/landing/platform");
  const modes = page.getByRole("group", { name: "Explore platform mode" });
  for (const [mode, count] of [["Operations", 6], ["Execution", 11], ["Governance", 8]] as const) {
    const button = modes.getByRole("button", { name: mode });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-highlight="true"]')).toHaveCount(count);
  }
});

test("Combined demo direct hash entries and hero anchor navigation", async ({
  page,
  baseURL,
}) => {
  const route = "/landing/demo";
  const failures: string[] = [];
  page.on("pageerror", (e) => failures.push(e.message));
  const failedAssets = trackRequiredAssetFailures(page, baseURL!);
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const hash of ["operations", "execution"]) {
      const started = Date.now();
      await page.goto("about:blank");
      const response = await page.goto(`${route}#${hash}`);
      expect(response!.status()).toBe(200);
      expect(response!.request().redirectedFrom()).toBeNull();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "Test a decision and inspect its evidence.",
      );
      await expect(page).toHaveTitle("Interactive product demos — Ekarvo");
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${route}$`),
      );
      await expect(page.locator(`#${hash}`)).toBeInViewport();
      const top = (await page.locator(`#${hash}`).boundingBox())!.y;
      const headerBottom =
        (await page.getByRole("banner").boundingBox())!.y +
        (await page.getByRole("banner").boundingBox())!.height;
      expect(top).toBeGreaterThanOrEqual(headerBottom);
      console.log("Direct hash heading ms", width, hash, Date.now() - started);
    }
  }
  await page.goto(route);
  for (const [name, hash] of [
    ["Ekarvo Pulse", "operations"],
    ["Ekarvo Drive", "execution"],
  ]) {
    const link = page
      .locator(".page-hero")
      .getByRole("link", { name, exact: true });
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`#${hash}$`));
    await expect(page.locator(`#${hash}`)).toBeInViewport();
  }
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  console.log(
    "Navigation timings",
    await page.evaluate(() => {
      const n = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      return {
        domContentLoadedMs: n.domContentLoadedEventEnd,
        responseMs: n.responseEnd,
      };
    }),
  );
  expect([...failures, ...failedAssets]).toEqual([]);
});

test("Mobile Operations terminal preserves the source heading and badge wrap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/landing/demo#operations");
  const demo = page.locator("#operations .demo-shell");
  await demo.getByRole("button", { name: "Compare scenarios" }).click();
  await demo.getByRole("button", { name: "Approve simulated plan" }).click();
  await expect(demo.getByText("Awaiting measurement")).toHaveCSS(
    "flex",
    "0 1 auto",
  );
  const heading = demo.getByRole("heading", {
    name: "Decision recorded. Evidence next.",
  });
  const lines = await heading.evaluate(
    (element) =>
      element.getBoundingClientRect().height /
      parseFloat(getComputedStyle(element).lineHeight),
  );
  expect(lines).toBeCloseTo(2, 1);
});

test("Combined demo Pulse keyboard scenarios, partial evidence and reset", async ({
  page,
}) => {
  const route = "/landing/demo";
  await page.goto(`${route}#operations`);
  const demo = page.locator("#operations .demo-shell");
  const button = (name: string | RegExp) =>
    demo.getByRole("button", { name, exact: typeof name === "string" });
  await expect(button("Compare scenarios")).toBeEnabled();
  await button("Compare scenarios").focus();
  await page.keyboard.press("Enter");
  await expect(
    demo.getByRole("heading", { name: "Choose a capacity plan" }),
  ).toBeFocused();
  await expect(demo.getByText(/0 units remain uncovered/)).toBeVisible();
  await expect(
    demo.getByText(
      /Donor team: 300 units of spare capacity before the move; 60 after/,
    ),
  ).toBeVisible();
  await button(/Approve overtime/).focus();
  await page.keyboard.press("Space");
  await expect(button(/Approve overtime/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(demo.getByText(/60 units remain uncovered/)).toBeVisible();
  await expect(demo.getByText(/No donor-team impact/)).toBeVisible();
  await button("Approve simulated plan").click();
  await expect(demo.getByText("Awaiting measurement")).toBeVisible();
  await expect(demo.getByRole("status")).toContainText(
    "Results still require measurement",
  );
  await button("Return to overview").click();
  await expect(demo.locator(".metric").nth(1)).toContainText("1140");
  await expect(demo.locator(".metric").nth(2)).toContainText("60");
  await button("Scenarios").click();
  await button(/Reallocate capacity/).click();
  await button("Evidence").click();
  await expect(demo.getByText("Scenario model", { exact: true })).toBeVisible();
  await button("Scenarios").click();
  await button("Approve simulated plan").click();
  await expect(
    demo.getByText(/Donor capacity remains 60 units above demand/),
  ).toBeVisible();
  await button("Return to overview").click();
  await expect(demo.locator(".metric").nth(1)).toContainText("1200");
  await expect(demo.locator(".metric").nth(2)).toContainText("0");
  await button("Evidence").click();
  await button("Reset demo").click();
  await expect(demo.locator(".metric").nth(1)).toContainText("960");
  await expect(demo.locator(".metric").nth(2)).toContainText("240");
  await expect(button("Overview")).toHaveAttribute("aria-pressed", "true");
  await button("Scenarios").click();
  await expect(button(/Reallocate capacity/)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("Combined demo Drive preserves approval, blocked recovery, download and reset", async ({
  page,
}) => {
  const route = "/landing/demo";
  await page.goto(`${route}#execution`);
  const demo = page.locator("#execution .demo-shell");
  const button = (name: string) =>
    demo.getByRole("button", { name, exact: true });
  const status = await demo.getByRole("status").elementHandle();
  await demo
    .getByRole("checkbox", { name: "Simulate missing receipt" })
    .check();
  await button("Confirm example contract").click();
  await button("Run simulation").click();
  await expect(button("Approve report creation")).toBeFocused();
  await button("Approve report creation").click();
  await expect(demo.getByRole("status")).toContainText("receipt is missing");
  expect(await status!.evaluate((el) => el.isConnected)).toBe(true);
  const downloadPromise = page.waitForEvent("download");
  await button("Download evidence").click();
  const download = await downloadPromise;
  const evidence = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(evidence.receipt).toBeNull();
  expect(evidence.state).toBe("Blocked");
  await button("Recover simulated receipt").click();
  await expect(demo.getByRole("status")).toContainText(
    "20 records classified;",
  );
  expect(await status!.evaluate((el) => el.isConnected)).toBe(true);
  await button("Reset simulation").click();
  await button("Confirm example contract").click();
  await button("Run simulation").click();
  await button("Reset simulation").click();
  await page.waitForTimeout(350);
  await expect(demo.getByRole("status")).toContainText("Define a reconciled");
  expect(await status!.evaluate((el) => el.isConnected)).toBe(true);
});

test("Combined demo normal motion rapid input and pending reset stay deterministic", async ({
  page,
}) => {
  const route = "/landing/demo";
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(`${route}#operations`);
  const pulse = page.locator("#operations .demo-shell");
  await pulse.getByRole("button", { name: "Scenarios", exact: true }).click();
  await pulse.getByRole("button", { name: "Evidence", exact: true }).click();
  await pulse.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    pulse.getByRole("heading", { name: "Service operations" }),
  ).toBeVisible();
  await expect(
    pulse.getByRole("button", { name: "Overview", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(200);
  expect(
    await pulse
      .locator(".operations-view")
      .evaluate((el) => getComputedStyle(el).opacity),
  ).toBe("1");
  const drive = page.locator("#execution .demo-shell");
  await drive.getByRole("button", { name: "Confirm example contract" }).click();
  await drive.getByRole("button", { name: "Run simulation" }).click();
  await expect(
    drive.getByRole("button", { name: "Classifying records…" }),
  ).toBeDisabled();
  await drive.getByRole("button", { name: "Reset simulation" }).click();
  await page.waitForTimeout(1100);
  await expect(drive.getByRole("status")).toContainText("Define a reconciled");
  await expect(
    drive.getByRole("button", { name: "Confirm example contract" }),
  ).toBeEnabled();
});

test("private demo validates entries, retries safely and confirms accepted requests", async ({
  page,
}) => {
  for (const product of ["operations-os", "autonomous-execution", "bad"]) {
    await page.goto(`/landing/contact?product=${product}`);
    await expect(page.getByLabel("Area of interest")).toHaveValue(
      product === "bad" ? "not-sure" : product,
    );
  }
  const submit = page.getByRole("button", { name: "Request a private demo" });
  await submit.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Check the marked fields" }),
  ).toBeVisible();
  await expect(page.getByLabel("Role", { exact: true })).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Name", { exact: true }).fill("Synthetic QA");
  await page.getByLabel("Business email").fill("demo@example.test");
  await page.getByLabel("Organization").fill("Example Operations");
  await page.getByLabel("Role", { exact: true }).fill("Delivery lead");
  await page.getByLabel("Operational challenge").fill("Plan an illustrative delivery change.");

  const rpc = /\/api\/trpc\/support\.requestPrivateDemo(?:\?|$)/;
  let firstId: string;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route(rpc, async (route) => {
    firstId = route.request().postDataJSON()["0"].requestId;
    await gate;
    await route.abort("failed");
  });
  await submit.click();
  await expect(page.getByRole("button", { name: "Sending…" })).toBeDisabled();
  release();
  await expect(
    page.getByRole("alert").filter({ hasText: "Your entries are still here" }),
  ).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Synthetic QA");
  await page.unroute(rpc);
  let retryId: string;
  await page.route(rpc, async (route) => {
    retryId = route.request().postDataJSON()["0"].requestId;
    await route.fulfill({ json: [{ result: { data: { accepted: true } } }] });
  });
  await submit.click();
  await expect(page.getByRole("status").filter({ hasText: "We received your request" })).toBeFocused();
  expect(firstId!).toMatch(/^[0-9a-f-]{36}$/i);
  expect(retryId!).toBe(firstId!);
});


test("Pulse previews a capacity response and keeps the private demo scoped to Pulse", async ({ page }) => {
  await page.goto("/landing/products/operations-os#leave");
  await page.getByRole("button", { name: "Use six hours of overtime" }).click();
  await expect(page.getByText("60 units still uncovered", { exact: true })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Request a private demo" }).first()).toHaveAttribute("href", "/landing/contact?product=operations-os");
});

test("Drive illustrates the mechanism choice and links to the report simulation", async ({ page }) => {
  await page.goto("/landing/products/autonomous-execution#capabilities");
  const capabilities = page.locator("#capabilities");
  await capabilities.getByRole("button", { name: "Free-text response" }).press("Enter");
  await expect(capabilities.getByText("AI-assisted preparation", { exact: true })).toBeVisible();
  await capabilities.getByRole("button", { name: "Policy exception" }).click();
  await expect(capabilities.getByText("Human judgment", { exact: true })).toBeVisible();
  await expect(capabilities.getByRole("link", { name: "Run the report simulation" })).toHaveAttribute("href", "/landing/demo#execution");
});

test("Trust explains the authorized boundary and retains recovery links", async ({ page }) => {
  await page.goto("/landing/trust#missing-evidence");
  const disclosure = page.locator("#missing-evidence");
  await expect(disclosure).toHaveAttribute("open", "");
  await disclosure.locator("summary").press("Space");
  await expect(disclosure).not.toHaveAttribute("open");
  await page.getByRole("radio", { name: "Execute" }).check();
  await expect(page.getByText("Only approved actions", { exact: true })).toBeVisible();
});
