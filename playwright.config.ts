import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";
import { resolveChromePath } from "./tests/support/chrome";

const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// The config is re-evaluated in every worker; pin the path in the env so the
// web server, workers and global teardown all agree on the same temp file.
// It lives in os.tmpdir() so the repo's data/subscribers.local.json is never touched.
process.env.E2E_NEWSLETTER_STORAGE_PATH ??= path.join(
  os.tmpdir(),
  `first-users-e2e-subscribers-${process.pid}-${Date.now()}.json`,
);
const NEWSLETTER_STORAGE_PATH = process.env.E2E_NEWSLETTER_STORAGE_PATH;

const executablePath = resolveChromePath();
const launchOptions = executablePath ? { executablePath } : {};

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "desktop-chrome",
      use: {
        browserName: "chromium",
        viewport: { width: 1280, height: 800 },
        launchOptions,
      },
    },
    {
      name: "mobile-chrome",
      use: {
        browserName: "chromium",
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        launchOptions,
      },
    },
  ],
  webServer: {
    // Reuses an existing production build; builds first only if none exists.
    command: `sh -c 'test -f .next/BUILD_ID || npx next build; exec npx next start -H 127.0.0.1 -p ${PORT}'`,
    url: `${BASE_URL}/zh-Hant`,
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      NEWSLETTER_STORAGE_PATH,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
