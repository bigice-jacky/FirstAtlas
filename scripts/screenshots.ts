/**
 * Captures review screenshots into `screenshots-review/`.
 *
 *   npm run build && npm run screenshots
 *
 * If `BASE_URL` is set, that server is used as-is. Otherwise a temporary
 * `next start -H 127.0.0.1 -p <free ephemeral port>` is spawned (requires a prior
 * `npm run build`) with newsletter storage pointed at a temp dir. Either way the
 * script waits for `GET /zh-Hant` to return HTTP 200 before capturing. The server
 * and temp dir are cleaned up on success, failure, and SIGINT/SIGTERM.
 */
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";
import { resolveChromePath } from "../tests/support/chrome";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "screenshots-review");
const READY_TIMEOUT_MS = 60_000;
const FETCH_TIMEOUT_MS = 5_000;

const DESKTOP: BrowserContextOptions = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 };
const MOBILE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

type Shot = {
  file: string;
  path: string;
  context: BrowserContextOptions;
  /** Optional step run after hydration/fonts/images and before capture (e.g. scrolling). */
  prepare?: (page: Page) => Promise<void>;
};

/** Scrolls so the dark newsletter banner is centered in the area below the sticky header + toolbar. */
async function frameNewsletterBanner(page: Page) {
  const banner = page.locator("#newsletter-signup");
  await banner.waitFor({ state: "visible" });
  await page.evaluate(() => {
    const el = document.getElementById("newsletter-signup")!;
    const toolbar = document.querySelector<HTMLElement>("main section.toolbar");
    const covered = toolbar ? toolbar.getBoundingClientRect().height : 0;
    const header = document.querySelector("header.sticky")?.getBoundingClientRect().height ?? 0;
    const top = header + covered;
    const rect = el.getBoundingClientRect();
    const free = window.innerHeight - top;
    window.scrollTo({ top: window.scrollY + rect.top - top - Math.max(0, (free - rect.height) / 2), behavior: "instant" });
  });
  // Sticky elements and lazy content settle after the scroll.
  await page.waitForFunction(() => {
    const r = document.getElementById("newsletter-signup")!.getBoundingClientRect();
    return r.top > 0 && r.bottom < window.innerHeight;
  });
}

/**
 * Scrolls the channel page so the title (h1) and its platform label sit just under the sticky header. In frame at
 * 1280×900: title, the "看實戰案例 ↓" jump link, the full orange promo-rules card, the emerald
 * tips card's heading (its tail is cut — h1 → end of tips card is ~910px, taller than the
 * 836px below the header), and the full sticky sidebar incl. the compact newsletter form.
 */
async function frameDetailEditorial(page: Page) {
  await page.evaluate(() => {
    const h1 = document.querySelector<HTMLElement>("main h1");
    if (!h1) throw new Error("detail title not found");
    const header = document.querySelector("header.sticky")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: window.scrollY + h1.getBoundingClientRect().top - header - 44, behavior: "instant" });
  });
  await page.waitForFunction(() => {
    const header = document.querySelector("header.sticky")?.getBoundingClientRect().bottom ?? 0;
    const h1 = document.querySelector("main h1");
    const jump = document.querySelector('main a[href="#case-study"]');
    const promo = document.querySelector("main .detail section.border-l-orange-500");
    const tips = document.querySelector("main .detail section.border-l-emerald-600 h2");
    const form = document.querySelector("main aside form");
    if (!h1 || !jump || !promo || !tips || !form) return false;
    return [h1, jump, promo, tips, form]
      .map((el) => el.getBoundingClientRect())
      .every((r) => r.top >= header && r.bottom <= window.innerHeight);
  });
}

const SHOTS: Shot[] = [
  { file: "01-directory-zh.png", path: "/zh-Hant", context: DESKTOP },
  // EN first chip "Real customers only" → both the chip and the audience segment show the charcoal active state.
  { file: "02-directory-en-filtered.png", path: "/en?audience=real-customers", context: DESKTOP },
  { file: "03-newsletter-banner-zh.png", path: "/zh-Hant", context: DESKTOP, prepare: frameNewsletterBanner },
  { file: "04-channel-detail-zh.png", path: "/zh-Hant/channels/ptt-ios", context: DESKTOP, prepare: frameDetailEditorial },
  { file: "05-mobile-directory-zh.png", path: "/zh-Hant", context: MOBILE },
];

/** Asks the OS for a free ephemeral port on 127.0.0.1. */
function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      const port = typeof address === "object" && address ? address.port : 0;
      srv.close((err) => (err ? reject(err) : port ? resolve(port) : reject(new Error("Could not allocate a port"))));
    });
  });
}

type Server = { child: ChildProcess; failure: () => Error | null };

/** Polls until `url` answers HTTP 200 (each probe bounded by FETCH_TIMEOUT_MS). */
async function waitForServer(url: string, server: Server | null): Promise<void> {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let last = "no response";
  while (Date.now() < deadline) {
    const failure = server?.failure();
    if (failure) throw failure;
    try {
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      await res.body?.cancel().catch(() => undefined);
      if (res.status === 200) return;
      last = `HTTP ${res.status}`;
      // An external server that answers non-200 is not going to fix itself.
      if (!server && res.status >= 400) break;
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server at ${url} did not return HTTP 200 within ${READY_TIMEOUT_MS / 1000}s (last: ${last})`);
}

function startServer(storagePath: string, port: number): Server {
  if (!fs.existsSync(path.join(ROOT, ".next", "BUILD_ID"))) {
    throw new Error("No production build found. Run `npm run build` first (or set BASE_URL).");
  }
  const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    env: { ...process.env, NEWSLETTER_STORAGE_PATH: storagePath, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let failure: Error | null = null;
  child.on("error", (err) => {
    failure ??= new Error(`Failed to run next start: ${err.message}`);
  });
  child.once("exit", (code, signal) => {
    failure ??= new Error(`next start exited early (${signal ?? `code ${code}`})`);
  });
  child.stderr?.on("data", (chunk: Buffer) => process.stderr.write(`[next] ${chunk.toString()}`));
  return { child, failure: () => failure };
}

function hasExited(child: ChildProcess) {
  return child.exitCode !== null || child.signalCode !== null;
}

async function stopServer(child: ChildProcess): Promise<void> {
  // A child that failed to spawn has no pid and will never emit "exit".
  if (child.pid === undefined || hasExited(child)) return;
  const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
  child.kill("SIGTERM");
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), 5_000);
  });
  try {
    if ((await Promise.race([exited, timeout])) === "timeout" && !hasExited(child)) {
      child.kill("SIGKILL");
      await exited;
    }
  } finally {
    clearTimeout(timer);
  }
}

/** Only remove the two superseded captures. Other review images may belong to the user. */
function removeStaleShots() {
  for (const file of ["03-channel-detail-zh.png", "04-mobile-directory-zh.png"]) {
    fs.rmSync(path.join(OUT_DIR, file), { force: true });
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
      // Directory pages: wait for the interactive client to replace the SSR fallback.
      if (!shot.path.includes("/channels/")) {
        await page.locator('main input[maxlength]').first().waitFor({ state: "visible" });
      }
      // Channel pages: FreshnessBadge renders its status after hydration.
      if (shot.path.includes("/channels/")) {
        await page.locator("main aside dl time + span").first().waitFor({ state: "visible" });
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => {
          img.loading = "eager";
          return img.decode();
        }));
      });
      await shot.prepare?.(page);
      await page.waitForLoadState("networkidle");
      const target = path.join(OUT_DIR, shot.file);
      await page.screenshot({ path: target, fullPage: false, animations: "disabled", caret: "hide" });
      console.log(`✓ ${path.relative(ROOT, target)}  (${url})`);
    } finally {
      await context.close();
    }
  }
  removeStaleShots();
}

async function main() {
  const external = process.env.BASE_URL?.trim();
  const tmpDir = external ? null : fs.mkdtempSync(path.join(os.tmpdir(), "first-users-screens-"));
  let server: Server | null = null;
  let browser: Browser | null = null;

  // Idempotent: shared by the normal `finally` path and the signal handler.
  let cleanupPromise: Promise<void> | null = null;
  const cleanup = () =>
    (cleanupPromise ??= (async () => {
      await browser?.close().catch(() => undefined);
      if (server) await stopServer(server.child).catch(() => undefined);
      if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
    })());

  const onSignal = (signal: NodeJS.Signals) => {
    console.error(`\nReceived ${signal}, cleaning up …`);
    void cleanup().finally(() => process.exit(signal === "SIGINT" ? 130 : 143));
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);

  try {
    let baseUrl = external;
    if (!baseUrl) {
      const port = await getFreePort();
      baseUrl = `http://127.0.0.1:${port}`;
      server = startServer(path.join(tmpDir!, "subscribers.json"), port);
      console.log(`Starting temporary server at ${baseUrl} …`);
    }
    await waitForServer(new URL("/zh-Hant", baseUrl).toString(), server);

    const executablePath = resolveChromePath();
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : {}),
      // Playwright's own signal handlers would kill the browser and exit the process
      // before our awaited cleanup stops the server; let `onSignal` own shutdown.
      handleSIGINT: false,
      handleSIGTERM: false,
      handleSIGHUP: false,
    });
    await capture(browser, baseUrl);
    console.log(`Saved ${SHOTS.length} screenshots to ${path.relative(ROOT, OUT_DIR)}/`);
  } finally {
    await cleanup();
    process.off("SIGINT", onSignal);
    process.off("SIGTERM", onSignal);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
