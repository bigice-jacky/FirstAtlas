import { promises as fs } from "node:fs";
import path from "node:path";

/** Removes the temp newsletter store (and any leftover atomic-write temp files). */
export default async function globalTeardown() {
  const file = process.env.E2E_NEWSLETTER_STORAGE_PATH;
  if (!file) return;
  await fs.rm(file, { force: true });
  const dir = path.dirname(file);
  const prefix = `.${path.basename(file)}.`;
  const leftovers = (await fs.readdir(dir).catch(() => [] as string[])).filter((f) => f.startsWith(prefix));
  await Promise.all(leftovers.map((f) => fs.rm(path.join(dir, f), { force: true })));
}
