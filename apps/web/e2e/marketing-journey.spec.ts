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

test("mobile chapter navigation connects delivery, quality, cost and invoice review", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");

  async function visit(name: string, id: string) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", "#" + id);
    await link.click();
    await expect(page.locator(`#${id} :is(h1, h2)`).first()).toBeInViewport();
  }

  await visit("02 Fragmentation", "fragments");
  await visit("03 Pulse", "pulse");
  const pulse = page.locator("#pulse");
  await expect(pulse.getByRole("status")).toContainText(/on time/i);
  await pulse.getByRole("button", { name: "Quality", exact: true }).click();
  await expect(pulse.getByRole("status")).toContainText(/rework/i);
  await pulse.getByRole("button", { name: "Cost", exact: true }).click();
  await expect(pulse.getByRole("status")).toContainText(/per case/i);

  await visit("04 Drive", "drive");
  const drive = page.locator("#drive");
  const matched = drive.getByRole("button", { name: "Matched invoice", exact: true });
  const mismatch = drive.getByRole("button", { name: "Price mismatch", exact: true });
  const result = drive.getByRole("status");
  await expect(matched).toHaveAttribute("aria-pressed", "true");
  await expect(result).toContainText(/verified/i);
  await mismatch.click();
  await expect(mismatch).toHaveAttribute("aria-pressed", "true");
  await expect(matched).toHaveAttribute("aria-pressed", "false");
  await expect(result).toContainText(/review/i);

  await visit("05 Together", "evidence");
  await visit("04 Drive", "drive");
  await expect(result).toContainText(/review/i);
  await matched.click();
  await expect(mismatch).toHaveAttribute("aria-pressed", "false");
  await expect(matched).toHaveAttribute("aria-pressed", "true");
  await expect(result).toContainText(/verified/i);
  await visit("06 Vision", "vision");
  await visit("01 Overview", "opening");
});

test("keyboard users can change the Pulse measure and restore delivery", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/landing");
  await page.getByRole("link", { name: "03 Pulse", exact: true }).press("Enter");
  const pulse = page.locator("#pulse");
  await expect(pulse.locator("h2")).toBeInViewport();
  const selected = pulse.getByRole("button", { pressed: true });
  await expect(selected).toHaveAccessibleName("Delivery");
  for (const [name, outcome] of [
    ["Quality", /rework/i],
    ["Cost", /per case/i],
    ["Delivery", /on time/i],
  ] as const) {
    const control = pulse.getByRole("button", { name, exact: true });
    await control.press("Space");
    await expect(control).toBeFocused();
    await expect(selected).toHaveAccessibleName(name);
    await expect(pulse.getByRole("status")).toContainText(outcome);
  }
});
