import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.EKARVO_TEST_PORT ?? 3016);
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "pulse-unified-golden-slice.spec.ts",
  outputDir: "../../playwright/pulse-golden-results",
  workers: 1,
  retries: 0,
  timeout: 240_000,
  expect: { timeout: 25_000 },
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
    locale: "en-US",
    timezoneId: "UTC",
    colorScheme: "light",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm dev --port ${port}`,
    url: `${baseURL}/landing`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
