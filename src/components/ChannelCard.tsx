import Link from "next/link";
import {
  ArrowUpRight,
  CircleCheck,
  Coins,
  Bot,
  MessagesSquare,
  LayoutGrid,
  Newspaper,
  AtSign,
  Headphones,
  Mail,
  Share2,
  X,
  UsersRound,
  BookOpen,
  Tag,
  Users,
} from "lucide-react";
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

export function Badges({ channel: c, locale, only }: Props & { only?: "audience" | "promo" }) {
  const e = getDictionary(locale).enums;
  return (
    <div className="flex flex-wrap gap-2">
      {only !== "promo" && (
        <span className={"badge " + tones[c.audienceType]}>
          <Users size={14} />
          {e.audienceType[c.audienceType].label}
        </span>
      )}
      {only !== "audience" && (
        <span
          className={"badge " + tones[c.promoFriendliness]}
          title={e.promoFriendliness[c.promoFriendliness].description}
        >
          <Tag size={14} />
          {e.promoFriendliness[c.promoFriendliness].label}
        </span>
      )}
    </div>
  );
}
export function Products({ channel, locale, limit = channel.productTypes.length }: Props & { limit?: number }) {
  const extra = channel.productTypes.length - limit;
  const t = getDictionary(locale);
  const e = t.enums;
  return (
    <div className="flex flex-wrap gap-1.5">
      {channel.productTypes.slice(0, limit).map((p) => (
        <span key={p} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
          {e.productType[p].label}
        </span>
      ))}
      {extra > 0 && (
        <span className="rounded-full bg-stone-100 px-2 py-1 text-xs" aria-label={t.card.moreProductTypes(extra)}>
          +{extra}
        </span>
      )}
    </div>
  );
}
const icons = {
  reddit: Bot,
  forum: MessagesSquare,
  directory: LayoutGrid,
  community: UsersRound,
  media: Newspaper,
  threads: AtSign,
  discord: Headphones,
  newsletter: Mail,
  social: Share2,
  x: X,
  "fb-group": Users,
};
export default function ChannelCard({
  channel: c,
  locale,
  headingLevel: Heading = "h2",
}: Props & { headingLevel?: "h2" | "h3" }) {
  const t = getDictionary(locale);
  const e = t.enums;
  const Icon = icons[c.platform];
  return (
    <Link
      href={"/" + locale + "/channels/" + c.slug}
      className="panel group flex flex-col gap-3 transition hover:border-orange-300 motion-reduce:transition-none hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-stone-200 bg-stone-100 text-zinc-900"
        >
          <Icon size={22} strokeWidth={1.8} />
        </span>
        <div className="mr-auto">
          <Heading className="text-lg leading-tight font-bold">{pickLocalized(c.name, locale)}</Heading>
          <span className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600">
            {e.platform[c.platform].label}
          </span>
        </div>
        <ArrowUpRight className="text-stone-500 group-hover:text-orange-600" size={20} />
      </div>
      <p className="line-clamp-2 min-h-11 text-sm leading-[22px] text-stone-600">
        {pickLocalized(c.summary, locale)}
      </p>
      <Badges channel={c} locale={locale} />
      <Products channel={c} locale={locale} limit={3} />
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-200/80 pt-3 text-xs text-stone-600">
        <span className="inline-flex items-center gap-1">
          <Coins size={14} />
          {e.pricing[c.pricing].label}
        </span>
        <span className="inline-flex items-center gap-1">
          <CircleCheck size={14} />
          <span className="sr-only">{t.card.lastVerified}</span>
          <time dateTime={c.lastVerifiedAt}>{formatVerifiedDate(c.lastVerifiedAt, locale)}</time>
        </span>
        {c.caseStudies.some((cs) => Boolean(cs.sourceUrl)) && (
          <span className="-my-1 ml-auto inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-1 font-semibold text-orange-800">
            <BookOpen size={14} />
            {t.card.caseStudyBadge}
          </span>
        )}
      </div>
    </Link>
  );
}
