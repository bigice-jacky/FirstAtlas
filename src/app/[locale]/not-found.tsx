import Link from "next/link";
import { DEFAULT_LOCALE, getDictionary } from "@/lib/i18n";

// not-found.tsx does not receive params; show bilingual copy.
export default function NotFound() {
  const zh = getDictionary(DEFAULT_LOCALE);
  const en = getDictionary("en");
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">
        {zh.seo.notFoundTitle} / {en.seo.notFoundTitle}
      </h1>
      <p className="mt-4 text-zinc-600">{zh.seo.notFoundBody}</p>
      <p className="mt-1 text-zinc-600">{en.seo.notFoundBody}</p>
      <p className="mt-8 flex justify-center gap-6">
        <Link className="underline" href="/zh-Hant">
          {zh.channel.backToDirectory}
        </Link>
        <Link className="underline" href="/en">
          {en.channel.backToDirectory}
        </Link>
      </p>
    </main>
  );
}
