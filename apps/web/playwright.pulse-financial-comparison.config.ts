import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import path from "node:path";
const baseURL = "http://localhost:3812";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "pulse-financial-comparison.spec.ts",
  outputDir: path.join(tmpdir(), "pul66-financial-comparison-results"),
  workers: 1,
  retries: 0,
  // A fresh Next.js development server can compile the Pulse route on the
  // first navigation; allow that cold start without weakening assertions.
  timeout: 120000,
  use: {
    actionTimeout: 15000,
    baseURL,
    ...devices["Desktop Chrome"],
    locale: "en-US",
    colorScheme: "light",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: `pnpm dev --port ${new URL(baseURL).port}`,
    url: `${baseURL}/landing`,
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_SAAS_NAME: "Ekarvo",
      NEXT_PUBLIC_URL: baseURL,
      DATABASE_URL: "postgresql://fixture:fixture@127.0.0.1:1/fixture",
      BETTER_AUTH_SECRET: "browser-fixture-secret-do-not-use-elsewhere",
    },
    timeout: 120000,
  },
});
