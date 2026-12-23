import Link from "next/link";
import {
  getDictionary,
  pickLocalized,
  pickLocalizedList,
  type Locale,
} from "@/lib/i18n";
import { getKeyRuleLine, hasRealCaseStudy, isKeyPromoRule } from "@/lib/folded-map";
import type { Channel } from "@/lib/schema";
type Props = { channel: Channel; locale: Locale };
const colors = { "real-customers": "real", mixed: "mix", builders: "build" };

export function IndexCard({
  channel: c,
  locale,
  near = false,
}: Props & { near?: boolean }) {
  const { enums: e, foldedMap: t } = getDictionary(locale);
  return (
    <Link
      className={"d " + colors[c.audienceType]}
      href={`/${locale}/channels/${c.slug}`}
    >
      <div className="bar" />
      <div className="in">
        <div className="row">
          <h3>{pickLocalized(c.name, locale)}</h3>
          <span className="aud">{e.audienceType[c.audienceType].label}</span>
        </div>
        {!near && (
          <div className="meta">
            {[
              e.platform[c.platform].label,
              e.localeRegion[c.localeRegion].label,
              e.pricing[c.pricing].label,
              hasRealCaseStudy(c) && t.index.hasCaseBadge,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
        )}
        <div className="rule">{getKeyRuleLine(c, locale)}</div>
      </div>
    </Link>
  );
}
export function Chips({
  channel: c,
  locale,
  detail = false,
}: Props & { detail?: boolean }) {
  const { enums: e, foldedMap: t, format } = getDictionary(locale);
  return (
    <>
      <span className={"chip " + colors[c.audienceType]}>
        {e.audienceType[c.audienceType].label}
      </span>
      <span className="chip soft">
        {t.detail.specFriendliness}
        {format.colon}
        {e.promoFriendliness[c.promoFriendliness].label}
      </span>
      {detail && (
        <span className="chip soft">{e.platform[c.platform].label}</span>
      )}
      <span className="chip soft">{e.localeRegion[c.localeRegion].label}</span>
      <span className="chip soft">{e.pricing[c.pricing].label}</span>
    </>
  );
}
export function Rules({ channel, locale }: Props) {
  return (
    <ol className="rules">
      {pickLocalizedList(channel.promoRules, locale).map((rule, i) => (
        <li
          key={i}
          className={isKeyPromoRule(channel.slug, rule) ? "key" : ""}
        >
          <span className="n">{i + 1}</span>
          <span>{rule}</span>
        </li>
      ))}
    </ol>
  );
}
