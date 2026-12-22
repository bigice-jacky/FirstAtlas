"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Box,
  MapPin,
  Users,
  Smartphone,
  Layers,
  Ticket,
  SlidersHorizontal,
  Coins,
  Globe,
  Megaphone,
  Monitor,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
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
import NewsletterBanner from "./NewsletterBanner";
import ChannelCard from "./ChannelCard";

const facets = [
  ["productType", PRODUCT_TYPES, Box],
  ["localeRegion", LOCALE_REGIONS, Globe],
  ["pricing", PRICING_TYPES, Coins],
  ["promoFriendliness", PROMO_FRIENDLINESS, Megaphone],
  ["platform", PLATFORMS, Monitor],
] as const;
const presets = (locale: Locale) => [
  locale === "zh-Hant"
    ? (["taiwanZh", { region: "zh-TW" }, MapPin] as const)
    : (["realCustomersOnly", { audience: "real-customers" }, Users] as const),
  ["mobileApp", { product: "mobile-app" }, Smartphone],
  ["saasAi", { product: "saas,ai-tool" }, Layers],
  ["freeOnly", { pricing: "free" }, Ticket],
] as const;

export function DirectoryGrid({ channels, locale }: { channels: Channel[]; locale: Locale }) {
  const cards = channels.map((channel) => <ChannelCard key={channel.slug} channel={channel} locale={locale} />);
  return (
    <div className="cards">
      {cards.slice(0, 6)}
      <NewsletterBanner locale={locale} />
      {cards.slice(6)}
    </div>
  );
}
type Field = Exclude<keyof ChannelFilterParams, "q">;

export default function DirectoryClient({ locale, channels }: { locale: Locale; channels: Channel[] }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Only pull focus back when it was inside the panel; don't jump from elsewhere on the page.
      if (document.getElementById("advanced-filters")?.contains(document.activeElement)) trigger.current?.focus();
    }
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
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
  const advanced = t.filters.advanced;
  const count = facets.reduce((sum, [key]) => sum + filters[key].length, 0);
  const current = serializeFilterParams(filters);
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
      <div
        data-presets
        role="group"
        aria-label={t.hero.quickStart.label}
        className="flex flex-nowrap items-center gap-2 overflow-x-auto whitespace-nowrap px-1.5 pt-1.5 pb-3 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-7 [&::-webkit-scrollbar]:hidden"
      >
        <span className="mr-1 hidden text-sm font-medium text-stone-600 lg:inline">{t.hero.quickStart.label}</span>
        {presets(locale).map(([key, params, Icon]) => {
          const next = parseFilterParams(params);
          const matched = current === serializeFilterParams(next);
          return (
            <button
              key={key}
              className="pill shrink-0 text-xs sm:text-sm"
              aria-pressed={matched}
              onClick={() => (matched ? reset() : update(next))}
            >
              <Icon size={15} />
              {t.hero.quickStart.chips[key]}
            </button>
          );
        })}
      </div>
      <section aria-label={t.filters.heading} className="toolbar">
        <div className="flex flex-wrap items-center gap-2 lg:gap-4">
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 focus-within:ring-2 focus-within:ring-zinc-900">
            <Search size={18} className="text-stone-500" />
            <input
              inputMode="search"
              aria-label={t.filters.searchLabel}
              placeholder={t.filters.searchPlaceholder}
              className="min-w-0 flex-1 outline-none! placeholder:text-[13px] sm:text-sm sm:placeholder:text-sm"
              value={filters.q}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) => update({ ...filters, q: event.target.value }, true)}
            />
            {filters.q && (
              <button onClick={clear} aria-label={t.filters.clearSearch}>
                <X size={18} />
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label={t.filters.audienceType}
            className="segments order-last flex w-full rounded-lg bg-stone-100 p-1 lg:order-none lg:w-auto"
          >
            <button
              aria-pressed={!filters.audienceType.length}
              onClick={() => update({ ...filters, audienceType: [] })}
            >
              {t.filters.all}
            </button>
            {(["real-customers", "mixed", "builders"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={filters.audienceType.includes(value)}
                onClick={() => update({ ...filters, audienceType: [value] })}
              >
                {label("audienceType", value)}
              </button>
            ))}
          </div>
          <button
            ref={trigger}
            className="flex h-10 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 text-sm font-semibold hover:border-stone-400 aria-expanded:border-zinc-900"
            aria-expanded={open}
            aria-controls="advanced-filters"
            aria-label={(open ? advanced.close : advanced.open) + (count ? " · " + advanced.activeCount(count) : "")}
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={16} />
            {advanced.toggle}
            {count > 0 && (
              <span
                aria-hidden="true"
                className="rounded-full bg-zinc-900 px-1.5 text-xs leading-5 text-white"
              >
                {count}
              </span>
            )}
          </button>
        </div>
        <div
          id="advanced-filters"
          hidden={!open}
          className="mt-3 max-h-[45dvh] overflow-auto rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
        >
          {facets.map(([key, values, Icon]) => (
            <fieldset key={key} className="mb-4 last:mb-0">
              <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Icon size={16} />
                {t.filters[key]}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {values.map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 rounded-md bg-stone-100 px-2 py-1.5 text-sm has-checked:bg-zinc-900 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-zinc-900 has-focus-visible:ring-offset-2"
                  >
                    <input
                      type="checkbox"
                      className="accent-white"
                      checked={(filters[key] as string[]).includes(value)}
                      onChange={() => toggle(key, value)}
                    />
                    {label(key, value)}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>
      {active && (
        <div role="group" aria-label={t.filters.activeFilters} className="mt-3 flex flex-wrap gap-2">
          {filters.q.trim() && (
            <button className="pill active-filter min-w-0 wrap-anywhere" onClick={clear}>
              {filters.q}
              <X size={14} />
            </button>
          )}
          {(["audienceType", ...facets.map(([key]) => key)] as Field[]).flatMap((key) =>
            filters[key].map((value) => (
              <button key={key + value} className="pill active-filter" onClick={() => toggle(key, value)}>
                {label(key, value)}
                <X size={14} />
              </button>
            )),
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 py-4 text-sm text-zinc-700">
        <p role="status">{t.filters.resultSummary(results.length, channels.length)}</p>
        {active && (
          <button className="flex items-center gap-1.5 hover:underline" onClick={reset}>
            <RotateCcw size={15} />
            {t.filters.clearAll}
          </button>
        )}
      </div>
      {!results.length && (
        <div className="panel space-y-4 text-center">
          <h2 className="text-xl font-bold">{t.emptyState.title}</h2>
          <p>{t.emptyState.body}</p>
          <button className="primary" onClick={reset}>
            {t.emptyState.reset}
          </button>
        </div>
      )}
      <DirectoryGrid channels={results} locale={locale} />
    </>
  );
}
