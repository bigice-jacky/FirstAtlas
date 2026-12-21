import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllChannels, getChannelBySlug, getRelatedChannels } from "@/lib/channels";
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  formatVerifiedDate,
  getDictionary,
  isValidLocale,
  pickLocalized,
  pickLocalizedList,
} from "@/lib/i18n";
import type { LocalizedList } from "@/lib/schema";
import { buildAlternates, buildChannelJsonLd, channelPath, safeJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const channels = getAllChannels();
  return SUPPORTED_LOCALES.flatMap((locale) => channels.map((c) => ({ locale, slug: c.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const channel = getChannelBySlug(slug);
  if (!channel) return {};
  const dict = getDictionary(locale);
  const name = pickLocalized(channel.name, locale);
  const title = dict.seo.channelTitle(name);
  const description = dict.seo.channelDescription(name, pickLocalized(channel.summary, locale));
  const alternates = buildAlternates(channelPath(channel.slug), locale);
  return {
    title,
    description,
    alternates,
    keywords: channel.tags,
    openGraph: {
      type: "article",
      title,
      description,
      url: alternates.canonical,
      locale: LOCALE_META[locale].ogLocale,
      modifiedTime: channel.lastVerifiedAt,
    },
  };
}

// Minimal shell — Phase 2 replaces the visual UI.
export default async function ChannelPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();
  const channel = getChannelBySlug(slug);
  if (!channel) notFound();

  const dict = getDictionary(locale);
  const related = getRelatedChannels(channel, 3);
  const otherLocale = locale === "zh-Hant" ? "en" : "zh-Hant";
  const { guidance, dos, donts } = channel.antiRemovalTips;
  const tipGroups = [
    { key: "guidance", heading: dict.channel.guidance, list: guidance },
    { key: "dos", heading: dict.channel.dos, list: dos },
    { key: "donts", heading: dict.channel.donts, list: donts },
  ].filter((g): g is { key: string; heading: string; list: LocalizedList } => g.list !== undefined);

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildChannelJsonLd(locale, channel)) }} />
      <nav className="flex justify-between text-sm">
        <Link href={`/${locale}`} className="underline">
          {dict.channel.backToDirectory}
        </Link>
        <Link href={`/${otherLocale}/channels/${channel.slug}`} hrefLang={otherLocale} lang={otherLocale} className="underline">
          {getDictionary(otherLocale).nav.languageName}
        </Link>
      </nav>

      <header className="mt-6">
        <h1 className="text-3xl font-bold">{pickLocalized(channel.name, locale)}</h1>
        <p className="mt-3 text-lg text-zinc-600">{pickLocalized(channel.summary, locale)}</p>
        <p className="mt-4">
          <a href={channel.url} target="_blank" rel="noopener noreferrer nofollow" className="underline">
            {dict.channel.visitChannel} ↗
          </a>
        </p>
      </header>

      {channel.sampleData ? (
        <aside role="note" className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {dict.sampleNotice.body}
        </aside>
      ) : null}

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.attributes}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <dt className="text-zinc-500">{dict.filters.platform}</dt>
          <dd>{dict.enums.platform[channel.platform].label}</dd>
          <dt className="text-zinc-500">{dict.filters.audienceType}</dt>
          <dd title={dict.enums.audienceType[channel.audienceType].description}>
            {dict.enums.audienceType[channel.audienceType].label}
          </dd>
          <dt className="text-zinc-500">{dict.filters.productType}</dt>
          <dd>{channel.productTypes.map((p) => dict.enums.productType[p].label).join(dict.format.listSeparator)}</dd>
          <dt className="text-zinc-500">{dict.filters.localeRegion}</dt>
          <dd>{dict.enums.localeRegion[channel.localeRegion].label}</dd>
          <dt className="text-zinc-500">{dict.filters.pricing}</dt>
          <dd>{dict.enums.pricing[channel.pricing].label}</dd>
          <dt className="text-zinc-500">{dict.filters.promoFriendliness}</dt>
          <dd>{dict.enums.promoFriendliness[channel.promoFriendliness].label}</dd>
          <dt className="text-zinc-500">{dict.channel.lastVerified}</dt>
          <dd>
            <time dateTime={channel.lastVerifiedAt}>{formatVerifiedDate(channel.lastVerifiedAt, locale)}</time>
          </dd>
        </dl>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.targetAudience}</h2>
        <p className="mt-2">{pickLocalized(channel.targetAudience, locale)}</p>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.promoRules}</h2>
        <ul className="mt-2 list-disc pl-5">
          {pickLocalizedList(channel.promoRules, locale).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.antiRemoval}</h2>
        {tipGroups.map((group) => (
          <div key={group.key}>
            <h3 className="mt-3 font-medium">{group.heading}</h3>
            <ul className="mt-1 list-disc pl-5">
              {pickLocalizedList(group.list, locale).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.caseStudies}</h2>
        {channel.caseStudies.map((cs, i) => (
          <article key={i} className="mt-3 rounded-lg border border-zinc-200 p-4">
            {cs.isExample === true ? <p className="text-xs text-zinc-500">{dict.channel.caseStudyExample}</p> : null}
            {cs.title ? <h3 className="font-medium">{pickLocalized(cs.title, locale)}</h3> : null}
            <p className="mt-1 text-sm">{pickLocalized(cs.summary, locale)}</p>
            {cs.takeaway ? (
              <p className="mt-2 text-sm">
                <strong>
                  {dict.channel.takeaway}
                  {dict.format.colon}
                </strong>
                {pickLocalized(cs.takeaway, locale)}
              </p>
            ) : null}
            {cs.sourceUrl ? (
              <a href={cs.sourceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-block text-sm underline">
                {dict.channel.source} ↗
              </a>
            ) : null}
          </article>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold">{dict.channel.tags}</h2>
        <p className="mt-2 text-sm text-zinc-600">{channel.tags.map((t) => `#${t}`).join(" ")}</p>
      </section>

      {related.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">{dict.channel.relatedChannels}</h2>
          <ul className="mt-2 list-disc pl-5">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={`/${locale}/channels/${r.slug}`} className="underline">
                  {pickLocalized(r.name, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
