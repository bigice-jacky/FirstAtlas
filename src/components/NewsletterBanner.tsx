"use client";

import { usePathname } from "next/navigation";
import { getDictionary, type Locale } from "@/lib/i18n";
import NewsletterForm from "./NewsletterForm";

export default function NewsletterBanner({ locale, footer = false }: { locale: Locale; footer?: boolean }) {
  const path = usePathname();
  const t = getDictionary(locale).newsletter.banner;
  if (footer && path === "/" + locale) return null;
  return (
    <section
      id="newsletter-signup"
      className="col-span-full my-3 grid scroll-mt-48 items-center gap-5 rounded-2xl bg-[#18181B] p-6 text-white sm:p-8 lg:grid-cols-[1fr_42%] lg:scroll-mt-40"
    >
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-orange-200">
          {/* eslint-disable-next-line @next/next/no-img-element -- Static SVG */}
          <img src="/brand/firstatlas-icon-dark.svg" alt="" aria-hidden="true" width={30} height={30} />
          {t.eyebrow}
        </div>
        <h2 className="mt-3 text-xl font-bold tracking-tight text-balance sm:text-2xl">{t.headline}</h2>
        <p className="mt-2 text-sm text-stone-300">{t.subcopy}</p>
      </div>
      <NewsletterForm locale={locale} source={footer ? "footer" : "directory"} variant="dark" />
    </section>
  );
}
