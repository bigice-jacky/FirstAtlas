import Link from "next/link";
import { getDictionary, type Locale } from "@/lib/i18n";
import { LanguageSwitcherLinks } from "./SiteHeader";
export default function SiteFooter({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).footer;
  return (
    <footer>
      <div className="wrap">
        <Link className="brand" href={"/" + locale}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Static SVG */}
          <img src="/brand/firstatlas-icon-dark.svg" alt="" />
          FirstAtlas
        </Link>
        <div className="flex flex-wrap gap-4">
          <Link href={`/${locale}#verify`}>{t.howWeVerify.heading}</Link>
          <LanguageSwitcherLinks locale={locale} />
          <a href="/llms.txt">llms.txt</a>
          <a href="/sitemap.xml">sitemap.xml</a>
        </div>
        <span>{t.copyright(new Date().getFullYear())}</span>
      </div>
    </footer>
  );
}
