import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.setTimeout(180_000);

// Newer headless Chromium builds disable software WebGL by default.
// Only opt in for the local test that exercises the GPU-rendered experience.
const graphicsTest = test.extend({
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});

graphicsTest("the field can be paused by keyboard and follows the work through verification", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/landing");
  const field = page.locator("main [data-field]");
  await expect(field).toHaveAttribute("data-renderer", "webgl", { timeout: 20_000 });
  await expect(field.locator("canvas")).toBeInViewport();

  const pause = page.getByRole("button", { name: "Pause motion" });
  const resume = page.getByRole("button", { name: "Resume motion" });
  await pause.focus();
  await page.keyboard.press("Enter");
  await expect(resume).toBeFocused();
  await page.keyboard.press("Space");
  await expect(pause).toBeFocused();

  const follow = page.getByRole("link", { name: "Explore the story" });
  await expect(follow).toHaveAttribute("href", "#fragments");
  await follow.press("Enter");
  await expect(page.locator("#fragments h2")).toBeInViewport();
  for (const chapter of ["pulse", "drive", "evidence", "vision", "opening"]) {
    const heading = page.locator(`#${chapter} :is(h1, h2)`).first();
    await heading.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(heading).toBeInViewport();
    await expect(field.locator("canvas")).toBeInViewport();
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(field).toHaveAttribute("data-renderer", "static");
  await expect(pause).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(field).toHaveAttribute("data-renderer", "webgl");
  await pause.click();
  await expect(resume).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("homepage banner Products leads to both product pages and preserves auth/legal journeys", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/landing", { waitUntil: "domcontentloaded" });
  await page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link", { name: "Products" }).click();
  await expect(page).toHaveURL(/\/landing\/products$/);
  await page.locator("section[aria-labelledby=products-hero-title]").getByRole("link", { name: /Explore Ekarvo Pulse/ }).click();
  await expect(page).toHaveURL(/\/landing\/products\/operations-os$/);
  await page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link", { name: "Products" }).click();
  await expect(page).toHaveURL(/\/landing\/products$/, { timeout: 15_000 });
  await page.locator("section[aria-labelledby=products-hero-title]").getByRole("link", { name: /Explore Ekarvo Drive/ }).click();
  await expect(page).toHaveURL(/\/landing\/products\/autonomous-execution$/, { timeout: 15_000 });
  await page.locator(".header-login").click();
  await expect(page).toHaveURL(/\/sign-in$/, { timeout: 15_000 });
  await expect(page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link")).toHaveCount(5);
  await expect(page.getByRole("link", { name: "Log in", exact: true })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link", { name: "Trust", exact: true }).click();
  await expect(page).toHaveURL(/\/landing\/trust$/, { timeout: 15_000 });
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page).toHaveURL(/\/landing\/legal\/privacy-policy$/, { timeout: 15_000 });
  await expect(page.getByRole("navigation", { name: "Main navigation", exact: true }).getByRole("link")).toHaveCount(5);
  expect(errors).toEqual([]);
});

test("marketing pages share a working keyboard skip target and full-document landmarks/contrast", async ({ page }) => {
  for (const route of ["products", "products/operations-os", "products/autonomous-execution", "contact", "legal/privacy-policy"]) {
    await page.goto(`/landing/${route}`, { waitUntil: "domcontentloaded" });
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, JSON.stringify(results.violations.map(v => ({id:v.id,nodes:v.nodes.map(n=>n.target)})))).toEqual([]);
  }
});

test("without JavaScript the workflow and both product paths remain available", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  try {
    await page.goto("/landing", { waitUntil: "domcontentloaded" });
    const field = page.locator("main [data-field]");
    await expect(field).toHaveAttribute("data-renderer", "static");
    await expect(field.locator("svg").first()).toBeVisible();
    await expect(page.locator("#opening h1")).toBeVisible();
    await page.getByRole("link", { name: "Explore the story" }).click();
    await expect(page.locator("#fragments h2")).toBeInViewport();
    for (const chapter of ["pulse", "drive", "evidence", "vision"]) {
      await expect(page.locator(`#${chapter} h2`)).toBeVisible();
    }
    await page.getByRole("link", { name: "Explore Ekarvo Pulse", exact: true }).click();
    await expect(page).toHaveURL(/\/landing\/products\/operations-os$/);
    await page.goto("/landing", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Explore Ekarvo Drive", exact: true }).click();
    await expect(page).toHaveURL(/\/landing\/products\/autonomous-execution$/);
  } finally { await context.close(); }
});


test("reduced motion exposes the complete story and route actions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing", { waitUntil: "domcontentloaded" });
  const field = page.locator("main [data-field]");
  await expect(field).toHaveAttribute("data-renderer", "static");
  await expect(field.locator("svg").first()).toBeInViewport();
  await expect(page.getByRole("button", { name: /^(Pause|Resume) motion$/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Explore the story" }).click();
  await expect(page.locator("#fragments h2")).toBeInViewport();
  expect(await page.locator("main").evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  for (const name of ["Pulse", "Drive"]) {
    await expect(page.getByRole("link", { name: "Explore Ekarvo " + name, exact: true })).toBeVisible();
  }
});

test("mobile chapter navigation preserves workload, execution and evidence choices", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");

  async function visit(name: string, id: string) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", "#" + id);
    await link.click();
    await expect(page.locator(`#${id} :is(h1, h2)`).first()).toBeInViewport();
  }

  await visit("02 Workforce", "fragments");
  await visit("03 Pulse", "pulse");
  const pulse = page.locator("#pulse");
  const decision = pulse.getByRole("button", { pressed: true });
  await expect(decision).toHaveAccessibleName("Sense");
  for (const [name, result] of [
    ["Simulate", /service, quality and cost/i],
    ["Adapt", /forecast/i],
  ] as const) {
    await pulse.getByRole("button", { name, exact: true }).click();
    await expect(decision).toHaveAccessibleName(name);
    await expect(pulse.getByRole("status")).toContainText(result);
  }

  await visit("04 Drive", "drive");
  const drive = page.locator("#drive");
  const selected = drive.getByRole("button", { pressed: true });
  const stage = drive.locator("[role=status]");
  await expect(selected).toHaveAccessibleName("Learn");
  await expect(stage).toContainText(/demonstration/i);
  for (const [name, outcome] of [
    ["Orchestrate", /customer/i],
    ["Verify", /proof/i],
  ] as const) {
    await drive.getByRole("button", { name, exact: true }).click();
    await expect(selected).toHaveAccessibleName(name);
    await expect(stage).toContainText(outcome);
  }

  await visit("05 Together", "evidence");
  const evidence = page.getByRole("button", { name: "Require evidence" });
  const cost = page.locator("#evidence [role=status]");
  await expect(evidence).toHaveAttribute("aria-pressed", "true");
  await expect(cost).toContainText("$6.32");
  await evidence.click();
  await expect(evidence).toHaveAttribute("aria-pressed", "false");
  await expect(cost).toContainText("$6.00");

  await page.getByText("Change the workforce mix").click();
  const slider = page.getByRole("slider", { name: "Autonomous cases" });
  const total = page.locator("#allocation");
  await expect(slider).toHaveValue("300");
  await expect(total).toContainText("$7,200");

  const { x, y } = await slider.evaluate(el => ({ x: el.clientWidth - 2, y: el.clientHeight / 2 }));
  await slider.click({ position: { x, y } });
  await expect(slider).toHaveValue("600");
  await expect(total).toContainText("$6,000");
  await visit("03 Pulse", "pulse");
  await expect(decision).toHaveAccessibleName("Adapt");
  await visit("04 Drive", "drive");
  await expect(selected).toHaveAccessibleName("Verify");
  await expect(stage).toContainText(/proof/i);
  await visit("05 Together", "evidence");
  await expect(evidence).toHaveAttribute("aria-pressed", "false");
  await expect(cost).toContainText("$5.00");
  await evidence.click();
  await expect(evidence).toHaveAttribute("aria-pressed", "true");
  await expect(cost).toContainText("$5.26");
  await visit("06 Vision", "vision");
  await visit("01 Overview", "opening");
});

test("keyboard users can compare both allocation limits and restore the default", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");
  await page.getByRole("link", { name: "03 Pulse", exact: true }).press("Enter");
  await expect(page.locator("#pulse h2")).toBeInViewport();
  await page.getByRole("button", { name: "Simulate", exact: true }).press("Space");
  await expect(page.locator("#pulse [role=status]")).toContainText(/cost/i);
  await page.getByRole("link", { name: "05 Together", exact: true }).press("Enter");
  await page.getByText("Change the workforce mix").press("Enter");
  const slider = page.getByRole("slider", { name: "Autonomous cases" });
  const total = page.locator("#allocation");
  const cost = page.locator("#evidence [role=status]");
  await expect(slider).toHaveValue("300");
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("360");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("300");
  await slider.press("End");
  await expect(slider).toBeFocused();
  await expect(slider).toHaveValue("600");
  await expect(total).toContainText("$6,000");
  await expect(cost).toContainText("$5.26");
  await slider.press("Home");
  await expect(slider).toHaveValue("0");
  await expect(total).toContainText("$8,400");
  await expect(cost).toContainText("$7.37");
  for (let step = 0; step < 5; step++) await slider.press("ArrowRight");
  await expect(slider).toHaveValue("300");
  await expect(total).toContainText("$7,200");
  await expect(cost).toContainText("$6.32");

  await page.getByRole("link", { name: "05 Together", exact: true }).press("Enter");
  const evidence = page.getByRole("button", { name: "Require evidence" });
  await evidence.press("Space");
  await expect(evidence).toBeFocused();
  await expect(cost).toContainText("$6.00");
  await evidence.press("Enter");
  await expect(cost).toContainText("$6.32");
});
