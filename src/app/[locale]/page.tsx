import type { Metadata } from "next";
import { Suspense } from "react";
import DirectoryClient, { DirectoryGrid } from "@/components/DirectoryClient";
import { ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { getAllChannels } from "@/lib/channels";
import { SUPPORTED_LOCALES, getDictionary, isValidLocale } from "@/lib/i18n";
import { buildAlternates, buildDirectoryJsonLd, buildSocialMetadata, safeJsonLd } from "@/lib/seo";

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
  const metrics = dict.hero.metrics(
    channels.length,
    channels.filter((c) => c.audienceType === "real-customers").length,
    channels.filter((c) => c.localeRegion !== "global-en").length,
  );
  return (
    <main id="main" className="mx-auto wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(buildDirectoryJsonLd(locale, channels)) }}
      />
      <header className="pt-4 pb-1 text-center sm:pt-11 sm:pb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700">
          <ShieldCheck size={15} />
          {dict.hero.trustPill}
        </span>
        <h1 className="my-2 sm:my-3 text-[clamp(1.55rem,8.7vw,3.5rem)] leading-tight font-extrabold tracking-tight">
          {dict.hero.title}
          <span className="ml-[0.06em] inline-block size-[0.18em] rounded-full bg-orange-600 align-baseline">
            <span className="sr-only">.</span>
          </span>
        </h1>
        <p className="text-sm leading-relaxed text-balance text-stone-700 sm:text-lg">{dict.hero.subtitle}</p>
        <p className="mt-2 sm:mt-3 text-[clamp(10px,2.95vw,14px)] font-medium text-stone-600 sm:text-sm">{metrics}</p>
      </header>
      {channels.some((c) => c.sampleData) ? (
        <aside
          role="note"
          className="mt-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <strong>{dict.sampleNotice.title}</strong>
          {dict.format.colon}
          {dict.sampleNotice.body}
        </aside>
      ) : null}

      <Suspense
        fallback={
          <>
            {/* Heights mirror DirectoryClient's presets, toolbar and result row to avoid layout shift. */}
            <div aria-hidden="true" className="h-[52px] sm:h-28 md:h-[66px]" />
            <div aria-hidden="true" className="toolbar h-[106px] lg:h-[66px]" />
            <div aria-hidden="true" className="h-[52px]" />
            <DirectoryGrid locale={locale} channels={channels} />
          </>
        }
      >
        <DirectoryClient channels={channels} locale={locale} />
      </Suspense>
    </main>
  );
}
