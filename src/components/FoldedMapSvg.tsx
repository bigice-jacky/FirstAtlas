import { useId } from "react";
import { getDictionary, pickLocalized, type Locale } from "@/lib/i18n";
import type { Channel } from "@/lib/schema";
import {
  getMapFolds,
  getMapShortName,
  hasRealCaseStudy,
  type DirectoryStats,
} from "@/lib/folded-map";

type Props = {
  channels: Channel[];
  locale: Locale;
  variant: "hero" | "mini";
  highlightSlug: string;
  interactive?: boolean;
};
const colors = { "real-customers": "real", mixed: "mix", builders: "build" };

function panel(index: number, stacked: boolean) {
  const width = stacked ? 640 : 692 / 3;
  const left = stacked ? 0 : index * (width + 14);
  const drop = stacked ? 470 : 400;
  const slope = (index === 1 ? 1 : -1) * (stacked ? 42 : 44);
  const top = (stacked ? 14 + index * 568 : 26) + Math.max(0, -slope);
  // All four corners form a parallelogram, so the bilinear cross term vanishes.
  const point = (u: number, v: number) => ({
    x: left + width * u,
    y: top + slope * u + drop * v,
  });
  function rect(u = 0, v = 0, end = 1, bottom = 1) {
    return [point(u, v), point(end, v), point(end, bottom), point(u, bottom)]
      .map(({ x, y }) => x.toFixed(1) + "," + y.toFixed(1))
      .join(" ");
  }
  return {
    point,
    rect,
    angle: (Math.atan2(slope, width) * 180) / Math.PI,
    captionY: top + Math.max(0, slope) + drop + (stacked ? 42 : 34),
  };
}

function MapView({
  channels,
  locale,
  highlightSlug,
  interactive,
  variant,
  stacked,
}: Props & { stacked: boolean }) {
  const id = useId();
  const {
    foldedMap: { hero, index },
    enums,
  } = getDictionary(locale);
  const folds = getMapFolds(channels);
  const panels = folds.map((_, i) => panel(i, stacked));
  const labels = variant === "hero" || stacked;
  return (
    <svg
      className={
        "fmap " +
        (stacked ? "block md:hidden" : "hidden md:block")
      }
      viewBox={stacked ? "-24 -6 688 1730" : "-28 -8 776 600"}
      role={interactive ? "group" : "img"}
      aria-label={hero.mapAriaLabel(channels.length)}
    >
      <defs>
        <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1.1" fill="#18181B" opacity=".13" />
        </pattern>
      </defs>
      {panels.map((p, i) => (
        <polygon
          key={i}
          points={p.rect()}
          transform="translate(7 9)"
          fill="#18181B"
          opacity=".08"
        />
      ))}
      {panels.map(({ point, rect, angle, captionY }, i) => {
        const rows = Math.max(9, folds[i].length),
          rh = (0.93 - (rows - 1) * 0.014) / rows;
        return (
          <g key={i} data-fold={i + 1}>
            <polygon
              points={rect()}
              fill={i ? "#FFFFFF" : "#FFF7ED"}
              stroke="#18181B"
              strokeWidth="2.5"
            />
            <polygon points={rect()} fill={`url(#${id})`} />
            {folds[i].map((c, k) => {
              const v = 0.035 + k * (rh + 0.014),
                mid = v + rh / 2;
              const { x, y } = point(0.512, mid);
              const mixed = c.audienceType === "mixed",
                ink = mixed ? "#18181B" : "#FFF7ED";
              const marked = c.slug === highlightSlug,
                sourced = hasRealCaseStudy(c);
              const marker = point(0.125, mid);
              const name = getMapShortName(c, locale);
              const units = Array.from(name).reduce(
                (n, ch) => n + (/[^\x00-\x7F]/.test(ch) ? 1 : 0.59),
                0,
              );
              const tile = (
                <g className="tile">
                  <polygon
                    className={"t-" + colors[c.audienceType]}
                    points={rect(0.05, v, 0.95, v + rh)}
                  />
                  {labels && (
                    <>
                      {[0, 1, 2].map((s) => {
                        const start = v + rh * (0.22 + s * 0.2);
                        return (
                          <polygon
                            key={s}
                            points={rect(0.075, start, 0.11, start + rh * 0.14)}
                            fill={ink}
                            opacity=".55"
                          />
                        );
                      })}
                      <text
                        x={x}
                        y={y + 5.5}
                        textAnchor="middle"
                        className={
                          "tname " + (mixed ? "lbl-dark" : "lbl-light")
                        }
                        style={{
                          fontSize: Math.min(
                            stacked ? 30 : 17,
                            (stacked ? 455 : marked ? 148 : 174) / units,
                          ),
                        }}
                        transform={`rotate(${angle} ${x} ${y})`}
                      >
                        {name}
                      </text>
                      {sourced && (
                        <polygon
                          data-case-mark="true"
                          points={rect(
                            0.905,
                            v + rh * 0.32,
                            0.932,
                            v + rh * 0.68,
                          )}
                          fill={ink}
                        />
                      )}
                    </>
                  )}
                  {marked && (
                    <>
                      <circle
                        cx={marker.x}
                        cy={marker.y}
                        r="11"
                        fill="#FFF7ED"
                        stroke="#18181B"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx={marker.x}
                        cy={marker.y}
                        r="5"
                        fill="#EA580C"
                      />
                    </>
                  )}
                </g>
              );
              return interactive ? (
                <a
                  key={c.slug}
                  href={`/${locale}/channels/${c.slug}`}
                  tabIndex={0}
                  aria-label={[
                    pickLocalized(c.name, locale),
                    enums.audienceType[c.audienceType].label,
                    sourced && index.hasCaseBadge,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {tile}
                </a>
              ) : (
                <g key={c.slug}>{tile}</g>
              );
            })}
            <text
              x={point(0.5, 1).x}
              y={captionY}
              className="cap"
              style={{ fontSize: stacked ? 24 : locale === "en" ? 12 : 15 }}
              textAnchor="middle"
            >
              {hero.foldCaption(
                i + 1,
                enums.localeRegion[i ? "global-en" : "zh-TW"].label,
                folds[i].length,
              )}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function FoldedMapSvg(props: Props) {
  return (
    <>
      <MapView {...props} stacked={false} />
      <MapView {...props} stacked />
    </>
  );
}

export function FoldedMapLegend({
  stats,
  locale,
  marker,
}: {
  stats: DirectoryStats;
  locale: Locale;
  marker: string;
}) {
  const h = getDictionary(locale).foldedMap.hero;
  return (
    <ul className="legend">
      {(
        [
          ["real", h.legendReal, stats.realCustomers],
          ["mix", h.legendMix, stats.mixed],
          ["build", h.legendBuild, stats.builders],
        ] as const
      ).map(([key, label, n]) => (
        <li key={key}>
          <i className={"sw t-" + key} />
          <b>{label}</b>
          <span>{n}</span>
        </li>
      ))}
      <li>{h.legendMarker(marker)}</li>
      <li>
        <i className="cmark" />
        {h.legendCaseMark}
      </li>
    </ul>
  );
}
