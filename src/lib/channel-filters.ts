/**
 * Pure, client-safe filtering & sorting logic (no Node.js imports).
 * Client components should import from here; server code can use `./channels`.
 */
import {
  AUDIENCE_TYPES,
  LOCALE_REGIONS,
  PLATFORMS,
  PRICING_TYPES,
  PRODUCT_TYPES,
  PROMO_FRIENDLINESS,
  type AudienceType,
  type Channel,
  type LocaleRegion,
  type LocalizedList,
  type LocalizedText,
  type Platform,
  type Pricing,
  type ProductType,
  type PromoFriendliness,
} from "./schema";

export interface ChannelFilterParams {
  q: string;
  audienceType: AudienceType[];
  platform: Platform[];
  productType: ProductType[];
  localeRegion: LocaleRegion[];
  pricing: Pricing[];
  promoFriendliness: PromoFriendliness[];
}

type ListKey = Exclude<keyof ChannelFilterParams, "q">;

/** Query-string key for each filter field + its allowed values (stable order). */
const LIST_FIELDS: { [K in ListKey]: { param: string; values: readonly ChannelFilterParams[K][number][] } } = {
  audienceType: { param: "audience", values: AUDIENCE_TYPES },
  platform: { param: "platform", values: PLATFORMS },
  productType: { param: "product", values: PRODUCT_TYPES },
  localeRegion: { param: "region", values: LOCALE_REGIONS },
  pricing: { param: "pricing", values: PRICING_TYPES },
  promoFriendliness: { param: "promo", values: PROMO_FRIENDLINESS },
};

const LIST_KEYS = Object.keys(LIST_FIELDS) as ListKey[];

export const FILTER_QUERY_KEYS = {
  q: "q",
  ...Object.fromEntries(LIST_KEYS.map((k) => [k, LIST_FIELDS[k].param])),
} as Record<keyof ChannelFilterParams, string>;

export const MAX_QUERY_LENGTH = 100;

function normalizeQuery(q: string) {
  return q.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
}

export type SearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | null
  | undefined;

export function emptyFilterParams(): ChannelFilterParams {
  return { q: "", audienceType: [], platform: [], productType: [], localeRegion: [], pricing: [], promoFriendliness: [] };
}

function readAll(input: SearchParamsInput, key: string): string[] {
  if (!input) return [];
  let raw: string[];
  if (input instanceof URLSearchParams) {
    raw = input.getAll(key);
  } else {
    const value = input[key];
    raw = value === undefined ? [] : Array.isArray(value) ? value : [value];
  }
  // Accept both repeated keys (?platform=a&platform=b) and comma lists (?platform=a,b).
  return raw.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
}

function pickAllowed<T extends string>(values: string[], allowed: readonly T[]): T[] {
  const set = new Set(values);
  // Preserve canonical enum order and drop unknown / duplicate values.
  return allowed.filter((v) => set.has(v));
}

/** Parses URL search params into normalized, validated filter params. Unknown values are dropped. */
export function parseFilterParams(input: SearchParamsInput): ChannelFilterParams {
  const params = emptyFilterParams();
  params.q = normalizeQuery(readAll(input, "q").join(" "));
  for (const key of LIST_KEYS) {
    const { param, values } = LIST_FIELDS[key];
    (params[key] as string[]) = pickAllowed(readAll(input, param), values as readonly string[]);
  }
  return params;
}

/** Serializes filter params to a canonical query string (without leading `?`). */
export function serializeFilterParams(params: Partial<ChannelFilterParams>): string {
  const sp = new URLSearchParams();
  const q = normalizeQuery(params.q ?? "");
  if (q) sp.set("q", q);
  for (const key of LIST_KEYS) {
    const { param, values } = LIST_FIELDS[key];
    const selected = pickAllowed((params[key] ?? []) as string[], values as readonly string[]);
    if (selected.length > 0) sp.set(param, selected.join(","));
  }
  return sp.toString();
}

export function hasActiveFilters(params: ChannelFilterParams): boolean {
  return params.q.trim().length > 0 || LIST_KEYS.some((k) => params[k].length > 0);
}

function localizedText(text: LocalizedText | undefined): string[] {
  return text ? [text.zhHant, text.en] : [];
}

function localizedListText(list: LocalizedList | undefined): string[] {
  return list ? [...list.zhHant, ...list.en] : [];
}

/** Lower-cased haystack containing every searchable field in both languages. */
export function buildSearchText(channel: Channel): string {
  const parts: string[] = [
    channel.slug,
    channel.platform,
    channel.name.zhHant,
    channel.name.en,
    channel.summary.zhHant,
    channel.summary.en,
    channel.targetAudience.zhHant,
    channel.targetAudience.en,
    ...channel.promoRules.zhHant,
    ...channel.promoRules.en,
    ...localizedListText(channel.antiRemovalTips.guidance),
    ...localizedListText(channel.antiRemovalTips.dos),
    ...localizedListText(channel.antiRemovalTips.donts),
    ...channel.caseStudies.flatMap((cs) => [
      ...localizedText(cs.title),
      ...localizedText(cs.summary),
      ...localizedText(cs.takeaway),
    ]),
    ...channel.tags,
  ];
  return parts.join("\n").toLocaleLowerCase();
}

const searchCache = new WeakMap<Channel, string>();

function searchTextFor(channel: Channel): string {
  let text = searchCache.get(channel);
  if (text === undefined) {
    text = buildSearchText(channel);
    searchCache.set(channel, text);
  }
  return text;
}

/** True when every whitespace-separated term of `q` appears in the channel (case-insensitive). */
export function matchesQuery(channel: Channel, q: string): boolean {
  const terms = q.toLocaleLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = searchTextFor(channel);
  return terms.every((term) => haystack.includes(term));
}

function matchesRegion(channel: Channel, selected: LocaleRegion[]): boolean {
  if (selected.length === 0) return true;
  if (selected.includes(channel.localeRegion)) return true;
  // A "both" channel serves zh-TW and global-en audiences alike.
  return channel.localeRegion === "both" && selected.some((r) => r === "zh-TW" || r === "global-en");
}

/**
 * Filters channels. Within one field values are OR-ed; across fields they are AND-ed.
 * Input order is preserved.
 */
export function filterChannels(channels: readonly Channel[], params: ChannelFilterParams): Channel[] {
  return channels.filter(
    (c) =>
      (params.audienceType.length === 0 || params.audienceType.includes(c.audienceType)) &&
      (params.platform.length === 0 || params.platform.includes(c.platform)) &&
      (params.productType.length === 0 || c.productTypes.some((p) => params.productType.includes(p))) &&
      matchesRegion(c, params.localeRegion) &&
      (params.pricing.length === 0 || params.pricing.includes(c.pricing)) &&
      (params.promoFriendliness.length === 0 || params.promoFriendliness.includes(c.promoFriendliness)) &&
      matchesQuery(c, params.q),
  );
}

const AUDIENCE_ORDER: Record<AudienceType, number> = { "real-customers": 0, mixed: 1, builders: 2 };

/** Deterministic order: real-customers → mixed → builders, then lastVerifiedAt desc, then slug asc. */
export function compareChannels(a: Channel, b: Channel): number {
  const byAudience = AUDIENCE_ORDER[a.audienceType] - AUDIENCE_ORDER[b.audienceType];
  if (byAudience !== 0) return byAudience;
  if (a.lastVerifiedAt !== b.lastVerifiedAt) return a.lastVerifiedAt < b.lastVerifiedAt ? 1 : -1;
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

export function sortChannels(channels: readonly Channel[]): Channel[] {
  return [...channels].sort(compareChannels);
}

/** Scores similarity between two channels; higher is more related. */
function relatedScore(base: Channel, other: Channel): number {
  let score = 0;
  score += other.productTypes.filter((p) => base.productTypes.includes(p)).length * 2;
  if (other.audienceType === base.audienceType) score += 3;
  if (other.localeRegion === base.localeRegion || other.localeRegion === "both" || base.localeRegion === "both") score += 2;
  if (other.platform === base.platform) score += 1;
  score += other.tags.filter((t) => base.tags.includes(t)).length;
  return score;
}

export function rankRelatedChannels(channel: Channel, all: readonly Channel[], limit = 3): Channel[] {
  if (limit <= 0) return [];
  return all
    .filter((c) => c.slug !== channel.slug)
    .map((c) => ({ c, score: relatedScore(channel, c) }))
    .sort((a, b) => b.score - a.score || compareChannels(a.c, b.c))
    .slice(0, limit)
    .map(({ c }) => c);
}

/* -------------------------------------------------------------------------- */
/*                        Facet availability & counting                       */
/* -------------------------------------------------------------------------- */

export type FilterFacetKey = ListKey;
export type AvailableFacetValues = { [K in ListKey]: ChannelFilterParams[K] };

function channelFacetValues(channel: Channel, key: ListKey): readonly string[] {
  switch (key) {
    case "productType":
      return channel.productTypes;
    default:
      return [channel[key]];
  }
}

/**
 * Filter option values that match at least one channel, per facet, in canonical enum order.
 * Use it to hide options that would always return 0 results (e.g. X, Discord, `both`).
 * Include current and remembered selections so unticking a URL-only value preserves focus.
 */
export function getAvailableFacetValues(
  channels: readonly Channel[],
  ...selections: Partial<ChannelFilterParams>[]
): AvailableFacetValues {
  const out = {} as Record<ListKey, string[]>;
  for (const key of LIST_KEYS) {
    const present = new Set<string>(channels.flatMap((c) => channelFacetValues(c, key)));
    for (const selected of selections) {
      for (const v of selected[key] ?? []) present.add(v);
    }
    out[key] = (LIST_FIELDS[key].values as readonly string[]).filter((v) => present.has(v));
  }
  return out as AvailableFacetValues;
}

/** Facets rendered inside the "進階篩選 / More filters" drawer (DirectoryClient order). */
export const ADVANCED_FILTER_KEYS = ["productType", "localeRegion", "pricing", "promoFriendliness", "platform"] as const satisfies readonly ListKey[];

/**
 * Values exposed as quick-filter buttons above the toolbar (audience segmented buttons and the
 * "台灣繁中 / Taiwan" region button). They are visible there, so the advanced badge ignores them.
 */
export const QUICK_FILTER_VALUES: { readonly [K in ListKey]?: readonly ChannelFilterParams[K][number][] } = {
  audienceType: AUDIENCE_TYPES,
  localeRegion: ["zh-TW"],
};

/**
 * Number of selected values that only the advanced drawer exposes — the count for its badge.
 * E.g. region=zh-TW alone (set by the quick button) → 0; region=global-en (drawer only) → 1.
 */
export function countAdvancedFilters(params: ChannelFilterParams): number {
  let count = 0;
  for (const key of ADVANCED_FILTER_KEYS) {
    const quick = (QUICK_FILTER_VALUES[key] ?? []) as readonly string[];
    count += (params[key] as string[]).filter((v) => !quick.includes(v)).length;
  }
  return count;
}

/** Counts shown on the directory quick-filter pills, given the other active filters. */
export interface QuickFilterCounts {
  all: number;
  realCustomers: number;
  mixed: number;
  builders: number;
  taiwan: number;
}

/**
 * Live counts for the quick-filter pills. Each audience / Taiwan count is the
 * number of channels that would match if that pill were selected, keeping every
 * other active filter (search, the other quick filter, advanced facets).
 * "All" stays at the full directory size because that button resets every filter.
 */
export function getQuickFilterCounts(
  channels: readonly Channel[],
  params: ChannelFilterParams,
): QuickFilterCounts {
  const withoutAudience: ChannelFilterParams = { ...params, audienceType: [] };
  const withoutTaiwan: ChannelFilterParams = {
    ...params,
    localeRegion: params.localeRegion.filter((region) => region !== "zh-TW"),
  };
  return {
    all: channels.length,
    realCustomers: filterChannels(channels, { ...withoutAudience, audienceType: ["real-customers"] }).length,
    mixed: filterChannels(channels, { ...withoutAudience, audienceType: ["mixed"] }).length,
    builders: filterChannels(channels, { ...withoutAudience, audienceType: ["builders"] }).length,
    taiwan: filterChannels(channels, { ...withoutTaiwan, localeRegion: ["zh-TW"] }).length,
  };
}
