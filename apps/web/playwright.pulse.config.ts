import { defineConfig, devices } from "@playwright/test";
const baseURL = `http://localhost:${process.env.EKARVO_TEST_PORT ?? 3010}`;
export default defineConfig({
  testDir: "./e2e",
  testMatch: "pulse.spec.ts",
  outputDir: "../../playwright/pulse-results",
  workers: 1,
  retries: 0,
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
    locale: "en-US",
    colorScheme: "light",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm dev --port ${new URL(baseURL).port}`,
    url: `${baseURL}/landing`,
    reuseExistingServer: true,
    timeout: 120000,
  },
});
