/**
 * Pure, client-safe helpers for the Plan B "摺頁地圖" (Folded Map) UI.
 * No Node.js imports — safe to use from client components.
 */
import { compareChannels, rankRelatedChannels } from "./channel-filters";
import { getDictionary, type Locale } from "./i18n";
import type { Channel } from "./schema";

export type FoldIndex = 1 | 2 | 3;
export type MapFolds = [Channel[], Channel[], Channel[]];

/** True when at least one case study links to a real, public source. */
export function hasRealCaseStudy(channel: Channel): boolean {
  return channel.caseStudies.some((cs) => Boolean(cs.sourceUrl));
}

const isGlobalEn = (c: Channel) => c.localeRegion === "global-en";

export interface DirectoryStats {
  total: number;
  realCustomers: number;
  mixed: number;
  builders: number;
  /** Channels in fold 1: `localeRegion !== "global-en"` (zh-TW and both). */
  taiwan: number;
  globalEn: number;
  withCaseStudy: number;
  withoutCaseStudy: number;
  /** Most recent `lastVerifiedAt` (YYYY-MM-DD), or null when there are no channels. */
  latestVerifiedDate: string | null;
}

export function getDirectoryStats(channels: readonly Channel[]): DirectoryStats {
  const stats: DirectoryStats = {
    total: channels.length,
    realCustomers: 0,
    mixed: 0,
    builders: 0,
    taiwan: 0,
    globalEn: 0,
    withCaseStudy: 0,
    withoutCaseStudy: 0,
    latestVerifiedDate: null,
  };
  for (const c of channels) {
    if (c.audienceType === "real-customers") stats.realCustomers++;
    else if (c.audienceType === "mixed") stats.mixed++;
    else stats.builders++;
    if (isGlobalEn(c)) stats.globalEn++;
    else stats.taiwan++;
    if (hasRealCaseStudy(c)) stats.withCaseStudy++;
    else stats.withoutCaseStudy++;
    if (stats.latestVerifiedDate === null || c.lastVerifiedAt > stats.latestVerifiedDate) {
      stats.latestVerifiedDate = c.lastVerifiedAt;
    }
  }
  return stats;
}

/* -------------------------------------------------------------------------- */
/*                                    Folds                                   */
/* -------------------------------------------------------------------------- */

/** Fold 1 · Taiwan / zh-Hant — template order. */
const FOLD1_ORDER = [
  "ptt-ios",
  "ptt-android",
  "ptt-mac",
  "ptt-ezsoft",
  "ptt-soft-job",
  "indie-hackers-taiwan",
  "ithome-ithome-helper",
  "threads-zh-indie-dev",
  "vocus-indie-dev-tag",
] as const;

/** Fold 2 · Global Directories — template order. */
const FOLD2_ORDER = [
  "product-hunt",
  "betalist",
  "alternativeto",
  "theresanaiforthat",
  "future-tools",
  "microlaunch",
  "uneed",
  "devhunt",
  "fazier",
] as const;

/** Fold 3 · Global Communities — template order. */
const FOLD3_ORDER = [
  "reddit-iosapps",
  "reddit-macapps",
  "reddit-smallbusiness",
  "hacker-news-show-hn",
  "indie-hackers",
  "peerlist-launchpad",
  "reddit-sideproject",
  "reddit-saas",
  "reddit-vibecoding",
] as const;

/** Preferred slugs first (in template order), then any remaining channels via `compareChannels`. */
function orderByTemplate(channels: readonly Channel[], preferred: readonly string[]): Channel[] {
  const bySlug = new Map(channels.map((c) => [c.slug, c]));
  const head = preferred.flatMap((slug) => {
    const c = bySlug.get(slug);
    return c ? [c] : [];
  });
  const preferredSet = new Set<string>(preferred);
  const tail = channels.filter((c) => !preferredSet.has(c.slug)).sort(compareChannels);
  return [...head, ...tail];
}

/**
 * Fold a channel belongs to, derived from data fields only (so new channels always land somewhere):
 * 1 = Taiwan / zh-Hant (`localeRegion !== "global-en"`),
 * 2 = global directories (`global-en` + `platform === "directory"`),
 * 3 = global discussion communities (every other `global-en` channel).
 */
export function classifyFold(channel: Channel): FoldIndex {
  if (!isGlobalEn(channel)) return 1;
  return channel.platform === "directory" ? 2 : 3;
}

/**
 * Splits channels into the three folds of the map (see `classifyFold`). Within a fold, known
 * slugs keep the template order; unknown slugs are appended via `compareChannels`.
 */
export function getMapFolds(channels: readonly Channel[]): MapFolds {
  const pick = (n: FoldIndex) => channels.filter((c) => classifyFold(c) === n);
  return [
    orderByTemplate(pick(1), FOLD1_ORDER),
    orderByTemplate(pick(2), FOLD2_ORDER),
    orderByTemplate(pick(3), FOLD3_ORDER),
  ];
}

/**
 * Localized fold label. With `count`: map caption, e.g. "第 2 摺 · 全球發表目錄 · 9" /
 * "Fold 2 · Global Directories · 9". Without `count`: breadcrumb form, e.g. "Fold 2 · Global Directories".
 * Pass the computed fold length as `count` (e.g. `getMapFolds(channels)[i].length`); never hardcode it.
 */
export function getFoldLabel(fold: FoldIndex, locale: Locale, count?: number): string {
  const copy = getDictionary(locale).foldedMap;
  const name = copy.foldNames[fold - 1];
  return count === undefined ? copy.detail.crumbFold(fold, name) : copy.hero.foldCaption(fold, name, count);
}

/** Preferred home "featured" channel per locale (hero "Start with …" CTA, map ◎ marker, zoom section). */
const FEATURED_SLUG: Record<Locale, string> = { "zh-Hant": "ptt-ios", en: "reddit-macapps" };

/**
 * The home page's featured channel for `locale`. zh-Hant → `ptt-ios`; en → `reddit-macapps`.
 * If the preferred slug is missing, falls back deterministically (via `compareChannels`) to the
 * best real-customer channel in the locale's market (zh-Hant: fold 1, en: global-en), preferring
 * ones with a sourced case study, then any channel of that market, then any channel; `null` when empty.
 */
export function getFeaturedChannel(channels: readonly Channel[], locale: Locale): Channel | null {
  const preferred = channels.find((c) => c.slug === FEATURED_SLUG[locale]);
  if (preferred) return preferred;
  const inMarket = (c: Channel) => (locale === "en" ? isGlobalEn(c) : !isGlobalEn(c));
  const ranked = [...channels].sort(
    (a, b) =>
      Number(inMarket(b)) - Number(inMarket(a)) ||
      Number(b.audienceType === "real-customers") - Number(a.audienceType === "real-customers") ||
      Number(hasRealCaseStudy(b)) - Number(hasRealCaseStudy(a)) ||
      compareChannels(a, b),
  );
  return ranked[0] ?? null;
}

/** Which fold (1-based) contains `slug`; `null` when `slug` is not in `channels`. */
export function getChannelFoldIndex(slug: string, channels: readonly Channel[]): FoldIndex | null {
  const folds = getMapFolds(channels);
  const idx = folds.findIndex((fold) => fold.some((c) => c.slug === slug));
  return idx === -1 ? null : ((idx + 1) as FoldIndex);
}

/**
 * Related channels from the same fold only (never topped up from other folds, so a sparse
 * fold may return fewer than `limit`). Returns `[]` when `channel` is not in `channels`.
 */
export function getSameFoldNeighbors(channel: Channel, channels: readonly Channel[], limit = 3): Channel[] {
  if (limit <= 0) return [];
  const foldIndex = getChannelFoldIndex(channel.slug, channels);
  if (foldIndex === null) return [];
  const fold = getMapFolds(channels)[foldIndex - 1];
  return rankRelatedChannels(channel, fold, limit);
}

/* -------------------------------------------------------------------------- */
/*                                   Labels                                   */
/* -------------------------------------------------------------------------- */

// Lookup tables are Maps so schema-valid slugs like "constructor" never resolve to Object.prototype members.
const MAP_NAME_OVERRIDES = new Map<string, (locale: Locale) => string>([
  ["hacker-news-show-hn", () => "Hacker News · Show HN"],
  ["theresanaiforthat", () => "There's An AI For That"],
  ["ithome-ithome-helper", (l) => (l === "zh-Hant" ? "iT 邦幫忙" : "iT Help (iThome)")],
  ["threads-zh-indie-dev", (l) => (l === "zh-Hant" ? "Threads 台灣獨立開發" : "Threads TW Indie Dev")],
  ["vocus-indie-dev-tag", (l) => (l === "zh-Hant" ? "方格子 #獨立開發" : "Vocus #indiedev")],
  ["peerlist-launchpad", () => "Peerlist Launchpad"],
  ["ptt-ezsoft", (l) => (l === "zh-Hant" ? "PTT EZsoft 小軟體板" : "PTT EZsoft board")],
]);

const NAME_NOISE = [" (TAAFT)", "(TAAFT)", "（含 iThome 鐵人賽）", "（台灣獨立開發話題）", " vocus「#獨立開發」"];

/** Concise label that fits inside a slanted strip of the SVG folded map. */
export function getMapShortName(channel: Channel, locale: Locale): string {
  const override = MAP_NAME_OVERRIDES.get(channel.slug);
  if (override) return override(locale);
  let name = channel.name[locale === "zh-Hant" ? "zhHant" : "en"];
  for (const noise of NAME_NOISE) name = name.split(noise).join("");
  return name.trim();
}

/**
 * Curated one-line key rules for index cards. zh-Hant mirrors the Plan B mock (`build.py` KEY);
 * en is condensed from each channel's `promoRules.en`. Slugs not listed here fall back to
 * the dynamic extractor below, so new channels still get a line.
 */
const KEY_RULE_OVERRIDES = new Map<string, { zhHant: string; en: string }>([
  ["product-hunt", { zhHant: "必須用個人帳號發表；禁止購買或刷票", en: "Launch from a personal account; buying or faking upvotes is banned" }],
  ["hacker-news-show-hn", { zhHant: "必須是別人能實際試用的東西；禁止請人投票", en: "Must be something people can actually try; no asking for upvotes" }],
  ["betalist", { zhHant: "所有投稿都要付費；必須使用自有網域", en: "Every submission is paid; your startup must use its own domain" }],
  ["alternativeto", { zhHant: "用「Suggest new application」新增，送出後進入審核", en: "Add it via “Suggest new application”; it then goes into review" }],
  ["microlaunch", { zhHant: "以「月」為單位的發表平台；免費投稿沒有榜單位置", en: "Month-long launches; free submissions get no leaderboard slot" }],
  ["peerlist-launchpad", { zhHant: "每週一開放發表；需已驗證的個人檔案", en: "Launches open every Monday; a Verified profile is required" }],
  ["theresanaiforthat", { zhHant: "基本刊登 49 美元；每月有一次免費投稿討論串", en: "Basic listing is $49; a monthly free-submission thread runs on X" }],
  ["uneed", { zhHant: "免費排隊至少 50 天後才排到發表日", en: "The free line assigns a launch date at least 50 days out" }],
  ["devhunt", { zhHant: "刊登免費但連結 nofollow；正式發表需 49 美元", en: "Free listing has a nofollow link; a full launch costs $49" }],
  ["fazier", { zhHant: "免費方案需在網站放回 Fazier 的反向連結", en: "The free plan requires a backlink to Fazier on your site" }],
  ["future-tools", { zhHant: "免費投稿表單，由人工審核；只收 AI 工具", en: "Free submission form, reviewed by hand; AI tools only" }],
  ["indie-hackers", { zhHant: "以「我如何做／學到什麼」的故事形式分享", en: "Share it as a “how I did it / what I learned” story" }],
  ["reddit-sideproject", { zhHant: "標題格式用「[專案名稱] - [簡短描述]」", en: "Title format: “[Project name] - [Short description]”" }],
  ["reddit-saas", { zhHant: "每 60 天最多 1 次提及或 3 個連結；須揭露身分", en: "Max 1 mention or 3 links per 60 days; disclose affiliation" }],
  ["reddit-vibecoding", { zhHant: "必須包含教學性內容；只丟連結會被移除", en: "Posts must include educational content; bare links are removed" }],
  ["reddit-smallbusiness", { zhHant: "禁止商業宣傳貼文，只能在每週宣傳串", en: "No promo posts; promote only in the weekly promotion thread" }],
  ["reddit-iosapps", { zhHant: "主 feed 需 300+ karma、註冊 90 天以上", en: "Main-feed promo needs 300+ karma and a 90+ day old account" }],
  ["reddit-macapps", { zhHant: "主 feed 需 200+ karma、帳號 60 天以上", en: "Main-feed promo needs 200+ karma and a 60+ day old account" }],
  ["ptt-ios", { zhHant: "[廣宣] 只在「週一」開放，非開放日退文並水桶 30 日", en: "Promo-category posts on Mondays only; other days get a 30-day ban" }],
  ["ptt-android", { zhHant: "禁止以分享連結誘使點選圖利；宣傳文可送板主審核", en: "No click-for-profit links; promo posts can go to mods for approval" }],
  ["ptt-mac", { zhHant: "禁止常態性廣告文；商業資訊只能在 [商業] 佈告欄", en: "No habitual ads; commercial info only in the commercial bulletin" }],
  ["ptt-ezsoft", { zhHant: "不接受廣告式分享；濫發廣告會被無限期水桶", en: "No ad-style sharing; flooding ads means an indefinite ban" }],
  ["ptt-soft-job", { zhHant: "作品分享應在每月 [情報] 分享文底下推文", en: "Share projects as replies under the monthly info-sharing threads" }],
  ["indie-hackers-taiwan", { zhHant: "上架作品免費；嚴禁詐騙、廣告與惡意連結", en: "Listing is free; scams, ads and malicious links are banned" }],
  ["ithome-ithome-helper", { zhHant: "以教學、開發紀錄形式撰寫；介紹自己服務要揭露", en: "Write tutorials or build logs; disclose when it's your own service" }],
  ["threads-zh-indie-dev", { zhHant: "沒有論壇式版規；重複洗版可能被限制觸及", en: "No forum-style rules, but repetitive posting can limit reach" }],
  ["vocus-indie-dev-tag", { zhHant: "未查到針對產品宣傳的特定規範", en: "No specific product-promotion rule was found" }],
]);

/** Fallback only: per-channel pattern selecting the most informative rule (default: the first rule). */
const KEY_RULE_PICKERS = new Map<string, RegExp>([["ptt-ios", /週一|Monday/i]]);

export function isKeyPromoRule(slug: string, rule: string): boolean {
  return KEY_RULE_PICKERS.get(slug)?.test(rule) ?? false;
}

/** `<source>：` / `<source>: ` prefix candidate, e.g. "板規 v7.0（2026-12 查閱）：" or "Rules (checked Dec 2026): ". */
const PREFIX_RE = /^([^：:]{1,60}?)\s*(?:：|:\s)\s*/;
/** The candidate prefix must end like a source citation, so content such as "… lists only paid packs:" is kept. */
const SOURCE_SUFFIX_RE =
  /(?:（[^）]*(?:查閱|\d{4})[^）]*）|\([^)]*(?:checked|\d{4})[^)]*\)|說明中心|說明|FAQ|板規|版規|守則|規範|頁|rules|guidelines|guide|page|sidebar|help center)$/i;

function stripSourcePrefix(rule: string): string {
  const match = PREFIX_RE.exec(rule);
  if (!match || !SOURCE_SUFFIX_RE.test(match[1].trim())) return rule;
  const rest = rule.slice(match[0].length);
  return rest.length > 0 ? rest : rule;
}

/** First sentence only, without trailing punctuation. */
function firstSentence(text: string, locale: Locale): string {
  const sentence = locale === "zh-Hant" ? text.split("。")[0] : text.split(/\.\s+(?=[A-Z])/)[0];
  return (sentence ?? text).replace(/[。.．;；\s]+$/u, "").trim();
}

/** Concise one-line key rule for index cards: curated override, else derived from `promoRules`. */
export function getKeyRuleLine(channel: Channel, locale: Locale): string {
  const override = KEY_RULE_OVERRIDES.get(channel.slug);
  if (override) return locale === "zh-Hant" ? override.zhHant : override.en;
  const rules = channel.promoRules[locale === "zh-Hant" ? "zhHant" : "en"];
  const rule = rules.find((r) => isKeyPromoRule(channel.slug, r)) || rules[0] || "";
  let line = firstSentence(stripSourcePrefix(rule.trim()), locale);
  if (locale === "en" && /^[a-z]/.test(line)) line = line[0].toUpperCase() + line.slice(1);
  return line;
}
