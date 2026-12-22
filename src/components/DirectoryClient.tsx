"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Box, ChevronDown, Coins, Globe, Megaphone, Monitor, RotateCcw, Search, X } from "lucide-react";
import {
  emptyFilterParams,
  filterChannels,
  hasActiveFilters,
  MAX_QUERY_LENGTH,
  parseFilterParams,
  serializeFilterParams,
  type ChannelFilterParams,
} from "@/lib/channel-filters";
import { getDictionary, type Locale } from "@/lib/i18n";
import {
  PRODUCT_TYPES,
  LOCALE_REGIONS,
  PRICING_TYPES,
  PROMO_FRIENDLINESS,
  PLATFORMS,
  type Channel,
} from "@/lib/schema";
import ChannelCard from "./ChannelCard";

const facets = [
  ["productType", PRODUCT_TYPES, Box],
  ["localeRegion", LOCALE_REGIONS, Globe],
  ["pricing", PRICING_TYPES, Coins],
  ["promoFriendliness", PROMO_FRIENDLINESS, Megaphone],
  ["platform", PLATFORMS, Monitor],
] as const;
const dots = { "real-customers": "bg-emerald-600", mixed: "bg-amber-500", builders: "bg-indigo-500" };
type Field = Exclude<keyof ChannelFilterParams, "q">;

export default function DirectoryClient({ locale, channels }: { locale: Locale; channels: Channel[] }) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      const menu = panel.current?.querySelector<HTMLDetailsElement>('details[name="facets"][open]');
      if (menu && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const search = useSearchParams().toString();
  const [filters, setFilters] = useState(() => parseFilterParams(new URLSearchParams(search)));
  const lastWritten = useRef(search);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (search === lastWritten.current) return;
    // A newer history write may already have superseded this router snapshot.
    if (search !== new URLSearchParams(window.location.search).toString()) return;
    window.clearTimeout(timer.current);
    lastWritten.current = search;
    setFilters(parseFilterParams(new URLSearchParams(search)));
  }, [search]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function update(next: ChannelFilterParams, debounce = false) {
    setFilters(next);
    window.clearTimeout(timer.current);
    function writeUrl() {
      const query = serializeFilterParams(next);
      const url = new URL(window.location.href);
      if (url.searchParams.toString() !== lastWritten.current || query === lastWritten.current) return;
      url.search = query;
      lastWritten.current = query;
      window.history.replaceState(null, "", url);
    }
    if (debounce) timer.current = window.setTimeout(writeUrl, 250);
    else writeUrl();
  }

  function toggle<K extends Field>(key: K, value: ChannelFilterParams[K][number]) {
    const values: readonly string[] = filters[key];
    update({ ...filters, [key]: values.includes(value) ? values.filter((v) => v !== value) : [...values, value] });
  }
  const t = getDictionary(locale);
  const en = locale === "en";
  const active = hasActiveFilters(filters);
  const results = filterChannels(channels, filters);
  const reset = () => update(emptyFilterParams());
  const clear = () => update({ ...filters, q: "" });
  function label(key: Field, value: string) {
    const options: Record<string, { label: string }> = t.enums[key];
    return options[value].label;
  }
  return (
    <>
      <section
        ref={panel}
        aria-label={t.filters.heading}
        className="panel space-y-4"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            const menu = event.target instanceof Element && event.target.closest("details");
            if (menu) {
              menu.open = false;
              menu.querySelector("summary")?.focus();
            }
          }
        }}
      >
        <div className="flex items-center gap-3 rounded-lg border border-stone-300 px-3 focus-within:border-orange-600">
          <Search size={20} />
          <input
            aria-label={t.filters.searchLabel}
            placeholder={en ? "Search channels, rules or tags…" : "搜尋通路、規則或標籤…"}
            className="min-w-0 flex-1 py-3 outline-none!"
            value={filters.q}
            maxLength={MAX_QUERY_LENGTH}
            onChange={(event) => update({ ...filters, q: event.target.value }, true)}
          />
          {filters.q && (
            <button onClick={clear} aria-label={en ? "Clear search" : "清除搜尋"}>
              <X size={18} />
            </button>
          )}
        </div>
        <div
          role="group"
          aria-label={t.filters.audienceType}
          className="flex flex-wrap items-center gap-2 sm:gap-3"
        >
          <strong className="mr-1 text-sm">{t.filters.audienceType}</strong>
          <button
            className="pill"
            aria-pressed={!filters.audienceType.length}
            onClick={() => update({ ...filters, audienceType: [] })}
          >
            {en ? "All" : "全部"}
          </button>
          {(["real-customers", "mixed", "builders"] as const).map((value) => (
            <button
              key={value}
              className="pill"
              aria-pressed={filters.audienceType.includes(value)}
              onClick={() => toggle("audienceType", value)}
            >
              <span className={"size-2.5 rounded-full " + dots[value]} />
              {label("audienceType", value)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
          {facets.map(([key, values, Icon]) => (
            <details
              name="facets"
              key={key}
              className="relative last:col-span-2 md:last:col-span-1"
              onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
              }}
            >
              <summary className="flex h-full min-h-11 list-none [&::-webkit-details-marker]:hidden items-center gap-2 rounded-lg border border-stone-300 px-2 text-sm font-medium hover:border-zinc-600 sm:px-3">
                <Icon size={17} />
                {t.filters[key]}{filters[key].length > 0 && ` (${filters[key].length})`}
                <ChevronDown className="ml-auto" size={16} />
              </summary>
              <div className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-stone-200 bg-white p-1 shadow-lg">
                {values.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 rounded p-2 text-sm hover:bg-stone-100"
                  >
                    <input
                      type="checkbox"
                      className="accent-zinc-900"
                      checked={(filters[key] as string[]).includes(value)}
                      onChange={() => toggle(key, value)}
                    />
                    {label(key, value)}
                  </label>
                ))}
              </div>
            </details>
          ))}
        </div>
        {active && (
          <div role="group" aria-label={t.filters.activeFilters} className="flex flex-wrap gap-2">
            {filters.q.trim() && (
              <button className="pill min-w-0 wrap-anywhere" onClick={clear}>
                {filters.q}
                <X size={14} />
              </button>
            )}
            {(["audienceType", ...facets.map(([key]) => key)] as Field[]).flatMap((key) =>
              filters[key].map((value) => (
                <button key={key + value} className="pill" onClick={() => toggle(key, value)}>
                  {label(key, value)}
                  <X size={14} />
                </button>
              )),
            )}
          </div>
        )}
      </section>
      <div className="flex items-center justify-between gap-2 py-5 text-sm text-zinc-700">
        <p role="status">
          {en
            ? "Showing " + results.length + " of " + channels.length + " channels"
            : "顯示 " + results.length + " / " + channels.length + " 個通路"}
        </p>
        {active && (
          <button className="flex items-center gap-1.5 hover:underline" onClick={reset}>
            <RotateCcw size={15} />
            {t.filters.clearAll}
          </button>
        )}
      </div>
      {results.length ? (
        <div className="cards">
          {results.map((channel) => (
            <ChannelCard key={channel.slug} channel={channel} locale={locale} />
          ))}
        </div>
      ) : (
        <div className="panel space-y-4 text-center">
          <h2 className="text-xl font-bold">{t.emptyState.title}</h2>
          <p>{t.emptyState.body}</p>
          <button className="primary" onClick={reset}>
            {t.emptyState.reset}
          </button>
        </div>
      )}
    </>
  );
}
