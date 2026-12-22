"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Mail } from "lucide-react";
import { getDictionary, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";

function Languages({ locale }: { locale: Locale }) {
  const query = useSearchParams().toString();
  return <LanguageLinks locale={locale} query={query} />;
}

function LanguageLinks({ locale, query = "" }: { locale: Locale; query?: string }) {
  const path = usePathname();
  return (
    <nav aria-label={getDictionary(locale).nav.switchLanguage} className="flex gap-2 text-sm font-semibold">
      {SUPPORTED_LOCALES.map((lang, i) => (
        <span key={lang}>
          {i > 0 && <span className="mr-2 text-stone-400">/</span>}
          <Link
            lang={lang}
            hrefLang={lang}
            aria-current={lang === locale ? "page" : undefined}
            className="aria-[current]:text-orange-700 hover:underline"
            href={path.replace(/^\/[^/]+/, "/" + lang) + (query ? "?" + query : "")}
          >
            {lang === "en" ? "EN" : "繁中"}
          </Link>
        </span>
      ))}
    </nav>
  );
}

export default function SiteHeader({ locale }: { locale: Locale }) {
  const { site, nav } = getDictionary(locale);
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="wrap flex h-16 items-center gap-3 sm:gap-6">
        <Link
          href={"/" + locale}
          className="mr-auto flex items-center gap-2 text-lg font-extrabold tracking-tight sm:text-2xl"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Static SVG needs no image optimization. */}
          <img
            src="/brand/firstatlas-icon-light.svg"
            alt=""
            aria-hidden="true"
            width={32}
            height={32}
            className="shrink-0 size-7 sm:size-8"
          />
          <span>
            {site.brand}
            {locale === "zh-Hant" && (
              <span className="block text-xs font-medium tracking-normal text-zinc-600">
                {site.brandSubtitle}
              </span>
            )}
          </span>
        </Link>
        <Suspense fallback={<LanguageLinks locale={locale} />}>
          <Languages locale={locale} />
        </Suspense>
        <a
          href="#newsletter-signup"
          className="primary"
          aria-label={nav.newsletter}
          onClick={(event) => {
            event.preventDefault();
            document
              .getElementById("newsletter-signup")
              ?.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
              });
            document
              .querySelector<HTMLInputElement>("#newsletter-signup input[type='email']")
              ?.focus({ preventScroll: true });
          }}
        >
          <Mail size={17} />
          <span className="hidden sm:inline">{nav.newsletter}</span>
        </a>
      </div>
    </header>
  );
}
