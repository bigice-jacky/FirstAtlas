import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";
import { resolveChromePath } from "./tests/support/chrome";
import { E2E_TMPDIR_ENV, E2E_TMPDIR_OWNER_ENV, E2E_TMPDIR_PREFIX, isOwnedTmpDir } from "./tests/support/e2e-tmp";

const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Newsletter storage lives in a run-owned temp dir (never the repo's
 * data/subscribers.local.json, and never an inherited path from the shell).
 *
 * The config is re-evaluated in every worker, so the dir is created once by the
 * runner process and published via env vars that workers inherit. An inherited
 * value is only trusted when its owner pid is this process (re-evaluation in the
 * runner) or our parent (a worker spawned by the runner); anything else — e.g. a
 * stale export in the user's shell — is ignored and a fresh dir is created.
 * Workers (TEST_WORKER_INDEX set) never create a dir: they don't use the path,
 * and a dir created there would never be cleaned up.
 * `tests/e2e/global-teardown.ts` removes exactly this dir and nothing else.
 */
const ownerPid = process.env[E2E_TMPDIR_OWNER_ENV];
const inheritedDir = process.env[E2E_TMPDIR_ENV];
const trustInherited =
  !!inheritedDir && (ownerPid === String(process.pid) || ownerPid === String(process.ppid)) && isOwnedTmpDir(inheritedDir);
const isWorker = process.env.TEST_WORKER_INDEX !== undefined;
if (!trustInherited && !isWorker) {
  process.env[E2E_TMPDIR_ENV] = fs.mkdtempSync(path.join(os.tmpdir(), E2E_TMPDIR_PREFIX));
  process.env[E2E_TMPDIR_OWNER_ENV] = String(process.pid);
}
const NEWSLETTER_STORAGE_PATH = path.join(process.env[E2E_TMPDIR_ENV] ?? os.tmpdir(), "subscribers.json");

// Always build first (chained with `&&` so a failed build aborts instead of serving
// a stale `.next`). Set E2E_SKIP_BUILD=1 to explicitly reuse a fresh build.
const START = `npx next start -H 127.0.0.1 -p ${PORT}`;
const WEB_SERVER_COMMAND = process.env.E2E_SKIP_BUILD === "1" ? START : `npm run build && ${START}`;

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
    command: WEB_SERVER_COMMAND,
    url: `${BASE_URL}/zh-Hant`,
    reuseExistingServer: false,
    timeout: process.env.E2E_SKIP_BUILD === "1" ? 60_000 : 300_000,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      NEWSLETTER_STORAGE_PATH,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
