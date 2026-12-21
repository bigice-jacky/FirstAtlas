import os from "node:os";
import path from "node:path";

/** Env var holding the absolute path of the temp dir owned by the current E2E run. */
export const E2E_TMPDIR_ENV = "FUD_E2E_OWNED_TMPDIR";
/** Env var holding the pid of the Playwright runner process that created it. */
export const E2E_TMPDIR_OWNER_ENV = "FUD_E2E_OWNED_TMPDIR_PID";
export const E2E_TMPDIR_PREFIX = "fud-e2e-";

/** True only for a direct child of os.tmpdir() named `fud-e2e-*` (i.e. created via mkdtemp). */
export function isOwnedTmpDir(dir: string): boolean {
  const resolved = path.resolve(dir);
  return (
    path.dirname(resolved) === path.resolve(os.tmpdir()) &&
    path.basename(resolved).startsWith(E2E_TMPDIR_PREFIX) &&
    path.basename(resolved).length > E2E_TMPDIR_PREFIX.length
  );
}
