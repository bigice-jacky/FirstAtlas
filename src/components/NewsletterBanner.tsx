"use client";
import { usePathname } from "next/navigation";
import { getDictionary, type Locale } from "@/lib/i18n";
import NewsletterForm from "./NewsletterForm";
export default function NewsletterBanner({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).foldedMap.newsletter;
  const path = usePathname();
  return (
    <section className="news" id="newsletter-signup" aria-labelledby="newsletter-heading">
      <div className="wrap">
        <div>
          <h2 id="newsletter-heading">
            {t.headlineLine1}
            <br />
            {t.headlineLine2}
          </h2>
          <p>{t.subcopy}</p>
        </div>
        <NewsletterForm
          locale={locale}
          source={path === "/" + locale ? "directory" : "footer"}
          variant="planb"
        />
      </div>
    </section>
  );
}
