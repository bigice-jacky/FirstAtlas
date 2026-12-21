import ChannelCard, { Badges, Products } from "@/components/ChannelCard";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllChannels, getChannelBySlug, getRelatedChannels } from "@/lib/channels";
import {
  SUPPORTED_LOCALES,
  formatVerifiedDate,
  getDictionary,
  isValidLocale,
  pickLocalized,
  pickLocalizedList,
} from "@/lib/i18n";
import type { LocalizedList } from "@/lib/schema";
import { buildAlternates, buildChannelJsonLd, buildSocialMetadata, channelPath, safeJsonLd } from "@/lib/seo";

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
    ...buildSocialMetadata({
      locale,
      type: "article",
      title,
      description,
      url: alternates.canonical,
      modifiedTime: channel.lastVerifiedAt,
    }),
  };
}

export default async function ChannelPage({ params }: Props) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();
  const channel = getChannelBySlug(slug);
  if (!channel) notFound();

  const dict = getDictionary(locale);
  const related = getRelatedChannels(channel, 3);
  const fresh = Date.now() - Date.parse(channel.lastVerifiedAt) <= 90 * 86400000;
  const en = locale === "en";
  const e = dict.enums;
  const { guidance, dos, donts } = channel.antiRemovalTips;
  const tipGroups = [
    { key: "guidance", heading: dict.channel.guidance, list: guidance },
    { key: "dos", heading: dict.channel.dos, list: dos },
    { key: "donts", heading: dict.channel.donts, list: donts },
  ].filter((g): g is { key: string; heading: string; list: LocalizedList } => g.list !== undefined);

  return (
    <main id="main" className="wrap py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(buildChannelJsonLd(locale, channel)) }}
      />
      <div className="detail mx-auto max-w-3xl">
        <Link href={"/" + locale} className="text-sm font-medium hover:underline">
          {dict.channel.backToDirectory}
        </Link>
        <header className="panel mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-bold">{pickLocalized(channel.name, locale)}</h1>
            <a href={channel.url} target="_blank" rel="noopener noreferrer" className="primary">
              {dict.channel.visitChannel} ↗
            </a>
          </div>
          <p className="text-lg text-zinc-700">{pickLocalized(channel.summary, locale)}</p>
          <div className="flex flex-wrap gap-2">
            {[e.platform[channel.platform], e.localeRegion[channel.localeRegion], e.pricing[channel.pricing]].map(
              (item) => (
                <span key={item.label} className="badge border-stone-200 bg-stone-50">
                  {item.label}
                </span>
              ),
            )}
            <Badges channel={channel} locale={locale} />
          </div>
          <p className="text-sm text-zinc-600">{e.audienceType[channel.audienceType].description}</p>
          <div className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4 text-sm">
            {dict.channel.lastVerified}
            <time dateTime={channel.lastVerifiedAt}>{formatVerifiedDate(channel.lastVerifiedAt, locale)}</time>
            <span
              className={
                "badge " + (fresh ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800")
              }
            >
              {fresh ? (en ? "Within 90 days" : "90 天內已驗證") : en ? "Over 90 days ago" : "已超過 90 天"}
            </span>
          </div>
        </header>
        {channel.sampleData ? (
          <aside
            role="note"
            className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
          >
            {dict.sampleNotice.body}
          </aside>
        ) : null}

        <section className="mt-8">
          <h2 className="text-xl font-semibold">{dict.channel.targetAudience}</h2>
          <p className="mt-2">{pickLocalized(channel.targetAudience, locale)}</p>
          <h3 className="mt-4 mb-2 font-semibold">{en ? "Suitable product types" : "適合的產品類型"}</h3>
          <Products channel={channel} locale={locale} />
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
              {cs.isExample === true ? (
                <p className="badge border-amber-200 bg-amber-50">{dict.channel.caseStudyExample}</p>
              ) : null}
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
                <a
                  href={cs.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-sm underline"
                >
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
      </div>
      {related.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">{dict.channel.relatedChannels}</h2>
          <div className="cards mt-4">
            {related.map((channel) => (
              <ChannelCard key={channel.slug} channel={channel} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
