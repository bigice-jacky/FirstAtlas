import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "../globals.css";
import { LOCALE_META, SUPPORTED_LOCALES, getDictionary, isValidLocale } from "@/lib/i18n";
import { buildAlternates, getSiteUrl } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = getDictionary(locale);
  const alternates = buildAlternates("", locale);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: dict.seo.directoryTitle, template: `%s | ${dict.site.shortTitle}` },
    description: dict.seo.directoryDescription,
    applicationName: dict.site.shortTitle,
    alternates,
    openGraph: {
      type: "website",
      siteName: dict.site.shortTitle,
      title: dict.seo.directoryTitle,
      description: dict.seo.directoryDescription,
      url: alternates.canonical,
      locale: LOCALE_META[locale].ogLocale,
      alternateLocale: SUPPORTED_LOCALES.filter((l) => l !== locale).map((l) => LOCALE_META[l].ogLocale),
    },
    twitter: { card: "summary_large_image", title: dict.seo.directoryTitle, description: dict.seo.directoryDescription },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <html lang={LOCALE_META[locale].htmlLang}>
      <body className="min-h-screen bg-white text-zinc-900 antialiased">
        <a href="#main" className="sr-only focus:not-sr-only">
          {dict.nav.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
