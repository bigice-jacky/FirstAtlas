import NewsletterBanner from "@/components/NewsletterBanner";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import "../globals.css";
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  getDictionary,
  isValidLocale,
} from "@/lib/i18n";
import { buildAlternates, buildSocialMetadata, getSiteUrl } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const dict = getDictionary(locale);
  const alternates = buildAlternates("", locale);
  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      default: dict.seo.directoryTitle,
      template: `%s | ${dict.site.brand}`,
    },
    description: dict.seo.directoryDescription,
    applicationName: dict.site.shortTitle,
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

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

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
      <body className="min-h-screen bg-stone-50 text-zinc-900 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-zinc-950 focus:px-4 focus:py-3 focus:font-semibold focus:text-white focus:shadow-lg"
        >
          {dict.nav.skipToContent}
        </a>
        <SiteHeader locale={locale} />
        {children}
        <NewsletterBanner locale={locale} />
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
