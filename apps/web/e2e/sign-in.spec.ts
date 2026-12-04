import { expect, test } from "@playwright/test";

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
    const email = page.getByLabel("Email", { exact: true });
    const password = page.getByLabel("Password", { exact: true });
    await email.fill("person@example.com");
    await password.fill("my-password");
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();

    releaseDemoAccounts();
    const demoAccount = page.getByRole("button", { name: "Demo IT Admin", exact: true });
    await expect(demoAccount).toBeVisible();
    await expect(email).toHaveValue("person@example.com");
    await expect(password).toHaveValue("my-password");
    await demoAccount.click();
    await expect(email).toHaveValue("itadmin@pulse-demo.test");
    await expect(password).toHaveValue("demo-fixture-password");
  } finally {
    releaseDemoAccounts();
  }
});
