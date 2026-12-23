/**
 * Pure locale decision for the root URL `/` (used by `src/middleware.ts`).
 * Edge-safe: no Node.js or Next.js imports.
 */
import type { Locale } from "./i18n";

/** Cookie written when the user clicks 「繁中 / EN」; exact values `zh-Hant` | `en`. */
export const LOCALE_COOKIE = "fa_locale";
/** One year, in seconds. */
export const LOCALE_COOKIE_MAX_AGE = 31_536_000;

/** `document.cookie` string persisting a manual language choice. */
export function localeCookieString(locale: Locale): string {
  return `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

const ZH_COUNTRIES = new Set(["TW", "HK", "MO"]);

export interface LocaleRedirectInput {
  /** Value of the `fa_locale` cookie, if any. */
  cookie?: string | null;
  /** Raw `Accept-Language` header. */
  acceptLanguage?: string | null;
  /** Country code from `cf-ipcountry` (or `x-vercel-ip-country`). */
  country?: string | null;
}

/** RFC 9110 §12.4.2 qvalue: `0`–`0.999` or `1`–`1.000`, at most three decimals. */
const QVALUE = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/;

export interface AcceptLanguageEntry {
  /** Lower-cased language range, e.g. `zh-tw`, `en`, `*`. */
  tag: string;
  /** Weight in [0, 1]; `0` means "not acceptable". */
  q: number;
}

/**
 * Parses `Accept-Language` into entries in header order, keeping q=0 (explicit exclusions).
 * An entry whose `q` is not a valid RFC 9110 qvalue (non-numeric, negative, >1, more than three
 * decimals, empty) is discarded entirely: it neither ranks nor excludes.
 */
export function parseAcceptLanguageEntries(header: string | null | undefined): AcceptLanguageEntry[] {
  if (!header) return [];
  const entries: AcceptLanguageEntry[] = [];
  for (const part of header.split(",")) {
    const [rawTag, ...params] = part.trim().split(";");
    const tag = rawTag.trim().toLowerCase();
    if (!tag) continue;
    let q = 1;
    let valid = true;
    for (const p of params) {
      const eq = p.indexOf("=");
      if (eq === -1 || p.slice(0, eq).trim().toLowerCase() !== "q") continue;
      const value = p.slice(eq + 1).trim();
      if (!QVALUE.test(value)) {
        valid = false;
        break;
      }
      q = Number(value);
    }
    if (valid) entries.push({ tag, q });
  }
  return entries;
}

/**
 * Language tags sorted by q descending (header order kept for ties), dropping q=0 and malformed
 * entries. Tags are lower-cased.
 */
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  return parseAcceptLanguageEntries(header)
    .map((e, i) => ({ ...e, i }))
    .filter((e) => e.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i)
    .map((e) => e.tag);
}

function localeOfTag(tag: string): Locale | null {
  const primary = tag.split("-")[0];
  if (primary === "zh") return "zh-Hant";
  if (primary === "en") return "en";
  return null;
}

/** Locale implied by the first Chinese (`zh…`) or English (`en…`) entry; `null` if none. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale | null {
  for (const tag of parseAcceptLanguage(header)) {
    const locale = localeOfTag(tag);
    if (locale) return locale;
  }
  return null;
}

/**
 * Locales the header explicitly refuses: a `zh…` / `en…` entry with q=0, or `*;q=0` (which
 * refuses everything not listed with a positive q). Only consulted when the header named no
 * acceptable zh/en entry, so a positive entry always wins over an exclusion.
 */
export function excludedLocales(header: string | null | undefined): Set<Locale> {
  const out = new Set<Locale>();
  for (const { tag, q } of parseAcceptLanguageEntries(header)) {
    if (q !== 0) continue;
    if (tag === "*") {
      out.add("zh-Hant");
      out.add("en");
    } else {
      const locale = localeOfTag(tag);
      if (locale) out.add(locale);
    }
  }
  return out;
}

/**
 * Decision order: (1) `fa_locale` cookie if exactly `zh-Hant`/`en`; (2) first zh/en entry of
 * `Accept-Language` by q; (3) country TW/HK/MO → zh-Hant; (4) en.
 * Locales excluded with q=0 stay excluded in (3) and (4): if the fallback candidate is excluded
 * the other locale is used, unless it is excluded too, in which case the result is en.
 */
export function decideRootLocale({ cookie, acceptLanguage, country }: LocaleRedirectInput): Locale {
  if (cookie === "zh-Hant" || cookie === "en") return cookie;
  const fromHeader = localeFromAcceptLanguage(acceptLanguage);
  if (fromHeader) return fromHeader;
  const preferred: Locale = country && ZH_COUNTRIES.has(country.trim().toUpperCase()) ? "zh-Hant" : "en";
  const excluded = excludedLocales(acceptLanguage);
  if (!excluded.has(preferred)) return preferred;
  const other: Locale = preferred === "en" ? "zh-Hant" : "en";
  return excluded.has(other) ? "en" : other;
}

/** Headers set on the `/` redirect so shared caches never serve one visitor's choice to another. */
export const ROOT_REDIRECT_HEADERS = {
  Vary: "Accept-Language, Cookie",
  "Cache-Control": "private, no-store",
} as const;
