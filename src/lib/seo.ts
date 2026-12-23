import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  getDictionary,
  pickLocalized,
  pickLocalizedList,
  type Locale,
} from "./i18n";
import { AUDIENCE_TYPES, type AntiRemovalTips, type Channel } from "./schema";

export const DEFAULT_SITE_URL = "https://firstatlas.example.com";

/**
 * Canonical site origin (no trailing slash). Falls back to `DEFAULT_SITE_URL`
 * only when `NEXT_PUBLIC_SITE_URL` is unset/blank; an invalid value throws so a
 * misconfigured deploy fails loudly instead of emitting bad canonical URLs.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  return parseSiteUrl(raw);
}

function parseSiteUrl(raw: string): string {
  const fail = (reason: string): never => {
    throw new Error(`Invalid NEXT_PUBLIC_SITE_URL ${JSON.stringify(raw)}: ${reason}`);
  };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail("not an absolute URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") fail("protocol must be http: or https:");
  if (url.username || url.password) fail("must not contain credentials");
  if (url.search || raw.includes("?")) fail("must not contain a query string");
  if (url.hash || raw.includes("#")) fail("must not contain a hash");
  if (url.pathname.replace(/\/+$/, "") !== "") fail("must be an origin without a path");
  return url.origin;
}

function normalizePath(pathWithoutLocale: string): string {
  const trimmed = pathWithoutLocale.trim();
  if (trimmed === "" || trimmed === "/") return "";
  return `/${trimmed.replace(/^\/+/, "").replace(/\/+$/, "")}`;
}

/** Absolute URL for a localized path, e.g. (`/channels/x`, `en`) → `https://…/en/channels/x`. */
export function localizedUrl(pathWithoutLocale: string, locale: Locale): string {
  return `${getSiteUrl()}/${locale}${normalizePath(pathWithoutLocale)}`;
}

export function channelPath(slug: string): string {
  return `/channels/${slug}`;
}

/** Locale for the `x-default` hreflang: non-Chinese searchers land on English. */
export const X_DEFAULT_LOCALE: Locale = "en";

export interface Alternates {
  canonical: string;
  languages: Record<Locale | "x-default", string>;
}

export function buildAlternates(pathWithoutLocale: string, locale: Locale): Alternates {
  const languages = Object.fromEntries(
    SUPPORTED_LOCALES.map((l) => [l, localizedUrl(pathWithoutLocale, l)]),
  ) as Record<Locale, string>;
  return {
    canonical: localizedUrl(pathWithoutLocale, locale),
    languages: { ...languages, "x-default": localizedUrl(pathWithoutLocale, X_DEFAULT_LOCALE) },
  };
}

export interface SocialMetadataInput {
  locale: Locale;
  title: string;
  description: string;
  url: string;
  type: "website" | "article";
  modifiedTime?: string;
}

/**
 * Complete `openGraph` + `twitter` metadata for a page. Next.js replaces (not
 * merges) these objects per segment, so every page must set them in full.
 */
export function buildSocialMetadata({ locale, title, description, url, type, modifiedTime }: SocialMetadataInput) {
  const dict = getDictionary(locale);
  const base = {
    siteName: dict.site.shortTitle,
    locale: LOCALE_META[locale].ogLocale,
    alternateLocale: SUPPORTED_LOCALES.filter((l) => l !== locale).map((l) => LOCALE_META[l].ogLocale),
    url,
    title,
    description,
  };
  return {
    openGraph:
      type === "article"
        ? { ...base, type: "article" as const, ...(modifiedTime ? { modifiedTime } : {}) }
        : { ...base, type: "website" as const },
    twitter: { card: "summary" as const, title, description },
  };
}

/**
 * Serializes JSON-LD for embedding in `<script type="application/ld+json">`.
 * Escapes `<`, `>`, `&` and U+2028/U+2029 so the payload can never close the
 * script tag or break JS parsers.
 */
export function safeJsonLd(data: unknown): string {
  return (JSON.stringify(data) ?? "null")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Site-relative path of the square brand avatar (1024×1024 PNG) used as the Organization logo. */
export const ORG_LOGO_PATH = "/brand/firstatlas-avatar-light.png";

function orgNode() {
  return {
    "@type": "Organization",
    "@id": `${getSiteUrl()}/#organization`,
    name: getDictionary("en").site.brand,
    url: getSiteUrl(),
    logo: `${getSiteUrl()}${ORG_LOGO_PATH}`,
  };
}

export function buildDirectoryJsonLd(locale: Locale, channels: readonly Channel[]) {
  const dict = getDictionary(locale);
  const url = localizedUrl("", locale);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#collection`,
    url,
    name: dict.seo.directoryTitle,
    description: dict.seo.directoryDescription,
    inLanguage: LOCALE_META[locale].htmlLang,
    isPartOf: { "@type": "WebSite", "@id": `${getSiteUrl()}/#website`, name: dict.site.title, url: getSiteUrl() },
    publisher: orgNode(),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: channels.length,
      itemListOrder: "https://schema.org/ItemListUnordered",
      itemListElement: channels.map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: localizedUrl(channelPath(c.slug), locale),
        name: pickLocalized(c.name, locale),
      })),
    },
  };
}

export function buildChannelFaq(locale: Locale, channel: Channel): { question: string; answer: string }[] {
  const dict = getDictionary(locale);
  const name = pickLocalized(channel.name, locale);
  const sep = locale === "zh-Hant" ? "；" : " ";
  const promo = dict.enums.promoFriendliness[channel.promoFriendliness];
  const promoPrefix = locale === "zh-Hant" ? `${promo.label}：${promo.description}` : `${promo.label}: ${promo.description}`;
  return [
    { question: dict.channel.faq.whoIsItFor(name), answer: pickLocalized(channel.targetAudience, locale) },
    {
      question: dict.channel.faq.canIPromote(name),
      answer: [promoPrefix, ...pickLocalizedList(channel.promoRules, locale)].join(sep),
    },
    {
      question: dict.channel.faq.howToAvoidRemoval(name),
      answer: formatAntiRemovalAnswer(channel.antiRemovalTips, locale),
    },
  ];
}

function ensureTerminated(text: string, locale: Locale): string {
  const trimmed = text.trim();
  if (/[。．.!?！？」』)）]$/.test(trimmed)) return trimmed;
  return `${trimmed}${locale === "zh-Hant" ? "。" : "."}`;
}

/**
 * Plain-text answer for the "how do I avoid removal" FAQ. Uses whichever of
 * `guidance` / `dos` / `donts` the channel has, verbatim, in that order.
 */
export function formatAntiRemovalAnswer(tips: AntiRemovalTips, locale: Locale): string {
  const zh = locale === "zh-Hant";
  const join = (items: string[]) => (zh ? items.join("；") : items.join("; "));
  const parts: string[] = [];
  if (tips.guidance) parts.push(ensureTerminated(join(pickLocalizedList(tips.guidance, locale)), locale));
  if (tips.dos) parts.push(ensureTerminated(`${zh ? "建議：" : "Do: "}${join(pickLocalizedList(tips.dos, locale))}`, locale));
  if (tips.donts) parts.push(ensureTerminated(`${zh ? "避免：" : "Don't: "}${join(pickLocalizedList(tips.donts, locale))}`, locale));
  return parts.join(zh ? "" : " ");
}

export function buildChannelJsonLd(locale: Locale, channel: Channel) {
  const dict = getDictionary(locale);
  const url = localizedUrl(channelPath(channel.slug), locale);
  const name = pickLocalized(channel.name, locale);
  const title = dict.seo.channelTitle(name);
  const description = pickLocalized(channel.summary, locale);
  const inLanguage = LOCALE_META[locale].htmlLang;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage,
        dateModified: channel.lastVerifiedAt,
        isPartOf: { "@type": "WebSite", "@id": `${getSiteUrl()}/#website`, url: getSiteUrl() },
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: dict.nav.directory, item: localizedUrl("", locale) },
            { "@type": "ListItem", position: 2, name, item: url },
          ],
        },
        mainEntity: { "@id": `${url}#article` },
      },
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: title,
        description,
        inLanguage,
        url,
        dateModified: channel.lastVerifiedAt,
        mainEntityOfPage: { "@id": `${url}#webpage` },
        about: { "@type": "Thing", name, url: channel.url },
        keywords: channel.tags.join(", "),
        author: orgNode(),
        publisher: orgNode(),
      },
      {
        "@type": "FAQPage",
        "@id": `${url}#faq`,
        inLanguage,
        mainEntity: buildChannelFaq(locale, channel).map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };
}

/** Plain-text / Markdown index for AI assistants (served at `/llms.txt`). */
export function generateLlmsTxt(channels: readonly Channel[]): string {
  const zh = getDictionary("zh-Hant");
  const en = getDictionary("en");
  const lines: string[] = [];

  lines.push(`# ${en.site.brand} (${zh.site.brandSubtitle})`, "");
  lines.push(`> ${en.site.description}`, `> ${zh.site.description}`, "");
  lines.push(
    `Site: ${getSiteUrl()}`,
    `Languages: zh-Hant (${localizedUrl("", "zh-Hant")}), en (${localizedUrl("", "en")})`,
    `Sitemap: ${getSiteUrl()}/sitemap.xml`,
    `Channels: ${channels.length}`,
    `Verification: ${en.footer.howWeVerify.body}`,
    `驗證方式：${zh.footer.howWeVerify.body}`,
    "",
  );
  if (channels.some((c) => c.sampleData)) {
    lines.push(`Note: ${en.sampleNotice.body}`, `注意：${zh.sampleNotice.body}`, "");
  }

  lines.push("## Audience-type taxonomy", "");
  for (const a of AUDIENCE_TYPES) {
    const e = en.enums.audienceType[a];
    const z = zh.enums.audienceType[a];
    lines.push(`- \`${a}\` — ${e.label} / ${z.label}: ${e.description} ${z.description}`);
  }
  lines.push("");

  lines.push("## Channels", "");
  for (const c of channels) {
    lines.push(`### ${c.name.en} / ${c.name.zhHant}`, "");
    lines.push(
      `- slug: ${c.slug}`,
      `- url (zh-Hant): ${localizedUrl(channelPath(c.slug), "zh-Hant")}`,
      `- url (en): ${localizedUrl(channelPath(c.slug), "en")}`,
      `- channel link: ${c.url}`,
      `- platform: ${c.platform}`,
      `- audienceType: ${c.audienceType}`,
      `- productTypes: ${c.productTypes.join(", ")}`,
      `- localeRegion: ${c.localeRegion}`,
      `- pricing: ${c.pricing}`,
      `- promoFriendliness: ${c.promoFriendliness}`,
      `- lastVerifiedAt: ${c.lastVerifiedAt}`,
      `- sampleData: ${c.sampleData}`,
      `- summary (en): ${c.summary.en}`,
      `- summary (zh-Hant): ${c.summary.zhHant}`,
      `- promo rules (en): ${c.promoRules.en.join(" | ")}`,
      `- promo rules (zh-Hant): ${c.promoRules.zhHant.join("｜")}`,
      `- anti-removal tips (en): ${formatAntiRemovalAnswer(c.antiRemovalTips, "en")}`,
      `- anti-removal tips (zh-Hant): ${formatAntiRemovalAnswer(c.antiRemovalTips, "zh-Hant")}`,
    );
    c.caseStudies.forEach((cs, i) => {
      const label = c.caseStudies.length > 1 ? `case study ${i + 1}` : "case study";
      const kind = cs.isExample ? " [illustrative example]" : "";
      lines.push(`- ${label} (en)${kind}: ${cs.summary.en}`, `- ${label} (zh-Hant)${kind}: ${cs.summary.zhHant}`);
      if (cs.sourceUrl) lines.push(`- ${label} source: ${cs.sourceUrl}`);
    });
    lines.push("");
  }
  return lines.join("\n").trimEnd() + "\n";
}
