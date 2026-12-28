import FoldedMapSvg from "@/components/FoldedMapSvg";
import { Rules, Chips, IndexCard } from "@/components/MapChannel";
import {
  getChannelFoldIndex,
  getFoldLabel,
  getSameFoldNeighbors,
  hasRealCaseStudy,
} from "@/lib/folded-map";
import CopyChecklistButton from "@/components/CopyChecklistButton";
import FreshnessBadge from "@/components/FreshnessBadge";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllChannels, getChannelBySlug } from "@/lib/channels";
import {
  SUPPORTED_LOCALES,
  getDictionary,
  isValidLocale,
  pickLocalized,
  pickLocalizedList,
} from "@/lib/i18n";
import type { LocalizedList } from "@/lib/schema";
import {
  buildAlternates,
  buildChannelJsonLd,
  buildSocialMetadata,
  channelPath,
  safeJsonLd,
} from "@/lib/seo";
import { getPostingGuide } from "@/lib/posting-guides";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  const channels = getAllChannels();
  return SUPPORTED_LOCALES.flatMap((locale) =>
    channels.map((c) => ({ locale, slug: c.slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const channel = getChannelBySlug(slug);
  if (!channel) return {};
  const dict = getDictionary(locale);
  const name = pickLocalized(channel.name, locale);
  const title = dict.seo.channelTitle(name);
  const description = dict.seo.channelDescription(
    name,
    pickLocalized(channel.summary, locale),
  );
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
  const studies = channel.caseStudies.filter((study) =>
    pickLocalized(study.summary, locale).trim(),
  );
  const copy = dict.channel.checklistText;
  const guide = getPostingGuide(channel.slug);
  if (!guide) notFound();
  const name = pickLocalized(channel.name, locale);
  const e = dict.enums;
  const { guidance, dos, donts } = channel.antiRemovalTips;
  const tipGroups = [
    { key: "guidance", heading: dict.channel.guidance, list: guidance },
    { key: "dos", heading: dict.channel.dos, list: dos },
    { key: "donts", heading: dict.channel.donts, list: donts },
  ] as const;
  const groups = tipGroups.filter(
    (g): g is (typeof tipGroups)[number] & { list: LocalizedList } =>
      g.list !== undefined,
  );

  const todos = pickLocalizedList(guide.checklist, locale);
  const templateTitle = pickLocalized(guide.template.title, locale);
  const templateBody = pickLocalized(guide.template.body, locale);
  const checklist = [
    copy.title(name),
    copy.channelLine(name, channel.url),
    copy.todos + "\n" + todos.map((item) => "- [ ] " + item).join("\n"),
    copy.templateTitle + "\n" + templateTitle,
    copy.templateBody + "\n" + templateBody,
    copy.attribution,
  ].join("\n\n");
  const channels = getAllChannels();
  const fold = getChannelFoldIndex(slug, channels);
  if (!fold) notFound();
  const t = dict.foldedMap.detail;
  const back = `/${locale}#map`;
  const nearby = getSameFoldNeighbors(channel, channels, 3);
  // "這一頁不會幫你發文": prep steps jump to existing sections; the last step is the
  // orange "前往這個通路" button right below, which carries the same step number.
  const prepSteps = [
    { key: "rules", href: "#promo-rules", label: t.nextStepsRules },
    ...(groups.length > 0
      ? [{ key: "tips", href: "#posting-tips", label: t.nextStepsTips }]
      : []),
    { key: "checklist", href: "#checklist", label: t.nextStepsChecklist },
  ];
  const finalStep = prepSteps.length + 1;
  const items = todos;
  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(buildChannelJsonLd(locale, channel)),
        }}
      />
      <section className="dhero">
        <div className="wrap">
          <div>
            <div className="crumb">
              <Link href={back}>{t.crumbRoot}</Link>{" "}{t.crumbSeparator}{" "}
              {getFoldLabel(fold, locale)}{" "}{t.crumbSeparator}{" "}
              {name}
            </div>
            <h1>{name}</h1>
            <div className="chips">
              <Chips detail channel={channel} locale={locale} />
              <FreshnessBadge date={channel.lastVerifiedAt} locale={locale} />
            </div>
            <p className="sum">{pickLocalized(channel.summary, locale)}</p>
            {channel.sampleData && (
              <aside role="note">{dict.sampleNotice.body}</aside>
            )}
            <nav className="next-steps" aria-labelledby="next-steps-title">
              <p className="next-steps-title" id="next-steps-title">
                {t.nextStepsTitle}
              </p>
              <p className="next-steps-lead">{t.nextStepsLead}</p>
              <ol>
                {prepSteps.map((step, i) => (
                  <li key={step.key}>
                    <a href={step.href}>
                      <b aria-hidden="true">{i + 1}</b>
                      <span>{step.label} ↓</span>
                    </a>
                  </li>
                ))}
                <li className="next-steps-final">
                  <b aria-hidden="true">{finalStep}</b>
                  <span>{t.nextStepsVisit(dict.channel.visitChannel)} ↓</span>
                </li>
              </ol>
            </nav>
            <div className="cta">
              <a
                className="btn orange"
                href={channel.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {dict.channel.visitChannel} ↗
              </a>
              <Link href={back} className="back-link">
                {t.backToMap}
              </Link>
            </div>
          </div>
          <div className="mini">
            <FoldedMapSvg
              channels={channels}
              locale={locale}
              variant="mini"
              highlightSlug={slug}
            />
            <p className="text-center text-xs text-stone-600 mb-2">
              {t.youAreHere(fold)}
            </p>
          </div>
        </div>
      </section>
      <section className="dmain">
        <div className="wrap">
          <div>
            <section className="detail-block" id="promo-rules">
              <h2>
                <i />
                {t.promoRulesTitle}
              </h2>
              <Rules channel={channel} locale={locale} />
              <div className="border-t border-dashed border-stone-300 p-5 text-sm text-stone-600">
                <strong>{t.whoIsHerePrefix}</strong>
                {pickLocalized(channel.targetAudience, locale)}
              </div>
            </section>
            <section className="detail-block tip" id="posting-tips">
              <h2>
                <i />
                {t.tipsTitle}
              </h2>
              {groups.map((g) => (
                <div key={g.key}>
                  <h3 className="px-6 pt-4 font-bold">{g.heading}</h3>
                  <ul className="tips list-disc">
                    {pickLocalizedList(g.list, locale).map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
            <section className="detail-block" id="post-template">
              <h2>
                <i />
                {t.postTemplateTitle}
              </h2>
              <p className="template-note">{t.postTemplateNote}</p>
              <div className="template-box">
                <p>
                  <strong>
                    {dict.channel.postTemplate.titleLabel}
                    {dict.format.colon}
                  </strong>
                  {templateTitle}
                </p>
                <p>
                  <strong>
                    {dict.channel.postTemplate.bodyLabel}
                    {dict.format.colon}
                  </strong>
                </p>
                <pre>{templateBody}</pre>
              </div>
            </section>
            <section className="detail-block" id="case-study">
              <h2>
                <i />
                {hasRealCaseStudy(channel)
                  ? t.caseStudySourcedTitle
                  : t.caseStudyTitle}
              </h2>
              {studies.map((cs, i) => (
                <article className="casebox" key={i}>
                  {cs.isExample && (
                    <span className="chip">
                      {dict.channel.caseStudyExample}
                    </span>
                  )}
                  {cs.title && (
                    <h3 className="font-bold">
                      {pickLocalized(cs.title, locale)}
                    </h3>
                  )}
                  <p>{pickLocalized(cs.summary, locale)}</p>
                  {cs.takeaway && (
                    <p>
                      <strong>
                        {dict.channel.takeaway}
                        {dict.format.colon}
                      </strong>
                      {pickLocalized(cs.takeaway, locale)}
                    </p>
                  )}
                  {cs.sourceUrl && (
                    <a
                      href={cs.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t.sourceLinkPrefix}
                      {new URL(cs.sourceUrl).hostname}
                    </a>
                  )}
                </article>
              ))}
            </section>
          </div>
          <aside className="side">
            <section className="check" id="checklist">
              <h3>{t.checklistTitle}</h3>
              <ul>
                {items.map((item, i) => (
                  <li key={i}>
                    <label>
                      <input type="checkbox" />
                      <span>{item}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <div className="cp">
                <CopyChecklistButton
                  text={checklist}
                  labels={dict.channel.copyChecklist}
                />
              </div>
            </section>
            <section className="spec">
              {[
                [t.specAudience, e.audienceType[channel.audienceType].label],
                [
                  t.specFriendliness,
                  e.promoFriendliness[channel.promoFriendliness].label,
                ],
                [t.specPricing, e.pricing[channel.pricing].label],
                [t.specVerified, channel.lastVerifiedAt],
              ].map(([key, value]) => (
                <div key={key}>
                  <span>{key}</span>
                  <b>{value}</b>
                </div>
              ))}
            </section>
            <section className="near">
              <h3>{t.nearbyTitle}</h3>
              {nearby.map((c) => (
                <IndexCard key={c.slug} near locale={locale} channel={c} />
              ))}
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
