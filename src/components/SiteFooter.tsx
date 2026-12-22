import { Mail } from "lucide-react";
import { getDictionary, type Locale } from "@/lib/i18n";
import NewsletterForm from "./NewsletterForm";

export default function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  return (
    <footer className="wrap mt-12">
      <section
        id="newsletter-signup"
        className="panel flex scroll-mt-20 flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex gap-4">
          <Mail className="shrink-0 text-orange-600" size={32} />
          <div>
            <h2 className="text-xl font-bold">
              {locale === "en"
                ? "Weekly 3 tested channels + post templates"
                : "每週精選 3 個實測有效通路＋發文模板"}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">{t.newsletter.privacy}</p>
          </div>
        </div>
        <NewsletterForm locale={locale} source="footer" />
      </section>
      <div className="flex flex-wrap items-center gap-4 py-7 text-sm text-zinc-600">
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
        <p className="mr-auto">{t.footer.disclaimer}</p>
        <a href="/llms.txt">llms.txt</a>
        <a href="/sitemap.xml">sitemap.xml</a>
      </div>
    </footer>
  );
}
