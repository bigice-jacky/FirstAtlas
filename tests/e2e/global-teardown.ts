import { promises as fs } from "node:fs";
import { E2E_TMPDIR_ENV, E2E_TMPDIR_OWNER_ENV, isOwnedTmpDir } from "../support/e2e-tmp";

/**
 * Removes the temp dir created by playwright.config.ts for this run (newsletter
 * store + any atomic-write leftovers). Only a dir this runner process created
 * itself — under os.tmpdir(), named `fud-e2e-*` — is ever deleted.
 */
export default async function globalTeardown() {
  const dir = process.env[E2E_TMPDIR_ENV];
  if (!dir) return;
  if (process.env[E2E_TMPDIR_OWNER_ENV] !== String(process.pid) || !isOwnedTmpDir(dir)) {
    console.warn(`[e2e teardown] refusing to remove non-owned dir: ${dir}`);
    return;
  }
  await fs.rm(dir, { recursive: true, force: true });
}
