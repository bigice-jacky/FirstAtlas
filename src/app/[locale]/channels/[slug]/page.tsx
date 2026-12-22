import NewsletterForm from "@/components/NewsletterForm";
import CopyChecklistButton from "@/components/CopyChecklistButton";
import { ArrowUpRight, ShieldCheck, TriangleAlert, Users } from "lucide-react";
import FreshnessBadge from "@/components/FreshnessBadge";
import ChannelCard, { Badges, Products } from "@/components/ChannelCard";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllChannels, getChannelBySlug, getRelatedChannels } from "@/lib/channels";
import { SUPPORTED_LOCALES, getDictionary, isValidLocale, pickLocalized, pickLocalizedList } from "@/lib/i18n";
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
  const studies = channel.caseStudies.filter((study) => pickLocalized(study.summary, locale).trim());
  const spec = dict.channel.quickSpecs;
  const copy = dict.channel.checklistText;
  const name = pickLocalized(channel.name, locale);
  const e = dict.enums;
  const { guidance, dos, donts } = channel.antiRemovalTips;
  const tipGroups = [
    { key: "guidance", heading: dict.channel.guidance, list: guidance },
    { key: "dos", heading: dict.channel.dos, list: dos },
    { key: "donts", heading: dict.channel.donts, list: donts },
  ] as const;
  const groups = tipGroups.filter(
    (g): g is (typeof tipGroups)[number] & { list: LocalizedList } => g.list !== undefined,
  );

  const checklistItems = (items: LocalizedList) => {
    return pickLocalizedList(items, locale)
      .map((item) => "- [ ] " + item)
      .join("\n");
  };
  const checklist = [
    copy.title(name),
    copy.channelLine(name, channel.url),
    copy.promoRules + "\n" + checklistItems(channel.promoRules),
    ...(groups.length ? [copy.antiRemoval] : []),
    ...groups.map(({ key, list }) => copy[key] + "\n" + checklistItems(list)),
    copy.attribution,
  ].join("\n\n");
  return (
    <main id="main" className="wrap py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(buildChannelJsonLd(locale, channel)) }}
      />

      <Link href={"/" + locale} className="text-sm font-medium text-stone-600 hover:underline">
        {dict.channel.backToDirectory}
      </Link>
      <div className="mt-5 grid gap-x-8 lg:grid-cols-[2fr_1fr]">
        <header className="mb-5">
          <p className="mb-2 text-sm font-semibold text-zinc-600">{e.platform[channel.platform].label}</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{name}</h1>
          <p className="mt-3 leading-relaxed text-balance text-stone-700 sm:text-lg">
            {pickLocalized(channel.summary, locale)}
          </p>
          {studies.length > 0 && (
            <a href="#case-study" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
              {dict.channel.jumpToCaseStudy}
            </a>
          )}
        </header>
        <aside className="panel min-w-0 lg:sticky lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <a
            href={channel.url}
            target="_blank"
            rel="noopener noreferrer"
            className="primary w-full bg-orange-600 py-3 text-[19px] font-bold"
          >
            {dict.channel.visitChannel}
            <ArrowUpRight size={20} />
          </a>
          <h2 className="mt-6 font-bold">{spec.heading}</h2>
          <dl className="my-3 divide-y divide-stone-200 text-sm">
            {(
              [
                [spec.audience, <Badges key="audience" only="audience" channel={channel} locale={locale} />],
                [spec.promoFriendliness, <Badges key="promo" only="promo" channel={channel} locale={locale} />],
                [spec.pricing, e.pricing[channel.pricing].label],
                [spec.localeRegion, e.localeRegion[channel.localeRegion].label],
                [spec.lastVerified, <FreshnessBadge key="date" date={channel.lastVerifiedAt} locale={locale} />],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-3">
                <dt className="shrink-0 text-stone-600">{label}</dt>
                <dd className="flex flex-wrap justify-end gap-1 text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <CopyChecklistButton text={checklist} labels={dict.channel.copyChecklist} />
          <section className="mt-5 border-t border-stone-200 pt-4">
            <h2 className="font-bold">{dict.newsletter.compact.heading}</h2>
            <p className="mt-1 mb-3 text-sm text-stone-600">{dict.newsletter.compact.subcopy}</p>
            <NewsletterForm locale={locale} source="channel-sidebar" variant="compact" />
          </section>
        </aside>
        <div className="detail min-w-0 lg:col-start-1">
          {channel.sampleData ? (
            <aside
              role="note"
              className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
            >
              {dict.sampleNotice.body}
            </aside>
          ) : null}

          <section className="lg:mt-0">
            <h2 className="flex items-center gap-2">
              <Users size={21} />
              {dict.channel.targetAudience}
            </h2>
            <p className="mt-2">{pickLocalized(channel.targetAudience, locale)}</p>
            <h3 className="mt-4 mb-2 font-semibold">{dict.channel.suitableProductTypes}</h3>
            <Products channel={channel} locale={locale} />
          </section>

          <section className="border-l-2 border-l-orange-500">
            <h2 className="flex items-center gap-2">
              <TriangleAlert className="text-orange-500" size={21} />
              {dict.channel.promoRules}
            </h2>
            <ul className="mt-2 list-disc pl-5">
              {pickLocalizedList(channel.promoRules, locale).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </section>

          <section className="border-l-2 border-l-emerald-600 marker:text-emerald-700">
            <h2 className="flex items-center gap-2">
              <ShieldCheck className="text-emerald-700" size={21} />
              {dict.channel.antiRemoval}
            </h2>
            {groups.map((group) => (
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

          {studies.length > 0 && (
            <section id="case-study" className="scroll-mt-24">
              <h2>{dict.channel.caseStudies}</h2>
              {studies.map((cs, i) => (
                <article key={i} className="mt-4 border-l-4 border-zinc-900 bg-stone-50 p-5">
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
                      className="mt-4 inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold hover:border-stone-400"
                    >
                      {dict.channel.readCaseSource}
                      <ArrowUpRight size={16} />
                    </a>
                  ) : null}
                </article>
              ))}
            </section>
          )}

          <section>
            <h2>{dict.channel.tags}</h2>
            <p className="mt-2 text-sm text-zinc-600 wrap-anywhere">
              {channel.tags.map((t) => `#${t}`).join(" ")}
            </p>
          </section>
        </div>
      </div>
      {related.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold">{dict.channel.relatedChannels}</h2>
          <div className="cards mt-4">
            {related.map((channel) => (
              <ChannelCard headingLevel="h3" key={channel.slug} channel={channel} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
