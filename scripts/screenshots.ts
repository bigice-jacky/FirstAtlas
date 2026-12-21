/**
 * Captures review screenshots into `screenshots-review/`.
 *
 *   npm run build && npm run screenshots
 *
 * If `BASE_URL` is set, that server is used as-is. Otherwise a temporary
 * `next start -H 127.0.0.1 -p 3215` is spawned (requires a prior `npm run build`)
 * with newsletter storage pointed at a temp file, and is always shut down in `finally`.
 */
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium, type Browser, type BrowserContextOptions } from "@playwright/test";
import { resolveChromePath } from "../tests/support/chrome";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "screenshots-review");
const PORT = 3215;
const READY_TIMEOUT_MS = 60_000;

const DESKTOP: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 };
const MOBILE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

const SHOTS: { file: string; path: string; context: BrowserContextOptions; fullPage: boolean }[] = [
  { file: "01-directory-zh.png", path: "/zh-Hant", context: DESKTOP, fullPage: false },
  { file: "02-directory-en-filtered.png", path: "/en?audience=real-customers&region=zh-TW", context: DESKTOP, fullPage: false },
  { file: "03-channel-detail-zh.png", path: "/zh-Hant/channels/ptt-ios", context: DESKTOP, fullPage: false },
  { file: "04-mobile-directory-zh.png", path: "/zh-Hant", context: MOBILE, fullPage: false },
];

async function waitForServer(url: string, child: ChildProcess | null): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child && child.exitCode !== null) throw new Error(`next start exited early with code ${child.exitCode}`);
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server at ${url} not ready after ${READY_TIMEOUT_MS / 1000}s`);
}

function startServer(storagePath: string): ChildProcess {
  if (!fs.existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
    throw new Error("No production build found. Run `npm run build` first (or set BASE_URL).");
  }
  const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
    cwd: ROOT,
    env: { ...process.env, NEWSLETTER_STORAGE_PATH: storagePath, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    const text = chunk.toString();
    // Ignore Next's noisy 404 trace for /favicon.ico under dynamicParams=false.
    if (!text.includes("NoFallbackError") && !text.includes("responseGenerator")) process.stderr.write(`[next] ${text}`);
  });
  return child;
}

async function stopServer(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
  child.kill("SIGTERM");
  const timeout = new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 5_000));
  if ((await Promise.race([exited, timeout])) === "timeout") {
    child.kill("SIGKILL");
    await exited;
  }
}

async function capture(browser: Browser, baseUrl: string) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const shot of SHOTS) {
    const context = await browser.newContext({ ...shot.context, reducedMotion: "reduce", colorScheme: "light" });
    try {
      const page = await context.newPage();
      const url = new URL(shot.path, baseUrl).toString();
      const res = await page.goto(url, { waitUntil: "networkidle" });
      if (!res || !res.ok()) throw new Error(`GET ${url} → ${res?.status() ?? "no response"}`);
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      // Directory pages: wait for the interactive client to replace the SSR fallback.
      if (!shot.path.includes("/channels/")) {
        await page.locator('main input[maxlength]').first().waitFor({ state: "visible" });
      }
      await page.waitForLoadState("networkidle");
      const target = path.join(OUT_DIR, shot.file);
      await page.screenshot({ path: target, fullPage: shot.fullPage, animations: "disabled", caret: "hide" });
      console.log(`✓ ${path.relative(ROOT, target)}  (${url})`);
    } finally {
      await context.close();
    }
  }
}

async function main() {
  const external = process.env.BASE_URL?.trim();
  const baseUrl = external || `http://127.0.0.1:${PORT}`;
  const tmpDir = external ? null : fs.mkdtempSync(path.join(os.tmpdir(), "first-users-screens-"));
  let server: ChildProcess | null = null;
  let browser: Browser | null = null;

  const onSignal = () => {
    server?.kill("SIGTERM");
    process.exit(130);
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);

  try {
    if (tmpDir) {
      server = startServer(path.join(tmpDir, "subscribers.json"));
      console.log(`Starting temporary server at ${baseUrl} …`);
    }
    await waitForServer(new URL("/zh-Hant", baseUrl).toString(), server);

    const executablePath = resolveChromePath();
    browser = await chromium.launch(executablePath ? { executablePath } : {});
    await capture(browser, baseUrl);
    console.log(`Saved ${SHOTS.length} screenshots to ${path.relative(ROOT, OUT_DIR)}/`);
  } finally {
    await browser?.close().catch(() => undefined);
    if (server) await stopServer(server);
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
