"use client";

import { useEffect, useState } from "react";
import { getDictionary, type Locale } from "@/lib/i18n";

export default function FreshnessBadge({
  date,
  locale,
}: {
  date: string;
  locale: Locale;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, [date]);

  const fresh = now !== null && now - Date.parse(date) <= 90 * 86400000;
  const t = getDictionary(locale);
  return (
    <>
      <time className="chip soft" dateTime={date}>
        {t.foldedMap.zoom.verifiedMeta(date)}
      </time>
      {now !== null && !fresh && (
        <span className="chip soft text-amber-800">{t.freshness.stale}</span>
      )}
    </>
  );
}
