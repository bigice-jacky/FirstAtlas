"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Box,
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
  countAdvancedFilters,
  emptyFilterParams,
  filterChannels,
  getAvailableFacetValues,
  getQuickFilterCounts,
  hasActiveFilters,
  MAX_QUERY_LENGTH,
  parseFilterParams,
  serializeFilterParams,
  type ChannelFilterParams,
} from "@/lib/channel-filters";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { Channel } from "@/lib/schema";
import { IndexCard } from "./MapChannel";

const facets = [
  ["productType", Box],
  ["localeRegion", Globe],
  ["pricing", Coins],
  ["promoFriendliness", Megaphone],
  ["platform", Monitor],
] as const;
export function DirectoryGrid({
  channels,
  locale,
}: {
  channels: Channel[];
  locale: Locale;
}) {
  return channels.length ? (
    <div className="dgrid">
      {channels.map((channel) => (
        <IndexCard key={channel.slug} channel={channel} locale={locale} />
      ))}
    </div>
  ) : null;
}
type Field = Exclude<keyof ChannelFilterParams, "q">;

export default function DirectoryClient({
  locale,
  channels,
}: {
  locale: Locale;
  channels: Channel[];
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Only pull focus back when it was inside the panel; don't jump from elsewhere on the page.
      if (
        document
          .getElementById("advanced-filters")
          ?.contains(document.activeElement)
      )
        trigger.current?.focus();
    }
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const search = useSearchParams().toString();
  const [filters, setFilters] = useState(() =>
    parseFilterParams(new URLSearchParams(search)),
  );
  // Keep URL-only checkboxes mounted after unticking so they retain keyboard focus.
  const [urlSelections, setUrlSelections] = useState<Partial<ChannelFilterParams>>(filters);
  const lastWritten = useRef(search);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (search === lastWritten.current) return;
    // A newer history write may already have superseded this router snapshot.
    if (search !== new URLSearchParams(window.location.search).toString())
      return;
    window.clearTimeout(timer.current);
    lastWritten.current = search;
    const next = parseFilterParams(new URLSearchParams(search));
    setUrlSelections((previous) => getAvailableFacetValues([], previous, next));
    setFilters(next);
  }, [search]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function update(next: ChannelFilterParams, debounce = false) {
    setFilters(next);
    window.clearTimeout(timer.current);
    function writeUrl() {
      const query = serializeFilterParams(next);
      const url = new URL(window.location.href);
      if (
        url.searchParams.toString() !== lastWritten.current ||
        query === lastWritten.current
      )
        return;
      url.search = query;
      lastWritten.current = query;
      window.history.replaceState(null, "", url);
    }
    if (debounce) timer.current = window.setTimeout(writeUrl, 250);
    else writeUrl();
  }

  function toggle<K extends Field>(
    key: K,
    value: ChannelFilterParams[K][number],
  ) {
    const values: readonly string[] = filters[key];
    update({
      ...filters,
      [key]: values.includes(value)
        ? values.filter((v) => v !== value)
        : [...values, value],
    });
  }
  const t = getDictionary(locale);
  const advanced = t.filters.advanced;
  const count = countAdvancedFilters(filters);
  const available = useMemo(
    () => getAvailableFacetValues(channels, urlSelections, filters),
    [channels, urlSelections, filters],
  );
  const index = t.foldedMap.index;
  const active = hasActiveFilters(filters);
  const results = filterChannels(channels, filters);
  const quickCounts = useMemo(() => getQuickFilterCounts(channels, filters), [channels, filters]);
  const reset = () => update(emptyFilterParams());
  const clear = () => update({ ...filters, q: "" });
  function label(key: Field, value: string) {
    const options: Record<string, { label: string }> = t.enums[key];
    return options[value].label;
  }
  return (
    <>
      <div
        className="filters mb-5"
        role="group"
        aria-label={t.hero.quickStart.label}
      >
        <button aria-pressed={!active} onClick={reset}>
          {index.filterAll(quickCounts.all)}
        </button>
        {(
          [
            ["real-customers", index.filterReal(quickCounts.realCustomers)],
            ["mixed", index.filterMix(quickCounts.mixed)],
            ["builders", index.filterBuild(quickCounts.builders)],
          ] as const
        ).map(([value, title]) => (
          <button
            key={value}
            aria-pressed={filters.audienceType.includes(value)}
            onClick={() =>
              update({
                ...filters,
                audienceType: filters.audienceType.includes(value)
                  ? []
                  : [value],
              })
            }
          >
            {title}
          </button>
        ))}
        <button
          aria-pressed={filters.localeRegion.includes("zh-TW")}
          onClick={() =>
            update({
              ...filters,
              localeRegion: filters.localeRegion.includes("zh-TW")
                ? []
                : ["zh-TW"],
            })
          }
        >
          {index.filterTw(quickCounts.taiwan)}
        </button>
      </div>
      <section aria-label={t.filters.heading} className="toolbar">
        <div className="flex flex-wrap items-center gap-2 lg:gap-4">
          <div className="flex h-10 min-w-0 flex-1 items-center gap-2 border-2 border-zinc-900 bg-white px-3 focus-within:ring-2 focus-within:ring-zinc-900">
            <Search size={18} className="text-stone-500" />
            <input
              inputMode="search"
              aria-label={t.filters.searchLabel}
              placeholder={t.filters.searchPlaceholder}
              className="min-w-0 flex-1 outline-none! placeholder:text-[13px] sm:text-sm sm:placeholder:text-sm"
              value={filters.q}
              maxLength={MAX_QUERY_LENGTH}
              onChange={(event) =>
                update({ ...filters, q: event.target.value }, true)
              }
            />
            {filters.q && (
              <button onClick={clear} aria-label={t.filters.clearSearch}>
                <X size={18} />
              </button>
            )}
          </div>
          <button
            ref={trigger}
            className="flex h-10 items-center gap-2 border-2 border-zinc-900 bg-white px-3 text-sm font-semibold hover:border-stone-400 aria-expanded:border-zinc-900"
            aria-expanded={open}
            aria-controls="advanced-filters"
            aria-label={
              (open ? advanced.close : advanced.open) +
              (count ? " · " + advanced.activeCount(count) : "")
            }
            onClick={() => setOpen(!open)}
          >
            <SlidersHorizontal size={16} />
            {advanced.toggle}
            {count > 0 && (
              <span
                aria-hidden="true"
                className="bg-zinc-900 px-1.5 text-xs leading-5 text-white"
              >
                {count}
              </span>
            )}
          </button>
        </div>
        <div
          id="advanced-filters"
          hidden={!open}
          className="mt-3 max-h-[45dvh] overflow-auto border-2 border-zinc-900 bg-white p-4 shadow-[4px_4px_0_#18181B]"
        >
          <button className="btn mb-4" onClick={reset}>
            {t.filters.clearAll}
          </button>
          {facets.filter(([key]) => available[key].length > 0).map(([key, Icon]) => (
            <fieldset key={key} className="mb-4 last:mb-0">
              <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Icon size={16} />
                {t.filters[key]}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {available[key].map((value) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 bg-stone-100 px-2 py-1.5 text-sm has-checked:bg-zinc-900 has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-zinc-900 has-focus-visible:ring-offset-2"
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
        <div
          role="group"
          aria-label={t.filters.activeFilters}
          className="active-filters mt-3"
        >
          <p className="active-filters-label">{t.filters.activeFilters}</p>
          <div className="flex flex-wrap items-center gap-2">
            {filters.q.trim() && (
              <button
                className="pill active-filter min-w-0 wrap-anywhere"
                aria-label={t.filters.removeFilter(filters.q)}
                onClick={clear}
              >
                {t.filters.searchLabel}
                {t.format.colon}
                {filters.q}
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {(["audienceType", ...facets.map(([key]) => key)] as Field[]).flatMap(
              (key) =>
                filters[key].map((value) => (
                  <button
                    key={key + value}
                    className="pill active-filter"
                    aria-label={t.filters.removeFilter(label(key, value))}
                    onClick={() => toggle(key, value)}
                  >
                    {label(key, value)}
                    <X size={14} aria-hidden="true" />
                  </button>
                )),
            )}
            <button className="active-filters-clear" onClick={reset}>
              <RotateCcw size={15} aria-hidden="true" />
              {t.filters.clearAll}
            </button>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 py-4 text-sm text-zinc-700">
        <p role="status">
          {t.filters.resultSummary(results.length, channels.length)}
        </p>
      </div>
      {!results.length && (
        <div className="border-2 p-6 space-y-4 text-center">
          <h2 className="text-xl font-bold">{t.emptyState.title}</h2>
          <p>{t.emptyState.body}</p>
          <button className="btn" onClick={reset}>
            {t.emptyState.reset}
          </button>
        </div>
      )}
      <DirectoryGrid channels={results} locale={locale} />
    </>
  );
}
