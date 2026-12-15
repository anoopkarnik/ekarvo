import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.setTimeout(180_000);

test("the workflow follows the keyboard selection and preserves focus", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/landing");
  await page.getByRole("link", { name: "See how it works" }).click();
  await expect(page.locator("#example")).toBeInViewport();
  await page.keyboard.press("Tab");
  await expect(page.locator("#Pulse")).toBeFocused();
  for (const stage of ["Approval", "Drive"]) {
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#" + stage)).toBeFocused();
    await expect(page.locator("#" + stage)).toBeChecked();
  }
  await expect(page.getByText("Hours match", { exact: true })).toBeVisible();
  // Measure the final text contrast after the selected panel settles.
  await page.locator("#example").evaluate(async (section) => {
    await Promise.all(section.getAnimations({ subtree: true }).map(animation => animation.finished));
  });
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
    await expect(page.locator("h1")).toHaveText("Put enterprise expertise to work.");
    await expect(page.getByText("200 cases", { exact: true })).toBeVisible();
    await page.locator('label[for="Approval"]').click();
    await expect(page.getByText("Service owner", { exact: true })).toBeVisible();
    await page.locator('label[for="Drive"]').click();
    await expect(page.getByText("Hours match", { exact: true })).toBeVisible();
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
  await expect(page.locator("#opening svg path").first()).toBeAttached();
  expect(await page.locator("main").evaluate(el => el.getAnimations({subtree:true}).length)).toBe(0);
  for (const name of ["Pulse", "Drive"]) {
    await expect(page.getByRole("link", { name: "Explore Ekarvo " + name, exact:true })).toBeVisible();
  }
});
