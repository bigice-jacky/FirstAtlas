import {
  DEFAULT_LOCALE,
  LOCALE_META,
  SUPPORTED_LOCALES,
  getDictionary,
  pickLocalized,
  pickLocalizedList,
  type Locale,
} from "./i18n";
import { AUDIENCE_TYPES, type AntiRemovalTips, type Channel } from "./schema";

export const DEFAULT_SITE_URL = "https://first-users-directory.example.com";

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return (raw && raw.length > 0 ? raw : DEFAULT_SITE_URL).replace(/\/+$/, "");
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
    languages: { ...languages, "x-default": localizedUrl(pathWithoutLocale, DEFAULT_LOCALE) },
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

function orgNode() {
  return { "@type": "Organization", "@id": `${getSiteUrl()}/#organization`, name: "First-Users Directory", url: getSiteUrl() };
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

  lines.push(`# ${en.site.shortTitle} (${zh.site.shortTitle})`, "");
  lines.push(`> ${en.site.description}`, `> ${zh.site.description}`, "");
  lines.push(
    `Site: ${getSiteUrl()}`,
    `Languages: zh-Hant (${localizedUrl("", "zh-Hant")}), en (${localizedUrl("", "en")})`,
    `Sitemap: ${getSiteUrl()}/sitemap.xml`,
    `Channels: ${channels.length}`,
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
