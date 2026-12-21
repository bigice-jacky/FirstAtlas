/**
 * Server-only channel loader. Reads & validates `data/channels/*.json` at
 * build / request time. For client components, import the pure helpers from
 * `./channel-filters` instead (this module uses `node:fs`).
 */
import fs from "node:fs";
import path from "node:path";
import { ChannelSchema, type Channel } from "./schema";
import { rankRelatedChannels, sortChannels } from "./channel-filters";

export {
  filterChannels,
  hasActiveFilters,
  parseFilterParams,
  serializeFilterParams,
  emptyFilterParams,
  matchesQuery,
  sortChannels,
  compareChannels,
  FILTER_QUERY_KEYS,
  type ChannelFilterParams,
  type SearchParamsInput,
} from "./channel-filters";

export const CHANNELS_DIR = path.join(process.cwd(), "data", "channels");

let cache: Channel[] | null = null;

function loadChannelsFromDisk(dir: string): Channel[] {
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const channels: Channel[] = [];
  const seen = new Set<string>();
  for (const file of files) {
    const fullPath = path.join(dir, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    } catch (err) {
      throw new Error(`Invalid JSON in ${file}: ${(err as Error).message}`);
    }
    const result = ChannelSchema.safeParse(raw);
    if (!result.success) {
      const issues = result.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
      throw new Error(`Invalid channel data in ${file}: ${issues}`);
    }
    const channel = result.data;
    if (`${channel.slug}.json` !== file) {
      throw new Error(`Filename ${file} does not match slug "${channel.slug}"`);
    }
    if (seen.has(channel.slug)) throw new Error(`Duplicate slug "${channel.slug}"`);
    seen.add(channel.slug);
    channels.push(channel);
  }
  return sortChannels(channels);
}

/** All channels, validated and deterministically sorted. Cached per process in production. */
export function getAllChannels(): Channel[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  cache = loadChannelsFromDisk(CHANNELS_DIR);
  return cache;
}

export function getChannelBySlug(slug: string): Channel | null {
  return getAllChannels().find((c) => c.slug === slug) ?? null;
}

export function getRelatedChannels(channel: Channel, limit = 3): Channel[] {
  return rankRelatedChannels(channel, getAllChannels(), limit);
}

/** Most recent `lastVerifiedAt` across all channels, or null when empty. */
export function getLatestVerifiedDate(channels: readonly Channel[] = getAllChannels()): string | null {
  return channels.reduce<string | null>((max, c) => (max === null || c.lastVerifiedAt > max ? c.lastVerifiedAt : max), null);
}
