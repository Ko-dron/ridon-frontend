import { defineConfig, devices } from "@playwright/test";

/**
 * Smoke e2e (spec §17). Drives the running app at localhost:3000 against the
 * live API (localhost:4000). Start both dev servers first, or let Playwright
 * reuse an already-running web server. Requires a seeded database.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
