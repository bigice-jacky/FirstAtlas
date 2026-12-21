import type { Metadata } from "next";
import { Suspense } from "react";
import DirectoryClient from "@/components/DirectoryClient";
import ChannelCard from "@/components/ChannelCard";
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
  const en = locale === "en";
  const stats = [
    [channels.length, en ? "Channels" : "收錄通路"],
    [
      channels.filter((c) => c.audienceType === "real-customers").length,
      dict.enums.audienceType["real-customers"].label,
    ],
    [channels.filter((c) => c.localeRegion !== "global-en").length, en ? "Taiwan" : "台灣繁中"],
  ] as const;
  return (
    <main id="main" className="mx-auto wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(buildDirectoryJsonLd(locale, channels)) }}
      />
      <header className="flex flex-col gap-6 py-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            {dict.hero.title}
            <span className="text-orange-600">.</span>
          </h1>
          <p className="mt-3 text-zinc-700">
            {en
              ? "Discover where to reach potential customers, get feedback, and share your product."
              : "依受眾與產品類型找到合適的推廣通路，掌握發文規則與避雷技巧。"}
          </p>
        </div>
        <dl className="flex shrink-0 justify-center divide-x divide-stone-300">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse px-4 text-center sm:px-6">
              <dt className="text-sm text-zinc-600">{label}</dt>
              <dd className="text-3xl font-bold">{n}</dd>
            </div>
          ))}
        </dl>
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
            <div aria-hidden="true">
              <div className="panel space-y-4">
                <div className="h-[50px] rounded-lg bg-stone-100" />
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <strong className="mr-1 text-sm">{dict.filters.audienceType}</strong>
                  <span className="pill">{en ? "All" : "全部"}</span>
                  {(["real-customers", "mixed", "builders"] as const).map((value) => (
                    <span key={value} className="pill">
                      <span className="size-2.5 rounded-full bg-stone-300" />
                      {dict.enums.audienceType[value].label}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="h-11 rounded-lg bg-stone-100 last:col-span-2 md:last:col-span-1" />
                  ))}
                </div>
              </div>
              <div className="h-15" />
            </div>
            <div className="cards">
              {channels.map((channel) => (
                <ChannelCard key={channel.slug} channel={channel} locale={locale} />
              ))}
            </div>
          </>
        }
      >
        <DirectoryClient channels={channels} locale={locale} />
      </Suspense>
    </main>
  );
}
