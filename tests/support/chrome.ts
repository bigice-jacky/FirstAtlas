import fs from "node:fs";

/**
 * Resolves a local Chrome binary so Playwright doesn't need its own browser
 * download. Order: `PLAYWRIGHT_CHROME_PATH`, then `/usr/bin/google-chrome`.
 * Returns `undefined` (→ Playwright's bundled Chromium) when neither exists.
 */
export function resolveChromePath(): string | undefined {
  const candidates = [process.env.PLAYWRIGHT_CHROME_PATH, "/usr/bin/google-chrome"];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  if (process.env.PLAYWRIGHT_CHROME_PATH) {
    console.warn(
      `[playwright] PLAYWRIGHT_CHROME_PATH=${process.env.PLAYWRIGHT_CHROME_PATH} does not exist; using bundled Chromium.`,
    );
  }
  return undefined;
}
