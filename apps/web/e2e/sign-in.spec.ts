import { expect, test } from "@playwright/test";

test.describe("the server-rendered form", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps credentials out of the URL before sign-in is ready", async ({ page }) => {
    await page.goto("/sign-in");

    const submit = page.getByRole("button", { name: "Sign in", exact: true });
    await expect(page.locator("form").filter({ has: submit })).toHaveAttribute("method", "post");
    await expect(page.getByLabel("Password", { exact: true })).toBeDisabled();
    await expect(submit).toBeDisabled();
  });
});

test("email sign-in is usable while the demo accounts are loading", async ({ page }) => {
  let releaseDemoAccounts!: () => void;
  const demoAccountsResponse = new Promise<void>((resolve) => {
    releaseDemoAccounts = resolve;
  });
  await page.route("**/api/pulse/demo-accounts", async (route) => {
    await demoAccountsResponse;
    await route.fulfill({
      json: {
        password: "demo-fixture-password",
        groups: [{ role: "itAdmin", users: [{ name: "Demo IT Admin", email: "itadmin@pulse-demo.test" }] }],
      },
    });
  });

  const requested = page.waitForRequest("**/api/pulse/demo-accounts", { timeout: 15_000 });
  try {
    await Promise.all([page.goto("/sign-in"), requested]);
    await expect(page.getByRole("status")).toHaveText("Loading Demo Accounts");
    const email = page.getByLabel("Email", { exact: true });
    const password = page.getByLabel("Password", { exact: true });
    await email.fill("person@example.com");
    await password.fill("my-password");
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();

    releaseDemoAccounts();
    const demoAccount = page.getByRole("button", { name: "Demo IT Admin", exact: true });
    await expect(demoAccount).toBeVisible();
    await expect(page.getByText("Loading Demo Accounts", { exact: true })).toBeHidden();
    await expect(email).toHaveValue("person@example.com");
    await expect(password).toHaveValue("my-password");
    await demoAccount.click();
    await expect(email).toHaveValue("itadmin@pulse-demo.test");
    await expect(password).toHaveValue("demo-fixture-password");
  } finally {
    releaseDemoAccounts();
  }
});

test("replaces the loading message when no demo accounts are available", async ({ page }) => {
  await page.route("**/api/pulse/demo-accounts", (route) => route.fulfill({ json: null }));

  await page.goto("/sign-in");

  await expect(page.getByRole("status")).toHaveText("Demo accounts are unavailable.");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
});
