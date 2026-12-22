import Link from "next/link";
import { getDictionary, type Locale } from "@/lib/i18n";
import NewsletterBanner from "./NewsletterBanner";

export default function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const other = locale === "en" ? "zh-Hant" : "en";
  return (
    <div className="wrap mt-8">
      <NewsletterBanner footer locale={locale} />
      <footer className="mt-10 border-t border-stone-200 py-8 text-sm leading-relaxed text-stone-600">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <strong className="flex items-center gap-1.5 text-zinc-950">
              {/* eslint-disable-next-line @next/next/no-img-element -- Static SVG needs no image optimization. */}
              <img
                src="/brand/firstatlas-icon-light.svg"
                alt=""
                aria-hidden="true"
                width={20}
                height={20}
                className="shrink-0 size-5"
              />
              {t.site.brand}
            </strong>
            <p className="my-2">{t.site.tagline}</p>
            <Link
              href={"/" + other}
              hrefLang={other}
              lang={other}
              aria-label={t.nav.switchLanguage}
              className="font-semibold hover:underline"
            >
              {other === "en" ? "EN" : "繁中"}
            </Link>
          </div>
          <div>
            <h2 className="font-bold text-zinc-900">{t.footer.howWeVerify.heading}</h2>
            <p className="mt-2">{t.footer.howWeVerify.body}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-200 pt-5 text-xs">
          <span>{t.footer.copyright(new Date().getFullYear())}</span>
          <p className="mr-auto">{t.footer.disclaimer}</p>
          <a className="hover:underline" href="/llms.txt">
            {t.footer.llmsTxt}
          </a>
          <a className="hover:underline" href="/sitemap.xml">
            {t.footer.sitemap}
          </a>
        </div>
      </footer>
    </div>
  );
}
