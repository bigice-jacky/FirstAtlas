/**
 * Validates every channel file in data/channels/ against ChannelSchema.
 * Usage: npm run validate:data  (exits 1 on any error)
 */
import fs from "node:fs";
import path from "node:path";
import { ChannelSchema } from "../src/lib/schema";

const CHANNELS_DIR = path.resolve(process.env.CHANNELS_DIR ?? path.join(process.cwd(), "data", "channels"));

interface FileReport {
  file: string;
  errors: string[];
}

function main(): number {
  console.log(`Validating channel data in ${path.relative(process.cwd(), CHANNELS_DIR) || "."}\n`);

  if (!fs.existsSync(CHANNELS_DIR) || !fs.statSync(CHANNELS_DIR).isDirectory()) {
    console.error(`✗ Directory not found: ${CHANNELS_DIR}`);
    return 1;
  }

  const files = fs
    .readdirSync(CHANNELS_DIR)
    .filter((f) => f.toLowerCase().endsWith(".json") && fs.statSync(path.join(CHANNELS_DIR, f)).isFile())
    .sort();

  if (files.length === 0) {
    console.error("✗ No channel files (*.json) found. At least one is required.");
    return 1;
  }

  const reports: FileReport[] = [];
  const slugOwners = new Map<string, string>();

  for (const file of files) {
    const report: FileReport = { file, errors: [] };
    reports.push(report);

    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(CHANNELS_DIR, file), "utf8"));
    } catch (err) {
      report.errors.push(`invalid JSON: ${(err as Error).message}`);
      continue;
    }

    const result = ChannelSchema.safeParse(raw);
    if (!result.success) {
      for (const issue of result.error.issues) {
        report.errors.push(`${issue.path.join(".") || "(root)"}: ${issue.message}`);
      }
      continue;
    }

    const { slug } = result.data;
    if (file !== `${slug}.json`) {
      report.errors.push(`filename must be "${slug}.json" to match slug "${slug}"`);
    }
    const owner = slugOwners.get(slug);
    if (owner) {
      report.errors.push(`duplicate slug "${slug}" (also used by ${owner})`);
    } else {
      slugOwners.set(slug, file);
    }
  }

  let failed = 0;
  for (const r of reports) {
    if (r.errors.length === 0) {
      console.log(`  ✓ ${r.file}`);
    } else {
      failed++;
      console.log(`  ✗ ${r.file}`);
      for (const e of r.errors) console.log(`      - ${e}`);
    }
  }

  console.log("");
  if (failed > 0) {
    console.error(`✗ ${failed} of ${files.length} channel file(s) failed validation.`);
    return 1;
  }
  console.log(`✓ All ${files.length} channel file(s) are valid (${slugOwners.size} unique slugs).`);
  return 0;
}

process.exit(main());
