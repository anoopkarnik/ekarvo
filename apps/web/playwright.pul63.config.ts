import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "pul63.spec.ts",
  workers: 1,
  timeout: 180000,
  expect: { timeout: 30000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:31563",
    screenshot: "only-on-failure",
  },
});
