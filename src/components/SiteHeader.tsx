"use client";

import { localeCookieString } from "@/lib/locale-redirect";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState, useRef } from "react";
import { Menu, X } from "lucide-react";
import { getDictionary, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n";

function Languages({ locale }: { locale: Locale }) {
  const query = useSearchParams().toString();
  return <LanguageLinks locale={locale} query={query} />;
}

function LanguageLinks({
  locale,
  query = "",
}: {
  locale: Locale;
  query?: string;
}) {
  const path = usePathname();
  return (
    <span className="flex gap-2 text-sm font-semibold">
      {SUPPORTED_LOCALES.map((lang, i) => (
        <span key={lang}>
          {i > 0 && <span className="mr-2 text-stone-400">/</span>}
          <Link
            lang={lang}
            hrefLang={lang}
            onClick={() => {
              document.cookie = localeCookieString(lang);
            }}
            aria-current={lang === locale ? "page" : undefined}
            className="opacity-70 aria-[current]:opacity-100 hover:underline"
            href={
              path.replace(/^\/[^/]+/, "/" + lang) + (query ? "?" + query : "")
            }
          >
            {lang === "en" ? "EN" : "繁中"}
          </Link>
        </span>
      ))}
    </span>
  );
}

export function LanguageSwitcherLinks({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={<LanguageLinks locale={locale} />}>
      <Languages locale={locale} />
    </Suspense>
  );
}
function LocaleSwitcher({ locale }: { locale: Locale }) {
  return (
    <nav aria-label={getDictionary(locale).nav.switchLanguage}>
      <LanguageSwitcherLinks locale={locale} />
    </nav>
  );
}

export default function SiteHeader({ locale }: { locale: Locale }) {
  const {
    site,
    nav,
    foldedMap: { nav: n },
  } = getDictionary(locale);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = [
    ["map", n.foldedMap],
    ["zoom", n.zoomIn],
    ["cases", n.fieldNotes],
    ["dir", n.allChannels],
  ].map(([id, label]) => (
    <Link key={id} href={`/${locale}#${id}`}>
      {label}
    </Link>
  ));
  return (
    <header
      className="nav sticky top-0 z-30"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setOpen(false);
      }}
    >
      <div className="wrap">
        <Link href={"/" + locale} className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- Static SVG */}
          <img src="/brand/firstatlas-icon-light.svg" alt="" />
          FirstAtlas
          <span className="sub hidden sm:inline">{site.brandSubtitle}</span>
        </Link>
        <div className="hidden md:contents">
          <nav className="sections" aria-label={nav.pageSections}>{links}</nav>
          <LocaleSwitcher locale={locale} />
          <a className="btn" href="#newsletter-signup">
            {nav.newsletter}
          </a>
        </div>
        <div className="ml-auto flex items-center gap-3 md:hidden">
          <a className="mlang" href="#newsletter-signup">
            {nav.newsletterShort}
          </a>
          <button
            ref={toggle}
            aria-label={n.menuLabel}
            aria-expanded={open}
            aria-controls="drawer"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <div
        id="drawer"
        hidden={!open}
        className="absolute w-full border-y-2 bg-stone-50 p-5 md:hidden"
      >
        <nav className="grid gap-4 mb-5" aria-label={nav.mobileSections}>{links}</nav>
        <LocaleSwitcher locale={locale} />
      </div>
    </header>
  );
}
