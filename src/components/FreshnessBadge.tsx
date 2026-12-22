"use client";

import { useEffect, useState } from "react";
import { formatVerifiedDate, getDictionary, type Locale } from "@/lib/i18n";

export default function FreshnessBadge({ date, locale }: { date: string; locale: Locale }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, [date]);

  const fresh = now !== null && now - Date.parse(date) <= 90 * 86400000;
  const t = getDictionary(locale).freshness;
  return (
    <>
      <time className="badge border-stone-200 text-zinc-700" dateTime={date}>
        {formatVerifiedDate(date, locale)}
      </time>
      {now !== null && (
        <span
          className={
            "badge " + (fresh ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800")
          }
        >
          {fresh ? t.fresh : t.stale}
        </span>
      )}
    </>
  );
}
