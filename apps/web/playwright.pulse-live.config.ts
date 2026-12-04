import { defineConfig, devices } from "@playwright/test";
const baseURL = `http://localhost:${process.env.EKARVO_TEST_PORT ?? 3010}`;
export default defineConfig({
  testDir: "./e2e",
  testMatch: "pulse-live.spec.ts",
  outputDir: "../../playwright/pulse-live-results",
  workers: 1,
  retries: 0,
  timeout: 240000,
  expect: { timeout: 15000 },
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
    locale: "en-US",
    colorScheme: "light",
    screenshot: "only-on-failure",
    actionTimeout: 30000,
  },
  webServer: {
    command: `pnpm dev --port ${new URL(baseURL).port}`,
    url: `${baseURL}/landing`,
    reuseExistingServer: true,
    timeout: 120000,
  },
});
