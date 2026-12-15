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

  const follow = page.getByRole("link", { name: "Follow the work" });
  await expect(follow).toHaveAttribute("href", "#pulse");
  await follow.press("Enter");
  await expect(page.locator("#pulse h2")).toBeInViewport();
  for (const chapter of ["authority", "drive", "evidence", "opening"]) {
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
    await page.getByRole("link", { name: "Follow the work" }).click();
    await expect(page.locator("#pulse h2")).toBeInViewport();
    for (const chapter of ["authority", "drive", "evidence"]) {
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
  await page.getByRole("link", { name: "Follow the work" }).click();
  await expect(page.locator("#pulse h2")).toBeInViewport();
  expect(await page.locator("main").evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  for (const name of ["Pulse", "Drive"]) {
    await expect(page.getByRole("link", { name: "Explore Ekarvo " + name, exact: true })).toBeVisible();
  }
});

test("the security owner's decision governs mobile access for SR-4082", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");
  await page.getByRole("link", { name: "03 Approval" }).click();
  const hold = page.getByRole("button", { name: "Hold", exact: true });
  await hold.click();
  await expect(hold).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "See what happens" }).click();
  await expect(page.locator("#drive h2")).toContainText("stays on hold");
  await page.getByRole("link", { name: "05 Evidence" }).click();
  await expect(page.locator("#evidence h2")).toContainText("No access granted");
  await page.getByRole("link", { name: "Revisit the decision" }).click();
  await page.getByRole("button", { name: "Approve access" }).click();
  await expect(page.locator("#evidence h2")).toContainText("Access verified");
});

test("modeling and undoing a Pulse transfer updates the remaining gap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");
  const pulse = page.locator("#pulse");
  const gap = pulse.locator("output");
  await pulse.getByRole("button", { name: "Model a transfer" }).click();
  await expect(gap).toContainText("80");
  await pulse.getByRole("button", { name: "Undo transfer" }).click();
  await expect(gap).toContainText("200");
});
