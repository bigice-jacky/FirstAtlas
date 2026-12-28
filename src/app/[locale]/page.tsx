import FoldedMapSvg, { FoldedMapLegend } from "@/components/FoldedMapSvg";
import { Rules, Chips } from "@/components/MapChannel";
import { getChannelFoldIndex, getDirectoryStats, getFeaturedChannel, getFoldLabel } from "@/lib/folded-map";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import DirectoryClient, { DirectoryGrid } from "@/components/DirectoryClient";
import { notFound } from "next/navigation";
import { getAllChannels } from "@/lib/channels";
import {
  SUPPORTED_LOCALES,
  getDictionary,
  pickLocalized,
  isValidLocale,
} from "@/lib/i18n";
import {
  buildAlternates,
  buildDirectoryJsonLd,
  buildSocialMetadata,
  safeJsonLd,
} from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = getDictionary(locale);
  const alternates = buildAlternates("", locale);
  return {
    title: { absolute: dict.seo.directoryTitle },
    description: dict.seo.directoryDescription,
    alternates,
    ...buildSocialMetadata({
      locale,
      type: "website",
      title: dict.seo.directoryTitle,
      description: dict.seo.directoryDescription,
      url: alternates.canonical,
    }),
  };
}

export default async function DirectoryPage({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const channels = getAllChannels();
  const stats = getDirectoryStats(channels);
  const {
    hero: h,
    howToRead: q,
    zoom: z,
    fieldNotes: f,
    index,
    verify: v,
  } = dict.foldedMap;
  const featured = getFeaturedChannel(channels, locale);
  const name = featured ? pickLocalized(featured.name, locale) : "";
  const fold = featured && getChannelFoldIndex(featured.slug, channels);
  const map = { channels, locale, highlightSlug: featured?.slug ?? "" };
  const fv = dict.foldedMap.firstVisit;
  return (
    <main id="main">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(buildDirectoryJsonLd(locale, channels)),
        }}
      />
      {channels.some((c) => c.sampleData) && (
        <aside role="note" className="wrap bg-amber-50">
          <strong>{dict.sampleNotice.title}</strong>
          {dict.format.colon}
          {dict.sampleNotice.body}
        </aside>
      )}
      <section id="map" className="hero">
        <div className="wrap">
          <div>
            <span className="eyebrow">
              <i />
              {h.eyebrow(stats.total, stats.latestVerifiedDate)}
            </span>
            <h1>
              {h.titleLine1}
              <br />
              {locale === "en" && " "}
              {h.titleLine2Before}
              <span className="hl">{h.titleHighlight}</span>
              {h.titleLine2After}
            </h1>
            <p className="lead">{h.lead(stats.total)}</p>
            <nav className="first-steps" aria-labelledby="first-steps-title">
              <p className="first-steps-title" id="first-steps-title">
                {fv.title}
              </p>
              <ol>
                {fv.steps.map((step, i) => (
                  <li key={step}>
                    <b aria-hidden="true">{i + 1}</b>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="cta">
              <a href="#dir" className="btn orange">
                {h.ctaBrowseAll(stats.total)}
              </a>
              {featured && (
                <a href="#zoom" className="btn ghost">
                  {h.ctaStartWith(name)}
                </a>
              )}
            </div>
            {featured && (
              <p className="cta-hint">{fv.ctaHint(name, stats.total)}</p>
            )}
            <div className="hero-proof">
              {[
                [stats.total, h.proofChannelsLabel, h.proofChannelsSub],
                [
                  stats.realCustomers,
                  h.proofRealLabel,
                  h.proofRealSub(stats.mixed, stats.builders),
                ],
                [stats[h.proofRegionStat], h.proofRegionLabel, h.proofRegionSub],
              ].map(([n, label, sub]) => (
                <div key={label}>
                  <b>{n}</b>{" "}
                  <span>
                    {label}{" "}
                    <br />
                    {sub}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mapbox" id="map-canvas">
            <FoldedMapSvg {...map} variant="hero" interactive />
            <FoldedMapLegend stats={stats} marker={name} locale={locale} />
          </div>
        </div>
      </section>
      <section className="blk qs">
        <div className="wrap">
          <SectionHead {...q} />
          <div className="qgrid">
            {q.cards.map(({ num, title, body }, i) => (
              <article key={num} className={"q q" + (i + 1)}>
                <div
                  className="top"
                  style={{
                    backgroundImage:
                      "url(/map-" + ["people", "sign", "note"][i] + ".svg)",
                  }}
                />
                <div className="body">
                  <div className="num">{num}</div>
                  <h3>{title}</h3>
                  <p>
                    {typeof body === "string"
                      ? body
                      : body(stats.realCustomers, stats.mixed, stats.builders)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      {featured && (
        <section id="zoom" className="blk zoom">
          <div className="wrap">
            <SectionHead {...z} heading={z.heading(name)} />
            <div className="zoomgrid">
              <div className="zoommap">
                <FoldedMapSvg {...map} variant="mini" interactive={false} />
                {fold && (
                  <p className="note">
                    {z.mapNote(getFoldLabel(fold, locale), name)}
                  </p>
                )}
              </div>
              <article className="place">
                <div className="ph">
                  <h3>{name}</h3>
                  <Chips channel={featured} locale={locale} />
                </div>
                <p className="sum">{pickLocalized(featured.summary, locale)}</p>
                <Rules channel={featured} locale={locale} />
                <div className="pf">
                  <span>{z.verifiedMeta(featured.lastVerifiedAt)}</span>
                  <Link href={`/${locale}/channels/${featured.slug}`} className="btn">
                    {z.ctaFullRules}
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>
      )}
      <section id="cases" className="blk cases">
        <div className="wrap">
          <SectionHead
            {...f}
            intro={f.intro(stats.withCaseStudy, stats.withoutCaseStudy)}
          />
          <div className="cgrid">
            {f.featured.map((item) => {
              const c = channels.find((c) => c.slug === item.slug);
              const study = c?.caseStudies.find((s) => s.sourceUrl);
              if (!c || !study) return null;
              return (
                <article key={item.slug} className="case">
                  <div className="stamp">
                    <span>
                      {pickLocalized(c.name, locale)} ·{" "}
                      {dict.enums.audienceType[c.audienceType].label}
                    </span>
                    <span className="src">{f.sourcedBadge}</span>
                  </div>
                  <h3 className="big">
                    {item.headlineBefore}
                    {!item.headlineAfter && <br />}
                    <em>{item.headlineHighlight}</em>
                    {item.headlineAfter}
                  </h3>
                  <p>{pickLocalized(study.summary, locale)}</p>
                  <div className="cf">
                    <a
                      href={study.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      ↗ {item.sourceHost}
                    </a>
                    <Link href={`/${locale}/channels/${c.slug}`}>
                      {f.ctaInspectPlot}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section id="dir" className="blk dir">
        <div className="wrap">
          <SectionHead
            kicker={index.kicker}
            heading={index.heading(stats.total)}
          />
          <Suspense
            fallback={<DirectoryGrid locale={locale} channels={channels} />}
          >
            <DirectoryClient locale={locale} channels={channels} />
          </Suspense>
        </div>
      </section>
      <section className="blk verify" id="verify">
        <div className="wrap">
          <div className="vgrid">
            <div>
              <div className="kicker">
                <i />
                {v.kicker}
              </div>
              <h2>{v.heading}</h2>
              <p className="mt-4 leading-7 text-stone-700">{v.body}</p>
            </div>
            <div className="vlist">
              {[
                [stats.latestVerifiedDate, v.statVerifiedSub],
                [stats.withCaseStudy, v.statSourcedSub],
                [stats.withoutCaseStudy, v.statUnsourcedSub],
                [stats.taiwan + " / " + stats.globalEn, v.statRegionSub],
              ].map(([value, label]) => (
                <div className="v" key={label}>
                  <b>{value}</b>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
function SectionHead({
  kicker,
  heading,
  intro,
}: {
  kicker: string;
  heading: string;
  intro?: string;
}) {
  return (
    <div className="sec-head">
      <div>
        <div className="kicker">
          <i />
          {kicker}
        </div>
        <h2>{heading}</h2>
      </div>
      {intro && <p>{intro}</p>}
    </div>
  );
}
