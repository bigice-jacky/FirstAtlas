/**
 * Imports verified channels from a research export (`channels.json`) into
 * `data/channels/<slug>.json`, one file per channel.
 *
 * Usage:
 *   npm run import:data                 # reads ./channels.json
 *   npm run import:data -- path/to.json # reads a custom file
 *
 * Guarantees:
 * - Every field is mapped verbatim; no text is invented (anti-removal tips go
 *   into `antiRemovalTips.guidance`, never into synthesized dos / donts).
 * - Every converted channel is validated with `ChannelSchema` before anything
 *   is written; on any error nothing on disk changes.
 * - Stale `data/channels/*.json` files not in the import set are removed.
 * - Idempotent: output is deterministic, and unchanged files are not rewritten.
 *
 * Set CHANNELS_DIR to write somewhere other than data/channels. It must not be
 * blank, the working directory, one of its parents, or the filesystem root.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ChannelSchema,
  type AudienceType,
  type ChannelInput,
  type LocaleRegion,
  type LocalizedList,
  type LocalizedText,
  type ProductType,
  type PromoFriendliness,
} from "../src/lib/schema";

/**
 * Resolves and verifies the output directory. Because stale `*.json` files in
 * this directory are deleted, refuse anything that could point at the repo
 * root, one of its ancestors, or the filesystem root.
 */
function resolveChannelsDir(): string {
  const raw = process.env.CHANNELS_DIR;
  if (raw !== undefined && raw.trim() === "") {
    throw new Error("CHANNELS_DIR is set but blank; unset it or point it at a dedicated channels directory.");
  }
  const dir = path.resolve(raw ?? path.join(process.cwd(), "data", "channels"));
  const cwd = path.resolve(process.cwd());
  const isAncestorOrSelf = (candidate: string, of: string) => {
    const relative = path.relative(candidate, of);
    return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
  };
  if (dir === path.parse(dir).root) {
    throw new Error(`CHANNELS_DIR resolves to the filesystem root (${dir}); refusing to prune files there.`);
  }
  if (isAncestorOrSelf(dir, cwd)) {
    throw new Error(`CHANNELS_DIR (${dir}) is the working directory or one of its parents; refusing to prune files there.`);
  }
  return dir;
}
const DEFAULT_SOURCE = path.join(process.cwd(), "channels.json");

/* -------------------------------------------------------------------------- */
/*                          Source format & mappings                          */
/* -------------------------------------------------------------------------- */

const PRODUCT_TYPE_MAP = {
  SaaS: "saas",
  "Mobile App": "mobile-app",
  "AI Tool": "ai-tool",
  "Developer Tool": "devtool",
  "Consumer App": "consumer",
  B2B: "b2b",
  "Content/Creator": "content-creator",
} as const satisfies Record<string, ProductType>;

const AUDIENCE_MAP = {
  end_users: "real-customers",
  builders: "builders",
  mixed: "mixed",
} as const satisfies Record<string, AudienceType>;

const REGION_MAP = {
  global_en: "global-en",
  zh_hant_tw: "zh-TW",
} as const satisfies Record<string, LocaleRegion>;

const PROMO_MAP = {
  high: "high",
  medium: "medium",
  low: "strict",
} as const satisfies Record<string, PromoFriendliness>;

const keysOf = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const SourceText = z.strictObject({ "zh-Hant": z.string(), en: z.string() });

const SourceChannel = z.strictObject({
  id: z.string(),
  name: SourceText,
  url: z.string(),
  platform_type: z.string(),
  product_types: z.array(z.enum(keysOf(PRODUCT_TYPE_MAP))),
  audience_type: z.enum(keysOf(AUDIENCE_MAP)),
  language_region: z.enum(keysOf(REGION_MAP)),
  cost: z.string(),
  self_promo_friendliness: z.enum(keysOf(PROMO_MAP)),
  summary: SourceText,
  target_audience: SourceText,
  promo_rules: SourceText,
  anti_ban_tips: SourceText,
  case_study: z.strictObject({
    summary_zh: z.string(),
    summary_en: z.string(),
    url: z.string().nullable().optional(),
  }),
  last_verified_date: z.string(),
});

const SourceFile = z.object({
  version: z.string().optional(),
  last_updated: z.string().optional(),
  total_count: z.number().int().optional(),
  // min(1): an empty import must never prune every existing channel file.
  channels: z.array(z.unknown()).min(1, "channels must contain at least one entry"),
});

type SourceChannel = z.infer<typeof SourceChannel>;

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const ITEM_SEPARATOR = /[;；]/;

/** Splits on `;` / `；` into trimmed, non-empty items; verifies no text is lost. */
function splitItems(text: string): string[] {
  const items = text
    .split(ITEM_SEPARATOR)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const strip = (s: string) => s.replace(/[\s;；]+/g, "");
  if (strip(items.join("")) !== strip(text)) {
    throw new Error(`splitItems lost text while splitting: ${JSON.stringify(text)}`);
  }
  return items;
}

const text = (t: z.infer<typeof SourceText>): LocalizedText => ({ zhHant: t["zh-Hant"].trim(), en: t.en.trim() });

const list = (t: z.infer<typeof SourceText>): LocalizedList => ({
  zhHant: splitItems(t["zh-Hant"]),
  en: splitItems(t.en),
});

const unique = <T>(values: T[]): T[] => [...new Set(values)];

function toTag(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* -------------------------------------------------------------------------- */
/*                                  Mapping                                   */
/* -------------------------------------------------------------------------- */

function convertChannel(src: SourceChannel): ChannelInput {
  const productTypes = unique(src.product_types.map((p) => PRODUCT_TYPE_MAP[p]));
  const localeRegion = REGION_MAP[src.language_region];
  const caseUrl = src.case_study.url?.trim();

  return {
    slug: src.id,
    name: text(src.name),
    url: src.url,
    platform: src.platform_type as ChannelInput["platform"],
    audienceType: AUDIENCE_MAP[src.audience_type],
    productTypes,
    localeRegion,
    pricing: src.cost as ChannelInput["pricing"],
    promoFriendliness: PROMO_MAP[src.self_promo_friendliness],
    summary: text(src.summary),
    targetAudience: text(src.target_audience),
    promoRules: list(src.promo_rules),
    antiRemovalTips: { guidance: list(src.anti_ban_tips) },
    caseStudies: [
      {
        summary: { zhHant: src.case_study.summary_zh.trim(), en: src.case_study.summary_en.trim() },
        ...(caseUrl ? { sourceUrl: caseUrl } : {}),
        isExample: false,
      },
    ],
    tags: unique([src.id, src.platform_type, ...productTypes, localeRegion].map(toTag).filter(Boolean)),
    lastVerifiedAt: src.last_verified_date,
    sampleData: false,
  };
}

function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
}

/* -------------------------------------------------------------------------- */
/*                                    Main                                    */
/* -------------------------------------------------------------------------- */

function main(): number {
  let CHANNELS_DIR: string;
  try {
    CHANNELS_DIR = resolveChannelsDir();
  } catch (err) {
    console.error(`✗ ${(err as Error).message}`);
    return 1;
  }
  const sourcePath = path.resolve(process.argv[2] ?? DEFAULT_SOURCE);
  const rel = (p: string) => path.relative(process.cwd(), p) || ".";
  console.log(`Importing ${rel(sourcePath)} → ${rel(CHANNELS_DIR)}\n`);

  let rawFile: unknown;
  try {
    rawFile = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  } catch (err) {
    console.error(`✗ Cannot read ${sourcePath}: ${(err as Error).message}`);
    return 1;
  }

  const file = SourceFile.safeParse(rawFile);
  if (!file.success) {
    console.error(`✗ Unexpected source format:\n  - ${formatIssues(file.error).join("\n  - ")}`);
    return 1;
  }
  if (file.data.total_count !== undefined && file.data.total_count !== file.data.channels.length) {
    console.error(`✗ total_count (${file.data.total_count}) does not match channels.length (${file.data.channels.length}).`);
    return 1;
  }

  // Convert + validate everything before touching the filesystem.
  const outputs = new Map<string, string>();
  const errors: string[] = [];
  file.data.channels.forEach((raw, index) => {
    const label = `channels[${index}]${typeof (raw as { id?: unknown })?.id === "string" ? ` (${(raw as { id: string }).id})` : ""}`;
    const src = SourceChannel.safeParse(raw);
    if (!src.success) {
      errors.push(...formatIssues(src.error).map((e) => `${label} source.${e}`));
      return;
    }
    let converted: ChannelInput;
    try {
      converted = convertChannel(src.data);
    } catch (err) {
      errors.push(`${label}: ${(err as Error).message}`);
      return;
    }
    const result = ChannelSchema.safeParse(converted);
    if (!result.success) {
      errors.push(...formatIssues(result.error).map((e) => `${label} ${e}`));
      return;
    }
    if (outputs.has(converted.slug)) {
      errors.push(`${label}: duplicate slug "${converted.slug}"`);
      return;
    }
    // Write the converted input (not the parsed output) so stored JSON stays minimal and explicit.
    outputs.set(converted.slug, `${JSON.stringify(converted, null, 2)}\n`);
  });

  if (errors.length > 0) {
    console.error(`✗ ${errors.length} error(s); nothing was written:`);
    for (const e of errors) console.error(`  - ${e}`);
    return 1;
  }

  fs.mkdirSync(CHANNELS_DIR, { recursive: true });

  let created = 0;
  let updated = 0;
  let unchanged = 0;
  for (const [slug, content] of [...outputs].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const target = path.join(CHANNELS_DIR, `${slug}.json`);
    const existing = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
    if (existing === content) {
      unchanged++;
      continue;
    }
    // Write to a temp file then rename so a concurrent build never reads a half-written file.
    const tmp = `${target}.tmp-${process.pid}`;
    let renamed = false;
    try {
      fs.writeFileSync(tmp, content, "utf8");
      fs.renameSync(tmp, target);
      renamed = true;
    } finally {
      if (!renamed) fs.rmSync(tmp, { force: true });
    }
    if (existing === null) {
      created++;
      console.log(`  + ${slug}.json`);
    } else {
      updated++;
      console.log(`  ~ ${slug}.json`);
    }
  }

  let removed = 0;
  for (const entry of fs.readdirSync(CHANNELS_DIR, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const f = entry.name;
    // Only prune regular *.json files directly inside the verified channels directory.
    if (!entry.isFile() || !f.toLowerCase().endsWith(".json")) continue;
    if (outputs.has(f.slice(0, -".json".length))) continue;
    fs.rmSync(path.join(CHANNELS_DIR, f));
    removed++;
    console.log(`  - ${f} (stale)`);
  }

  console.log(
    `\n✓ Imported ${outputs.size} channel(s): ${created} created, ${updated} updated, ${unchanged} unchanged, ${removed} stale removed.`,
  );
  return 0;
}

process.exit(main());
