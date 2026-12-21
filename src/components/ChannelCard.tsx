import Link from "next/link";
import { ArrowUpRight, CircleCheck, Coins, Globe, Monitor, Tag, Users } from "lucide-react";
import { formatVerifiedDate, getDictionary, pickLocalized, type Locale } from "@/lib/i18n";
import type { Channel } from "@/lib/schema";

type Props = { channel: Channel; locale: Locale };
const green = "bg-emerald-50 text-emerald-800 border-emerald-200";
const amber = "bg-amber-50 text-amber-800 border-amber-200";
const tones = {
  "real-customers": green,
  mixed: amber,
  builders: "bg-indigo-50 text-indigo-800 border-indigo-200",
  high: green,
  medium: amber,
  strict: "bg-rose-50 text-rose-800 border-rose-200",
};

export function Badges({ channel: c, locale }: Props) {
  const e = getDictionary(locale).enums;
  return (
    <div className="flex flex-wrap gap-2">
      <span className={"badge " + tones[c.audienceType]}>
        <Users size={14} />
        {e.audienceType[c.audienceType].label}
      </span>
      <span
        className={"badge " + tones[c.promoFriendliness]}
        title={e.promoFriendliness[c.promoFriendliness].description}
      >
        <Tag size={14} />
        {e.promoFriendliness[c.promoFriendliness].label}
      </span>
    </div>
  );
}
export function Products({ channel, locale }: Props) {
  const e = getDictionary(locale).enums;
  return (
    <div className="flex flex-wrap gap-1.5">
      {channel.productTypes.map((p) => (
        <span key={p} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
          {e.productType[p].label}
        </span>
      ))}
    </div>
  );
}
export default function ChannelCard({
  channel: c,
  locale,
  headingLevel: Heading = "h2",
}: Props & { headingLevel?: "h2" | "h3" }) {
  const t = getDictionary(locale);
  const e = t.enums;
  const color =
    c.platform === "reddit"
      ? "bg-orange-600"
      : c.platform === "forum"
        ? "bg-indigo-500"
        : c.slug.startsWith("future")
          ? "bg-violet-700"
          : c.platform === "directory"
            ? "bg-blue-600"
            : "bg-zinc-800";
  return (
    <Link
      href={"/" + locale + "/channels/" + c.slug}
      className="panel group flex flex-col gap-3 transition hover:border-stone-300 hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={"grid size-12 shrink-0 place-items-center rounded-lg text-3xl font-bold text-white " + color}
        >
          {c.name.en[0]}
        </span>
        <div className="mr-auto">
          <Heading className="text-lg leading-tight font-bold">{pickLocalized(c.name, locale)}</Heading>
          <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
            <Monitor size={14} />
            {e.platform[c.platform].label}
          </span>
        </div>
        <ArrowUpRight className="group-hover:text-orange-600" size={20} />
      </div>
      <Badges channel={c} locale={locale} />
      <p className="line-clamp-3 text-sm leading-relaxed text-zinc-700">{pickLocalized(c.summary, locale)}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2 text-[13px]">
        <Globe size={15} />
        {e.localeRegion[c.localeRegion].label}
        <Coins className="ml-2" size={15} />
        {e.pricing[c.pricing].label}
      </div>
      <Products channel={c} locale={locale} />
      <div className="flex items-center gap-2 border-t border-stone-200 pt-3 text-xs text-zinc-600">
        <CircleCheck size={15} className="text-emerald-700" />
        {t.card.lastVerified} {formatVerifiedDate(c.lastVerifiedAt, locale)}
      </div>
    </Link>
  );
}
