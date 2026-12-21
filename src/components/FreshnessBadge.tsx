"use client";

import { useEffect, useState } from "react";
import { formatVerifiedDate, type Locale } from "@/lib/i18n";

export default function FreshnessBadge({ date, locale }: { date: string; locale: Locale }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
  }, [date]);

  const fresh = now !== null && now - Date.parse(date) <= 90 * 86400000;
  const en = locale === "en";
  return (
    <>
      <time className="badge border-stone-200 text-zinc-700" dateTime={date}>
        {formatVerifiedDate(date, locale)}
      </time>
      {now !== null && (
        <span className={"badge " + (fresh ? "border-emerald-200 text-emerald-800" : "border-amber-200 text-amber-800")}>
          {fresh ? (en ? "Within 90 days" : "90 天內已驗證") : en ? "Over 90 days ago" : "已超過 90 天"}
        </span>
      )}
    </>
  );
}
