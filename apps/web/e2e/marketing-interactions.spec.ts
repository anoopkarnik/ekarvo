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

test("Products follows one operating decision across Pulse, Drive and the recorded conversation", async ({ page }) => {
  await page.goto("/landing/products");
  const hero = page.locator("main");
  await expect(hero.getByRole("link", { name: "Explore Ekarvo Pulse" })).toHaveAttribute("href", "/landing/products/operations-os");
  await expect(hero.getByRole("link", { name: "Explore Ekarvo Drive" })).toHaveAttribute("href", "/landing/products/autonomous-execution");
  await hero.getByRole("button",{name:"Learn"}).click();
  await expect(hero.getByText("1,198")).toBeVisible();
  await hero.getByRole("button",{name:"Forecast"}).click();
  await hero.getByRole("link",{name:"Hear the planning conversation"}).click();
  await page.getByRole("button",{name:"Play conversation"}).click();
  await expect(page.getByRole("button",{name:"Pause conversation"})).toBeVisible();
  await page.getByRole("button",{name:"Skills",exact:true}).click();
  await expect(page.getByText("120 more covered")).toBeVisible();
  await page.getByRole("button",{name:"Quality",exact:true}).click();
  await expect(page.getByRole("heading",{name:"One missed check",exact:true})).toBeVisible();
});

test("Pulse renders a narrated lesson that plays and downloads",async({page})=>{
  await page.goto("/landing/products/operations-os#studio");
  await page.getByRole("button",{name:"Generate video"}).click();
  await expect(page.getByText(/Rendering scene 1/)).toBeVisible({timeout:12000});
  const save=page.getByRole("link",{name:"Save video"});
  await expect(save).toBeVisible({timeout:35000});
  const video=page.locator("#studio video");
  await video.evaluate((el:HTMLVideoElement)=>el.play());
  await expect.poll(()=>video.evaluate((el:HTMLVideoElement)=>el.currentTime)).toBeGreaterThan(.1);
  const download=page.waitForEvent("download");
  await save.click();
  expect((await readFile((await (await download).path())!)).length).toBeGreaterThan(100000);
});

test("Products keeps hero copy, product links and handoff story readable without JavaScript at mobile width", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, baseURL });
  try {
    const page = await context.newPage();
    await page.goto("/landing/products");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Work that learns/);
    await expect(page.getByRole("link", { name: "Explore Ekarvo Pulse" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore Ekarvo Drive" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Who takes the next 200?" })).toBeVisible();
  } finally { await context.close(); }
});

test("Approach models two outcomes from the same cost reduction", async ({ page }) => {
  await page.goto("/landing/approach");
  const comparison = page.getByRole("figure", { name: "Compare two approaches to the same service request batch" });
  await expect(comparison.getByText("2 requests on hold")).toBeVisible();
  await comparison.getByRole("button", { name: "Redesign the handoff" }).press("Enter");
  await expect(comparison.getByText("No unresolved requests")).toBeVisible();
  await comparison.getByRole("button", { name: "Speed up intake" }).click();
  await expect(comparison.getByText("2 requests on hold")).toBeVisible();
  const exhibit = page.locator(".ed-econ");
  await expect(exhibit.getByText("−40%", { exact: true })).toBeVisible();
  await exhibit.getByRole("button", { name: "Fixed revenue" }).press("Enter");
  await expect(exhibit.getByText("+40%", { exact: true })).toBeVisible();
  await expect(exhibit.getByText("100 revenue · 65 cost · 35 contribution")).toBeVisible();
});

for (const width of [390, 1440]) {
  test(`platform carries the service request through voice, approval and verification at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/landing/platform");
    const exhibit = page.getByRole("region", { name: "Connected service request" });
    const capability = (name: string) => exhibit.getByRole("tab", { name, exact: true });
    await expect(capability("Voice AI")).toHaveAttribute("aria-selected", "true");
    const consent = exhibit.getByRole("checkbox", { name: "Speaker opts into accent adaptation" });
    await consent.press("Space");
    await expect(exhibit.getByRole("status")).toContainText("Original transcript retained");

    await capability("Applications").click();
    await exhibit.getByRole("button", { name: "API response" }).press("Enter");
    await expect(exhibit.getByText(/"coverage_ends": "18:00"/)).toBeVisible();

    await capability("Governed execution").click();
    await expect(exhibit.getByRole("button", { name: "Simulate transfer" })).toHaveCount(0);
    await exhibit.getByRole("button", { name: "Open approval" }).press("Enter");
    await exhibit.getByRole("button", { name: "Approve transfer" }).click();
    await capability("Governed execution").click();
    await exhibit.getByRole("button", { name: "Simulate transfer" }).click();
    await capability("Outcome verification").click();
    await exhibit.getByRole("button", { name: "Verify the acknowledgment" }).click();
    await expect(exhibit.getByRole("status")).toHaveText("Acknowledgment matched. Transfer verified.");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test("the product menu supports keyboard selection and returns focus after dismissal", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/landing/company");
  const toggle = page.getByRole("button", { name: "Toggle Products menu" });
  const products = page.getByRole("group", { name: "Products submenu" });
  await toggle.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const pulse = products.getByRole("link", { name: /^Pulse/ });
  await page.keyboard.press("Tab");
  await expect(pulse).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(products).toBeHidden();
  await toggle.press("Space");
  await products.getByRole("link", { name: /^Drive/ }).press("Enter");
  await expect(page).toHaveURL(/\/landing\/products\/autonomous-execution$/);
});

test("mobile navigation offers a direct route to each product", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/landing/approach");
  await page.locator(".mobile-menu summary").click();
  const nav = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(nav.getByRole("link", { name: "Ekarvo Drive" })).toBeInViewport();
  await nav.getByRole("link", { name: "Ekarvo Pulse" }).click();
  await expect(page).toHaveURL(/\/landing\/products\/operations-os$/);
  await expect(nav).toBeHidden();
});

test("industry selection connects a specific commitment to the right enquiry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/landing/industries");
  const industry = page.getByRole("group", { name: "Select a delivery environment" });
  const healthcare = industry.getByRole("radio", { name: "Healthcare RCM" });
  await expect(healthcare).toBeChecked();
  await expect(page.getByRole("heading", { name: "Protect the denial follow-up deadline." })).toBeVisible();
  await healthcare.press("ArrowDown");
  await expect(industry.getByRole("radio", { name: "Managed Services and BPM" })).toBeChecked();
  await expect(page.getByRole("heading", { name: "Price the next client commitment." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Discuss this workflow" })).toHaveAttribute("href", "/landing/contact?product=operations-os");
  await industry.getByRole("radio", { name: "Global Capability Centres" }).press("Space");
  await expect(page.getByRole("heading", { name: "Extend expert coverage across hubs." })).toBeVisible();
  await page.getByRole("link", { name: "Discuss this workflow" }).click();
  await expect(page.getByLabel("Area of interest")).toHaveValue("platform");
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
      .getByRole("region", { name: "Test a decision and inspect its evidence." })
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
  for (const product of ["operations-os", "autonomous-execution", "platform", "partnership", "bad"]) {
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
  await page.getByRole("radio", { name: /Reallocate qualified staff/ }).click();
  await expect(page.getByRole("radio", { name: /Reallocate qualified staff/ })).toBeChecked();
  await expect(page.getByText("80 items uncovered", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: /Combine people and rules/ }).check();
  await expect(page.getByText("Coverage pending approval", { exact: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /120 reassigned and 80 covered by rules/ })).toBeVisible();

});

test("Drive traces a service change through authority and destination verification", async ({ page }) => {
  await page.goto("/landing/products/autonomous-execution");
  await page.getByRole("button",{name:"Apply policy"}).click();
  await expect(page.getByText("Owner sign-off required")).toBeVisible();
  await page.getByRole("button",{name:"Field service"}).click();
  await expect(page.getByText("Check the signed completion report")).toBeVisible();
  const verification = page.locator("#verify");
  await expect(verification.getByText("1 of 3 requirements verified.")).toBeVisible();
  await verification.getByRole("button", { name: "Approve change" }).click();
  await verification.getByRole("button", { name: "Check missing receipt" }).click();
  await expect(verification.getByText("Destination receipt missing")).toBeVisible();
  await expect(verification.getByText(/Outcome accepted/)).toHaveCount(0);
  await verification.getByRole("button", { name: "Check matching receipt" }).click();
  await expect(verification.getByText("Outcome accepted")).toBeVisible();

  await expect(page.getByText(/Pulse can now plan coverage/)).toBeVisible();
});

test("Pulse connects questions, calls and coaching",async({page})=>{
  await page.goto("/landing/products/operations-os");
  const prompt=page.getByRole("textbox",{name:"Ask Pulse"});
  await prompt.fill("What is the forecast?");
  await prompt.press("Enter");
  await expect(page.locator("#tour [data-playing]").getByText(/Friday is where we fall behind/)).toBeVisible();
  await prompt.fill("open training");
  await prompt.press("Enter");
  await expect(page.locator("#training")).toBeInViewport();
  await page.getByRole("button",{name:/Flip card/}).click();
  await page.getByRole("button",{name:"Check the schedule"}).click();
  await expect(page.getByText(/Correct. Match/)).toBeVisible();
  for(const name of ["Original","Masking on"]){
    await page.getByRole("button",{name,exact:true}).click();
    await expect.poll(()=>page.locator("#voice audio").evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThan(0);
  }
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


test("Trust requires scoped approval and destination evidence before closing a transfer", async ({ page }) => {
  await page.goto("/landing/trust");
  const modes = page.getByRole("group", { name: "Select control mode" });
  const approve = page.getByRole("button", { name: "Record simulated approval" });
  const submit = page.getByRole("button", { name: "Simulate submission" });
  const evidence = page.getByRole("region", { name: "Evidence review" });
  await expect(modes.getByRole("radio", { name: "Understand" })).toBeChecked();
  await expect(submit).toHaveCount(0);
  await expect(approve).toHaveCount(0);
  await modes.getByRole("radio", { name: "Execute", exact: true }).check();
  await expect(approve).toBeDisabled();
  await expect(submit).toHaveCount(0);
  await page.getByLabel("Why should this transfer be approved?").fill("The operations lead confirmed the receiving team can cover the deadline.");
  await approve.click();
  await expect(evidence).toContainText("The operations lead confirmed the receiving team can cover the deadline.");
  await expect(evidence).toContainText("Eligible to submit");
  await submit.click();
  await expect(evidence).toContainText("Submission attempted");
  await page.getByRole("button", { name: "Verify the receipt" }).click();
  await expect(evidence).toContainText("Accepted and verified");
  await expect(evidence).toContainText("Receipt Q-0416 matches SR-2058");

  await page.getByRole("combobox", { name: "Example" }).selectOption({ label: "Missing receipt" });
  await expect(evidence).not.toContainText("The operations lead confirmed the receiving team can cover the deadline.");
  await submit.click();
  await page.getByRole("button", { name: "Check the destination" }).click();
  await expect(evidence).toContainText("Open for reconciliation");
  await expect(evidence).toContainText("Retry remains blocked");
  await expect(submit).toHaveCount(0);
});
