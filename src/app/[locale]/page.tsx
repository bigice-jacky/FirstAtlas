import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllChannels, getLatestVerifiedDate } from "@/lib/channels";
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  formatVerifiedDate,
  getDictionary,
  isValidLocale,
  pickLocalized,
} from "@/lib/i18n";
import { buildAlternates, buildDirectoryJsonLd, safeJsonLd } from "@/lib/seo";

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
    openGraph: {
      type: "website",
      title: dict.seo.directoryTitle,
      description: dict.seo.directoryDescription,
      url: alternates.canonical,
      locale: LOCALE_META[locale].ogLocale,
    },
  };
}

// Minimal shell — Phase 2 replaces the visual UI (filters, cards, newsletter form).
export default async function DirectoryPage({ params }: Props) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const channels = getAllChannels();
  const latest = getLatestVerifiedDate(channels);
  const otherLocale = locale === "zh-Hant" ? "en" : "zh-Hant";

  return (
    <main id="main" className="mx-auto max-w-5xl px-4 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(buildDirectoryJsonLd(locale, channels)) }} />
      <nav className="flex justify-end text-sm">
        <Link href={`/${otherLocale}`} hrefLang={otherLocale} lang={otherLocale} className="underline">
          {getDictionary(otherLocale).nav.languageName}
        </Link>
      </nav>
      <header className="mt-6">
        <p className="text-sm font-medium text-zinc-500">{dict.hero.eyebrow}</p>
        <h1 className="mt-2 text-4xl font-bold">{dict.hero.title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-zinc-600">{dict.hero.subtitle}</p>
        <p className="mt-4 text-sm text-zinc-500">
          {channels.length} {dict.hero.stats.channels}
          {latest ? ` · ${dict.hero.stats.lastUpdated} ${formatVerifiedDate(latest, locale)}` : null}
        </p>
      </header>

      {channels.some((c) => c.sampleData) ? (
        <aside role="note" className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>{dict.sampleNotice.title}</strong>
          {dict.format.colon}
          {dict.sampleNotice.body}
        </aside>
      ) : null}

      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {channels.map((c) => (
          <li key={c.slug} className="rounded-lg border border-zinc-200 p-5">
            <h2 className="text-lg font-semibold">
              <Link href={`/${locale}/channels/${c.slug}`} className="hover:underline">
                {pickLocalized(c.name, locale)}
              </Link>
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              {dict.enums.platform[c.platform].label} · {dict.enums.audienceType[c.audienceType].label} ·{" "}
              {dict.enums.localeRegion[c.localeRegion].label} · {dict.enums.promoFriendliness[c.promoFriendliness].label}
            </p>
            <p className="mt-3 text-sm text-zinc-700">{pickLocalized(c.summary, locale)}</p>
            <p className="mt-3 text-xs text-zinc-500">
              {dict.card.lastVerified} {formatVerifiedDate(c.lastVerifiedAt, locale)}
            </p>
          </li>
        ))}
      </ul>

      <footer className="mt-16 border-t border-zinc-200 pt-6 text-sm text-zinc-500">
        <p>{dict.footer.disclaimer}</p>
        <p className="mt-2">
          <a href="/llms.txt" className="underline">
            {dict.footer.llmsTxt}
          </a>{" "}
          ·{" "}
          <a href="/sitemap.xml" className="underline">
            {dict.footer.sitemap}
          </a>
        </p>
      </footer>
    </main>
  );
}
