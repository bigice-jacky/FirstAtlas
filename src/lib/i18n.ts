import type {
  AudienceType,
  LocaleRegion,
  LocalizedList,
  LocalizedText,
  Platform,
  Pricing,
  ProductType,
  PromoFriendliness,
} from "./schema";

export const SUPPORTED_LOCALES = ["zh-Hant", "en"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "zh-Hant";

/** BCP-47 tags used for `<html lang>`, OpenGraph and Intl formatting. */
export const LOCALE_META: Record<Locale, { htmlLang: string; ogLocale: string; intl: string; label: string }> = {
  "zh-Hant": { htmlLang: "zh-Hant", ogLocale: "zh_TW", intl: "zh-Hant-TW", label: "繁體中文" },
  en: { htmlLang: "en", ogLocale: "en_US", intl: "en-US", label: "English" },
};

export function isValidLocale(value: unknown): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function pickLocalized(text: LocalizedText, locale: Locale): string {
  return locale === "zh-Hant" ? text.zhHant : text.en;
}

export function pickLocalizedList(list: LocalizedList, locale: Locale): string[] {
  return locale === "zh-Hant" ? list.zhHant : list.en;
}

/**
 * Formats a `YYYY-MM-DD` date for display. Interpreted in UTC so the output is
 * identical on server and client regardless of timezone.
 */
export function formatVerifiedDate(isoDate: string, locale: Locale): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(LOCALE_META[locale].intl, {
    year: "numeric",
    month: locale === "en" ? "short" : "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/* -------------------------------------------------------------------------- */
/*                                 Dictionary                                 */
/* -------------------------------------------------------------------------- */

type EnumCopy<K extends string> = Record<K, { label: string; description: string }>;

export interface Dictionary {
  format: { colon: string; listSeparator: string };
  site: {
    /** Brand name rendered as logo text (header/footer). */
    brand: string;
    /** Short descriptor shown next to / under the brand; may be empty. */
    brandSubtitle: string;
    title: string;
    shortTitle: string;
    tagline: string;
    description: string;
  };
  nav: {
    directory: string;
    about: string;
    newsletter: string;
    /** Concise newsletter button text shown beside the envelope icon on mobile (< sm). */
    newsletterShort: string;
    switchLanguage: string;
    pageSections: string;
    mobileSections: string;
    languageName: string;
    skipToContent: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    /** Concise one-to-two line subtitle under the hero title. */
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    stats: { channels: string; lastUpdated: string };
    /** Small pill above/beside the hero title. */
    trustPill: string;
    /**
     * One-line metrics strip, e.g. zh-Hant "精選 27 個有驗證規則的通路 · 9 個純真實客戶 · 9 個台灣繁中";
     * en "27 curated channels · 9 real-customer · EN & zh-Hant" (en ignores twCount).
     */
    metrics: (total: number, realCustomers: number, twCount: number) => string;
    /** Individual labels for rendering the metrics as separate number + label items. */
    metricLabels: { total: string; realCustomers: string; twCount: string };
    quickStart: {
      label: string;
      chips: {
        /**
         * @deprecated Legacy combined preset (audience=real-customers + region=zh-TW). Replaced by the
         * locale-specific first chip: `taiwanZh` (zh-Hant) / `realCustomersOnly` (en). Remove once unused.
         */
        taiwanRealCustomers: string;
        /** zh-Hant first chip → region=zh-TW. */
        taiwanZh: string;
        /** en first chip → audience=real-customers. */
        realCustomersOnly: string;
        mobileApp: string;
        saasAi: string;
        freeOnly: string;
      };
    };
  };
  sampleNotice: { title: string; body: string; badge: string };
  enums: {
    audienceType: EnumCopy<AudienceType>;
    platform: EnumCopy<Platform>;
    productType: EnumCopy<ProductType>;
    localeRegion: EnumCopy<LocaleRegion>;
    pricing: EnumCopy<Pricing>;
    promoFriendliness: EnumCopy<PromoFriendliness>;
  };
  filters: {
    heading: string;
    searchLabel: string;
    searchPlaceholder: string;
    audienceType: string;
    platform: string;
    productType: string;
    localeRegion: string;
    pricing: string;
    promoFriendliness: string;
    any: string;
    clearAll: string;
    apply: string;
    showFilters: string;
    hideFilters: string;
    resultsCount: (count: number) => string;
    activeFilters: string;
    /** Accessible name for removing one active filter chip. */
    removeFilter: (label: string) => string;
    /** Label of the "All" option in the audience segmented control. */
    all: string;
    clearSearch: string;
    /** "Showing {shown} of {total} channels" result count. */
    resultSummary: (shown: number, total: number) => string;
    advanced: {
      /** Visible text of the advanced filters toggle button. */
      toggle: string;
      /** Accessible label for the toggle when the panel is closed. */
      open: string;
      /** Accessible label for the toggle when the panel is open. */
      close: string;
      /** Accessible label for the active advanced-filter count badge. */
      activeCount: (count: number) => string;
    };
  };
  emptyState: { title: string; body: string; reset: string };
  card: {
    viewDetails: string;
    lastVerified: string;
    visitChannel: string;
    sampleBadge: string;
    caseStudyBadge: string;
    /** Accessible label for the "+N" overflow pill of product types. */
    moreProductTypes: (count: number) => string;
    /** Accessible label for the card's in-site → arrow (links to the channel detail page). */
    openDetails: (name: string) => string;
    /** Accessible label / title for the 1-line key rule (anti-ban) snippet on a card. */
    keyRule: string;
  };
  /** Labels of FreshnessBadge (fresh = verified within the last 90 days). */
  freshness: { fresh: string; stale: string };
  channel: {
    backToDirectory: string;
    overview: string;
    targetAudience: string;
    promoRules: string;
    antiRemoval: string;
    guidance: string;
    dos: string;
    donts: string;
    caseStudies: string;
    caseStudyExample: string;
    takeaway: string;
    source: string;
    attributes: string;
    tags: string;
    lastVerified: string;
    visitChannel: string;
    relatedChannels: string;
    /** Anchor link that jumps to the #case-study section. */
    jumpToCaseStudy: string;
    suitableProductTypes: string;
    /** Button linking to a case study's source URL. */
    readCaseSource: string;
    quickSpecs: {
      heading: string;
      audience: string;
      promoFriendliness: string;
      pricing: string;
      localeRegion: string;
      lastVerified: string;
    };
    copyChecklist: {
      button: string;
      copied: string;
      failed: string;
    };
    /** Headings used when building the plain-text checklist copied to the clipboard. */
    checklistText: {
      title: (name: string) => string;
      channelLine: (name: string, url: string) => string;
      promoRules: string;
      antiRemoval: string;
      guidance: string;
      dos: string;
      donts: string;
      attribution: string;
      todos: string;
      templateTitle: string;
      templateBody: string;
    };
    postTemplate: {
      heading: string;
      note: string;
      titleLabel: string;
      bodyLabel: string;
    };
    faq: {
      whoIsItFor: (name: string) => string;
      canIPromote: (name: string) => string;
      howToAvoidRemoval: (name: string) => string;
    };
  };
  newsletter: {
    heading: string;
    body: string;
    emailLabel: string;
    emailPlaceholder: string;
    submit: string;
    submitting: string;
    privacy: string;
    status: { subscribed: string; alreadySubscribed: string; invalidEmail: string; error: string; network: string };
    /** Dark newsletter banner (directory + footer). */
    banner: { eyebrow: string; headline: string; subcopy: string };
    /** Compact signup form in the channel detail sidebar. */
    compact: { heading: string; subcopy: string };
  };
  footer: {
    about: string;
    disclaimer: string;
    dataNotice: string;
    llmsTxt: string;
    sitemap: string;
    copyright: (year: number) => string;
    howWeVerify: { heading: string; body: string };
  };
  seo: {
    directoryTitle: string;
    directoryDescription: string;
    channelTitle: (name: string) => string;
    channelDescription: (name: string, summary: string) => string;
    notFoundTitle: string;
    notFoundBody: string;
  };
  /** Plan B "摺頁地圖" (Folded Map) UI copy. Counts / dates are passed in from `getDirectoryStats`. */
  foldedMap: FoldedMapCopy;
}

export interface FoldedMapFeaturedCase {
  slug: string;
  headlineBefore: string;
  headlineHighlight: string;
  headlineAfter: string;
  sourceHost: string;
}

export interface FoldedMapCopy {
  nav: { foldedMap: string; zoomIn: string; fieldNotes: string; allChannels: string; menuLabel: string };
  /**
   * Fold names (index 0 = fold 1), used by `getFoldLabel` in `folded-map.ts`:
   * 1 = Taiwan / zh-Hant, 2 = global directories, 3 = global discussion communities.
   */
  foldNames: readonly [string, string, string];
  hero: {
    /** `latestDate` is the most recent `lastVerifiedAt`; omitted from the copy when null. */
    eyebrow: (total: number, latestDate: string | null) => string;
    titleLine1: string;
    titleLine2Before: string;
    titleHighlight: string;
    titleLine2After: string;
    lead: (total: number) => string;
    /** @deprecated Desktop target `#map-canvas` barely scrolls; use `ctaBrowseAll` → `#dir`. */
    ctaOpenMap: string;
    /** Primary hero CTA linking to the all-channels index (`#dir`). */
    ctaBrowseAll: (total: number) => string;
    /** @deprecated Hardcodes PTT iOS; use `ctaStartWith(name)` with `getFeaturedChannel(channels, locale)`. */
    ctaInspectPtt: string;
    /** Secondary hero CTA → `#zoom`, named after the locale's featured channel. */
    ctaStartWith: (channelName: string) => string;
    proofChannelsLabel: string;
    proofChannelsSub: string;
    proofRealLabel: string;
    proofRealSub: (mixed: number, builders: number) => string;
    /** @deprecated Use `proofRegionStat` / `proofRegionLabel` / `proofRegionSub` (locale-appropriate). */
    proofTwLabel: string;
    /** @deprecated See `proofTwLabel`. */
    proofTwSub: string;
    /** Which `DirectoryStats` count the third hero proof item shows (zh-Hant: taiwan, en: globalEn). */
    proofRegionStat: "taiwan" | "globalEn";
    proofRegionLabel: string;
    proofRegionSub: string;
    mapAriaLabel: (total: number) => string;
    foldCaption: (foldNum: number, regionLabel: string, count: number) => string;
    legendReal: string;
    legendMix: string;
    legendBuild: string;
    legendMarker: (channelName: string) => string;
    legendCaseMark: string;
  };
  /** First-visit guide shown in the hero, above the two CTAs. */
  firstVisit: {
    title: string;
    steps: readonly [string, string, string];
    /** One-line hint under the two hero CTAs, naming both buttons. */
    ctaHint: (featuredName: string, total: number) => string;
  };
  howToRead: {
    kicker: string;
    heading: string;
    intro: string;
    cards: readonly [
      { num: "01"; title: string; body: (real: number, mix: number, build: number) => string },
      { num: "02"; title: string; body: string },
      { num: "03"; title: string; body: string },
    ];
  };
  zoom: {
    kicker: string;
    heading: (channelName: string) => string;
    intro: string;
    mapNote: (foldLabel: string, channelName: string) => string;
    ctaFullRules: string;
    verifiedMeta: (date: string) => string;
  };
  fieldNotes: {
    kicker: string;
    heading: string;
    intro: (withCase: number, withoutCase: number) => string;
    sourcedBadge: string;
    ctaInspectPlot: string;
    featured: readonly FoldedMapFeaturedCase[];
  };
  index: {
    kicker: string;
    heading: (total: number) => string;
    filterAll: (n: number) => string;
    filterReal: (n: number) => string;
    filterMix: (n: number) => string;
    filterBuild: (n: number) => string;
    filterTw: (n: number) => string;
    hasCaseBadge: string;
    showAll: (n: number) => string;
    collapseList: string;
  };
  verify: {
    kicker: string;
    heading: string;
    body: string;
    /** Label under the latest `lastVerifiedAt` stat (channels may have different dates). */
    statVerifiedSub: string;
    statSourcedSub: string;
    statUnsourcedSub: string;
    statRegionSub: string;
  };
  newsletter: { headlineLine1: string; headlineLine2: string; subcopy: string };
  detail: {
    crumbRoot: string;
    crumbFold: (foldNum: number, regionLabel: string) => string;
    /** Breadcrumb separator: zh-Hant full-width "／", en ASCII "/". Render with spaces around it. */
    crumbSeparator: string;
    youAreHere: (foldNum: number) => string;
    backToMap: string;
    promoRulesTitle: string;
    tipsTitle: string;
    caseStudySourcedTitle: string;
    caseStudyTitle: string;
    sourceLinkPrefix: string;
    checklistTitle: string;
    postTemplateTitle: string;
    postTemplateNote: string;
    whoIsHerePrefix: string;
    specAudience: string;
    specFriendliness: string;
    specPricing: string;
    specVerified: string;
    nearbyTitle: string;
    /** "這一頁不會幫你發文" guide in the detail hero, shown above the buttons. */
    nextStepsTitle: string;
    /** One plain sentence: the site does not post for you. */
    nextStepsLead: string;
    nextStepsRules: string;
    nextStepsTips: string;
    nextStepsChecklist: string;
    /** Last step; names the button below, which carries the same step number. */
    nextStepsVisit: (visitLabel: string) => string;
  };
}

const foldedMapZhHant: FoldedMapCopy = {
  nav: { foldedMap: "摺頁地圖", zoomIn: "放大一塊地", fieldNotes: "實戰案例", allChannels: "全部通路", menuLabel: "選單" },
  foldNames: ["台灣／繁中", "全球發表目錄", "全球討論社群"],
  hero: {
    eyebrow: (total, latestDate) =>
      latestDate ? `摺頁地圖 · ${total} 個通路 · 最近驗證 ${latestDate}` : `摺頁地圖 · ${total} 個通路`,
    titleLine1: "第一批用戶",
    titleLine2Before: "在哪一塊",
    titleHighlight: "地上",
    titleLine2After: "？",
    lead: (total) =>
      `FirstAtlas 把 ${total} 個能找到第一批用戶的通路畫成一張摺頁地圖。每一塊地是一個通路：顏色告訴你那裡是真實客戶、混合受眾還是開發者同行，翻開來就看得到宣傳規則和避雷寫法。`,
    ctaOpenMap: "展開摺頁地圖 ↓",
    ctaBrowseAll: (total) => `瀏覽全部 ${total} 個通路 ↓`,
    ctaInspectPtt: "先看 PTT iOS 板 →",
    ctaStartWith: (channelName) => `先看 ${channelName} →`,
    proofChannelsLabel: "個通路",
    proofChannelsSub: "一塊地一條規則",
    proofRealLabel: "個真實客戶通路",
    proofRealSub: (mixed, builders) => `混合 ${mixed} · 同行 ${builders}`,
    proofTwLabel: "個台灣／繁中",
    proofTwSub: "在第 1 摺",
    proofRegionStat: "taiwan",
    proofRegionLabel: "個台灣／繁中",
    proofRegionSub: "在第 1 摺",
    mapAriaLabel: (total) => `摺頁地圖：${total} 個通路依市場與通路型態分成三摺，依受眾上色`,
    foldCaption: (foldNum, regionLabel, count) => `第 ${foldNum} 摺 · ${regionLabel} · ${count}`,
    legendReal: "真實客戶",
    legendMix: "混合受眾",
    legendBuild: "開發者同行",
    legendMarker: (channelName) => `◎ 標記＝${channelName}`,
    legendCaseMark: "右端小方塊＝附原文來源的實戰案例",
  },
  firstVisit: {
    title: "第一次來，照這三步",
    steps: [
      "選你的市場：台灣／繁中在第 1 摺，全球英文在第 2、3 摺",
      "點一塊地，看那裡是不是你的用戶、准不准宣傳",
      "照「發文避雷清單」準備發文，再前往那個通路",
    ],
    ctaHint: (featuredName, total) =>
      `不知道從哪開始？「先看 ${featuredName}」會帶你看一個完整範例；已經有方向的話，「瀏覽全部 ${total} 個通路」可以直接挑。`,
  },
  howToRead: {
    kicker: "圖例說明 · HOW TO READ",
    heading: "每一塊地，都回答三件事。",
    intro: "一般目錄站只給你平台名稱和連結。這張地圖上的每一塊地，翻開來都會回答下面三個問題。",
    cards: [
      {
        num: "01",
        title: "誰在這裡？",
        body: (real, mix, build) =>
          `用顏色標出受眾：真實客戶 ${real} 塊、混合受眾 ${mix} 塊、開發者同行 ${build} 塊。先確認那裡坐的是不是你的用戶。`,
      },
      {
        num: "02",
        title: "准不准宣傳？",
        body: "逐條記下板規重點：開放日、帳號門檻、禁止事項和違規後果，並標上宣傳友善度（宣傳友善、有條件允許、嚴格禁止廣告）。",
      },
      {
        num: "03",
        title: "怎麼發才不被刪？",
        body: "整理防刪文寫法，做成可以勾選、複製的發文避雷清單；有公開原文的，附上實戰案例來源。",
      },
    ],
  },
  zoom: {
    kicker: "放大一塊地 · ZOOM IN",
    heading: (channelName) => `翻開其中一塊：${channelName}`,
    intro: "地圖上的 ◎ 標記。點任何一塊地，就會翻到這個通路的完整規則、防刪文寫法和實戰案例。",
    mapNote: (foldLabel, channelName) => `${foldLabel} ｜ ◎ ${channelName}`,
    ctaFullRules: "看完整規則與避雷清單 →",
    verifiedMeta: (date) => `最後驗證 ${date}`,
  },
  fieldNotes: {
    kicker: "實戰案例 · FIELD NOTES",
    heading: "別人實際發過，結果是什麼。",
    intro: (withCase, withoutCase) =>
      `${withCase} 個通路附有原文來源的實戰案例，好壞結果都照實呈現；其餘 ${withoutCase} 個如實標註「未找到可驗證案例」。`,
    sourcedBadge: "附原文來源",
    ctaInspectPlot: "看這塊地 →",
    featured: [
      {
        slug: "reddit-macapps",
        headlineBefore: "累積 ",
        headlineHighlight: "21 位",
        headlineAfter: "付費用戶",
        sourceHost: "reddit.com/r/macapps",
      },
      {
        slug: "fazier",
        headlineBefore: "當日第 1 名，",
        headlineHighlight: "0 下載、0 註冊",
        headlineAfter: "",
        sourceHost: "reddit.com/r/SaaS",
      },
      {
        slug: "product-hunt",
        headlineBefore: "熱鬧一天，但",
        headlineHighlight: "不會帶來持續客源",
        headlineAfter: "",
        sourceHost: "gtmforone.com",
      },
    ],
  },
  index: {
    kicker: "地圖索引 · INDEX",
    heading: (total) => `全部 ${total} 個通路`,
    filterAll: (n) => `全部 ${n}`,
    filterReal: (n) => `真實客戶 ${n}`,
    filterMix: (n) => `混合受眾 ${n}`,
    filterBuild: (n) => `開發者同行 ${n}`,
    filterTw: (n) => `台灣繁中 ${n}`,
    hasCaseBadge: "含實戰案例",
    showAll: (n) => `查看全部 ${n} 個通路 →`,
    collapseList: "收合列表",
  },
  verify: {
    kicker: "我們如何驗證 · VERIFIED",
    heading: "每塊地都標了最後驗證日期。",
    body: "我們對照各通路的官方版規與說明頁查核宣傳規則，並記錄最後驗證日期。距上次驗證超過 90 天時，通路詳情頁會顯示提醒。",
    statVerifiedSub: "最近一次規則驗證日期",
    statSourcedSub: "個附原文來源的實戰案例",
    statUnsourcedSub: "個未找到可驗證案例，如實標註",
    statRegionSub: "台灣／繁中 · 全球英文",
  },
  newsletter: {
    headlineLine1: "每週 1 個通路規則深拆",
    headlineLine2: "＋不踩雷發文範本",
    subcopy: "每週一封，隨時可退訂。",
  },
  detail: {
    crumbRoot: "摺頁地圖",
    crumbFold: (foldNum, regionLabel) => `第 ${foldNum} 摺 · ${regionLabel}`,
    crumbSeparator: "／",
    youAreHere: (foldNum) => `◎ 你在這裡：第 ${foldNum} 摺`,
    backToMap: "回到地圖",
    promoRulesTitle: "宣傳規則",
    tipsTitle: "避免被刪文 · 發文建議",
    caseStudySourcedTitle: "實戰案例 · 附原文來源",
    caseStudyTitle: "實戰案例",
    sourceLinkPrefix: "↗ 原文來源：",
    checklistTitle: "發文前檢查 · 可直接複製",
    postTemplateTitle: "發文範本（範例）",
    postTemplateNote: "這是範例，請改成你的產品內容。發文前再對照上方規則與檢查清單。",
    whoIsHerePrefix: "誰在這裡：",
    specAudience: "受眾",
    specFriendliness: "宣傳友善度",
    specPricing: "費用",
    specVerified: "最後驗證",
    nearbyTitle: "同一摺的鄰近通路",
    nextStepsTitle: "這一頁不會幫你發文",
    nextStepsLead: "這個網站只幫你準備。照下面的順序做完，最後按橘色按鈕，到那個通路自己發文。",
    nextStepsRules: "看宣傳規則，確認這裡准不准宣傳",
    nextStepsTips: "對照發文建議，準備你要發的內容",
    nextStepsChecklist: "用避雷清單檢查一遍（可以複製）",
    nextStepsVisit: (visitLabel) => `按下面的「${visitLabel}」，到那裡自己發文`,
  },
};

const foldedMapEn: FoldedMapCopy = {
  nav: { foldedMap: "Folded map", zoomIn: "Zoom in", fieldNotes: "Field notes", allChannels: "All channels", menuLabel: "Menu" },
  foldNames: ["Taiwan / zh-Hant", "Global Directories", "Global Communities"],
  hero: {
    eyebrow: (total, latestDate) =>
      latestDate ? `Folded map · ${total} channels · Verified ${latestDate}` : `Folded map · ${total} channels`,
    // Trailing space keeps "map are" separated in DOM text / screen readers across the <br />.
    titleLine1: "Where on the map",
    titleLine2Before: "are your ",
    titleHighlight: "first users",
    titleLine2After: "?",
    lead: (total) =>
      `FirstAtlas charts ${total} channels where you can find your first users as one folded map. Each plot is a channel: its color tells you whether you'll meet real customers, a mixed crowd or fellow builders — unfold it to see the promo rules and how to post without getting removed.`,
    ctaOpenMap: "Unfold the map ↓",
    ctaBrowseAll: (total) => `Browse all ${total} channels ↓`,
    ctaInspectPtt: "Start with PTT iOS →",
    ctaStartWith: (channelName) => `Start with ${channelName} →`,
    proofChannelsLabel: "channels",
    proofChannelsSub: "one plot, one rulebook",
    proofRealLabel: "real-customer channels",
    proofRealSub: (mixed, builders) => `${mixed} mixed · ${builders} builders`,
    proofTwLabel: "Taiwan / zh-Hant",
    proofTwSub: "all in fold 1",
    proofRegionStat: "globalEn",
    proofRegionLabel: "global channels",
    proofRegionSub: "directories & communities",
    mapAriaLabel: (total) => `Folded map: ${total} channels split into three folds by market and channel type, colored by audience`,
    foldCaption: (foldNum, regionLabel, count) => `Fold ${foldNum} · ${regionLabel} · ${count}`,
    legendReal: "Real customers",
    legendMix: "Mixed audience",
    legendBuild: "Fellow builders",
    legendMarker: (channelName) => `◎ marks ${channelName}`,
    legendCaseMark: "Small square at the right end = sourced case study",
  },
  firstVisit: {
    title: "First time here? Follow these 3 steps",
    steps: [
      "Pick your market: Taiwan / Traditional Chinese is on fold 1, global English on folds 2 and 3",
      "Open a plot to check whether its audience is your users and whether promotion is allowed",
      "Prepare your post with the anti-removal checklist, then visit that channel",
    ],
    ctaHint: (featuredName, total) =>
      `Not sure where to start? "Start with ${featuredName}" walks you through one full example. Already have a direction? "Browse all ${total} channels" lets you pick directly.`,
  },
  howToRead: {
    kicker: "HOW TO READ THE MAP",
    heading: "Every plot answers three questions.",
    intro: "Most directories give you a name and a link. Unfold any plot on this map and it answers the three questions below.",
    cards: [
      {
        num: "01",
        title: "Who's here?",
        body: (real, mix, build) =>
          `Color shows the audience: ${real} real-customer plots, ${mix} mixed, ${build} fellow-builder. Check that your users are actually in the room first.`,
      },
      {
        num: "02",
        title: "Can I promote?",
        body: "The key rules, point by point: open days, account requirements, what's banned and what happens if you break it — plus a promo-friendliness rating (Promo-friendly, Conditional, Strict).",
      },
      {
        num: "03",
        title: "How do I post without getting removed?",
        body: "Posting tips that keep you on the right side of the mods, turned into a checklist you can tick off and copy — with links to real case studies wherever a public source exists.",
      },
    ],
  },
  zoom: {
    kicker: "ZOOM IN",
    heading: (channelName) => `Unfold one plot: ${channelName}`,
    intro: "It's the ◎ on the map. Click any plot to flip to that channel's full rules, anti-removal tips and case studies.",
    mapNote: (foldLabel, channelName) => `${foldLabel} | ◎ ${channelName}`,
    ctaFullRules: "Full rules & posting checklist →",
    verifiedMeta: (date) => `Last verified ${date}`,
  },
  fieldNotes: {
    kicker: "FIELD NOTES",
    heading: "What happened when people actually posted.",
    intro: (withCase, withoutCase) =>
      `${withCase} channels have case studies with a linked source, good outcomes and bad alike. The other ${withoutCase} are honestly marked "no verifiable case found."`,
    sourcedBadge: "Sourced",
    ctaInspectPlot: "View this plot →",
    featured: [
      {
        slug: "reddit-macapps",
        headlineBefore: "Grew to ",
        headlineHighlight: "21 paying users",
        headlineAfter: "",
        sourceHost: "reddit.com/r/macapps",
      },
      {
        slug: "fazier",
        headlineBefore: "#1 of the day — ",
        headlineHighlight: "0 downloads, 0 signups",
        headlineAfter: "",
        sourceHost: "reddit.com/r/SaaS",
      },
      {
        slug: "product-hunt",
        headlineBefore: "A buzzy day, but ",
        headlineHighlight: "no lasting customers",
        headlineAfter: "",
        sourceHost: "gtmforone.com",
      },
    ],
  },
  index: {
    kicker: "MAP INDEX",
    heading: (total) => `All ${total} channels`,
    filterAll: (n) => `All ${n}`,
    filterReal: (n) => `Real customers ${n}`,
    filterMix: (n) => `Mixed ${n}`,
    filterBuild: (n) => `Builders ${n}`,
    filterTw: (n) => `Taiwan ${n}`,
    hasCaseBadge: "Case study",
    showAll: (n) => `See all ${n} channels →`,
    collapseList: "Show fewer",
  },
  verify: {
    kicker: "HOW WE VERIFY",
    heading: "Every plot shows when it was last verified.",
    body: "We check each channel's promotion rules against its official rules and help pages and record the last verified date. If more than 90 days pass since the last check, the channel page shows a warning.",
    statVerifiedSub: "Latest rules verification date",
    statSourcedSub: "case studies with a linked source",
    statUnsourcedSub: "with no verifiable case — marked as such",
    statRegionSub: "Taiwan / zh-Hant · Global English",
  },
  newsletter: {
    headlineLine1: "One channel's rules, unpacked weekly",
    headlineLine2: "+ a post template that won't get removed",
    subcopy: "One email a week. Unsubscribe anytime.",
  },
  detail: {
    crumbRoot: "Folded map",
    crumbFold: (foldNum, regionLabel) => `Fold ${foldNum} · ${regionLabel}`,
    crumbSeparator: "/",
    youAreHere: (foldNum) => `◎ You are here: fold ${foldNum}`,
    backToMap: "Back to map",
    promoRulesTitle: "Promotion rules",
    tipsTitle: "Avoid removal · Posting tips",
    caseStudySourcedTitle: "Case study · Sourced",
    caseStudyTitle: "Case study",
    sourceLinkPrefix: "↗ Source: ",
    checklistTitle: "Pre-post checklist · Copy & go",
    postTemplateTitle: "Example post template",
    postTemplateNote: "This is an example. Rewrite it for your product, then check it against the rules and checklist above.",
    whoIsHerePrefix: "Who's here: ",
    specAudience: "Audience",
    specFriendliness: "Promo friendliness",
    specPricing: "Cost",
    specVerified: "Last verified",
    nearbyTitle: "Nearby on this fold",
    nextStepsTitle: "This page won't post for you",
    nextStepsLead: "This site only helps you prepare. Follow the steps below, then press the orange button and post on that channel yourself.",
    nextStepsRules: "Read the promo rules to check whether promotion is allowed here",
    nextStepsTips: "Use the posting tips to prepare what you'll post",
    nextStepsChecklist: "Check your post against the checklist (you can copy it)",
    nextStepsVisit: (visitLabel) => `Press "${visitLabel}" below and post there yourself`,
  },
};

const zhHant: Dictionary = {
  format: { colon: "：", listSeparator: "、" },
  site: {
    brand: "FirstAtlas",
    brandSubtitle: "首批用戶通路圖鑑",
    title: "FirstAtlas 首批用戶通路圖鑑｜獨立開發者通路目錄",
    shortTitle: "FirstAtlas 首批用戶通路圖鑑",
    tagline: "別再只在開發者圈子裡打轉，找到真正會付錢的客戶在哪裡。",
    description:
      "專為台灣與全球獨立開發者整理的推廣通路目錄：PTT、Threads、iT 邦幫忙、方格子、Reddit、Product Hunt、Hacker News、Indie Hackers 等，附發文規則、避免被刪文技巧與案例。",
  },
  nav: {
    directory: "通路目錄",
    about: "關於",
    newsletter: "訂閱電子報",
    newsletterShort: "週報",
    switchLanguage: "切換語言",
    pageSections: "頁面區塊導覽",
    mobileSections: "行動版頁面區塊導覽",
    languageName: "繁體中文",
    skipToContent: "跳到主要內容",
  },
  hero: {
    eyebrow: "給獨立開發者的上線推廣地圖",
    title: "找到你的第一批用戶",
    subtitle: "依受眾與產品類型找到合適的推廣通路，掌握發文規則與避雷技巧。",
    primaryCta: "開始瀏覽通路",
    secondaryCta: "訂閱每週更新",
    stats: { channels: "個通路", lastUpdated: "最近更新" },
    trustPill: "2026 對照官方版規驗證 · 拒收開發者自嗨清單",
    metrics: (total, realCustomers, twCount) =>
      `精選 ${total} 個有驗證規則的通路 · ${realCustomers} 個純真實客戶 · ${twCount} 個台灣繁中`,
    metricLabels: { total: "有驗證規則的通路", realCustomers: "純真實客戶", twCount: "台灣繁中" },
    quickStart: {
      label: "快速開始",
      chips: {
        taiwanRealCustomers: "找台灣繁中真實客戶",
        taiwanZh: "台灣繁中通路",
        realCustomersOnly: "只看真實客戶",
        mobileApp: "推廣 Mobile App",
        saasAi: "推廣 SaaS／AI 工具",
        freeOnly: "只看免費通路",
      },
    },
  },
  sampleNotice: {
    title: "示範資料",
    body: "目前目錄內容為 MVP 示範資料，案例皆為說明用的虛構情境。發文前請務必親自確認各社群的最新版規。",
    badge: "示範",
  },
  enums: {
    audienceType: {
      "real-customers": {
        label: "真實客戶",
        description: "成員多為潛在付費用戶或企業採購者，而不是開發者。適合驗證需求、取得第一筆營收。",
      },
      builders: {
        label: "開發者同行",
        description: "成員多為其他開發者、創業者。適合拿回饋、找 Beta 測試者與累積聲量，但不一定會付費。",
      },
      mixed: {
        label: "混合受眾",
        description: "同時有開發者與一般用戶。內容寫得好可以兩邊都觸及，需要更清楚說明「誰該用」。",
      },
    },
    platform: {
      reddit: { label: "Reddit", description: "以 subreddit 為單位的國際論壇，版規嚴格且重視社群貢獻。" },
      x: { label: "X（Twitter）", description: "以個人帳號與 hashtag 擴散，適合 Build in Public。" },
      threads: { label: "Threads", description: "Meta 旗下短文社群，台灣使用者活躍，演算法推薦觸及陌生人。" },
      "fb-group": { label: "Facebook 社團", description: "需審核加入的社團，管理員規則差異大，台灣中小企業族群集中。" },
      discord: { label: "Discord", description: "即時聊天社群，通常有專門的自我介紹或作品分享頻道。" },
      directory: { label: "產品目錄", description: "可提交產品上架的網站，帶來長尾 SEO 與發現流量。" },
      newsletter: { label: "電子報", description: "透過編輯推薦或付費贊助觸及精準訂閱者。" },
      forum: { label: "論壇", description: "傳統討論區（如 PTT 各看板），重視長文與討論品質。" },
      community: { label: "創作者社群", description: "以開發者、創業者為主的社群網站（如 Hacker News、Indie Hackers），重視分享過程與交流。" },
      media: { label: "內容平台", description: "可發表長文的內容或技術媒體平台（如 iThome 鐵人賽、方格子），適合用文章帶出作品。" },
      social: { label: "社群媒體", description: "以個人帳號經營的社群媒體，靠追蹤者與演算法推薦觸及陌生人。" },
    },
    productType: {
      saas: { label: "SaaS", description: "訂閱制網頁軟體服務。" },
      "mobile-app": { label: "手機 App", description: "iOS / Android 應用程式。" },
      "ai-tool": { label: "AI 工具", description: "以 AI / LLM 為核心功能的產品。" },
      b2b: { label: "B2B", description: "賣給企業、團隊或店家的產品。" },
      devtool: { label: "開發者工具", description: "給工程師使用的工具、套件或 API。" },
      consumer: { label: "一般消費者", description: "給一般大眾使用的產品。" },
      "content-creator": { label: "內容／創作者", description: "給內容創作者、寫作者或自媒體使用的產品。" },
    },
    localeRegion: {
      "zh-TW": { label: "台灣／繁中", description: "以繁體中文、台灣用戶為主的社群。" },
      "global-en": { label: "全球／英文", description: "以英文為主的國際社群。" },
      both: { label: "中英皆可", description: "中文與英文使用者都很活躍。" },
    },
    pricing: {
      free: { label: "免費", description: "發文或上架不需費用。" },
      paid: { label: "付費", description: "主要透過付費贊助或付費上架曝光。" },
      freemium: { label: "免費＋付費加值", description: "可免費使用，另有付費加速或進階曝光選項。" },
    },
    promoFriendliness: {
      high: { label: "宣傳友善", description: "允許或鼓勵分享自己的產品，只要遵守格式。" },
      medium: { label: "有條件允許", description: "只在特定串、特定日或特定格式下可以宣傳。" },
      strict: { label: "嚴格禁止廣告", description: "明顯宣傳會被刪文或封鎖，必須以提供價值為主。" },
    },
  },
  filters: {
    heading: "篩選通路",
    searchLabel: "搜尋",
    searchPlaceholder: "搜尋通路、規則或標籤…",
    audienceType: "受眾類型",
    platform: "平台",
    productType: "產品類型",
    localeRegion: "地區／語言",
    pricing: "費用",
    promoFriendliness: "宣傳友善度",
    any: "不限",
    clearAll: "清除全部篩選",
    apply: "套用",
    showFilters: "顯示篩選",
    hideFilters: "隱藏篩選",
    resultsCount: (count) => `共 ${count} 個通路`,
    activeFilters: "已套用的篩選",
    removeFilter: (label) => `移除篩選：${label}`,
    all: "全部",
    clearSearch: "清除搜尋",
    resultSummary: (shown, total) => `顯示 ${shown} / ${total} 個通路`,
    advanced: {
      toggle: "進階篩選",
      open: "展開進階篩選",
      close: "收合進階篩選",
      activeCount: (count) => `已套用 ${count} 個進階篩選`,
    },
  },
  emptyState: {
    title: "找不到符合條件的通路",
    body: "試著放寬篩選條件，或換個關鍵字搜尋看看。",
    reset: "重設篩選",
  },
  card: {
    viewDetails: "查看發文攻略",
    lastVerified: "最後驗證",
    visitChannel: "前往通路",
    sampleBadge: "示範資料",
    caseStudyBadge: "含實戰案例",
    moreProductTypes: (count) => `另外 ${count} 種產品類型`,
    openDetails: (name) => `查看 ${name} 發文攻略`,
    keyRule: "關鍵版規",
  },
  freshness: { fresh: "90 天內已驗證", stale: "已超過 90 天" },
  channel: {
    backToDirectory: "← 回到通路目錄",
    overview: "通路概覽",
    targetAudience: "誰在這裡？",
    promoRules: "宣傳規則",
    antiRemoval: "避免被刪文",
    guidance: "發文建議",
    dos: "建議這樣做",
    donts: "千萬別這樣做",
    caseStudies: "案例",
    caseStudyExample: "示範案例",
    takeaway: "重點啟示",
    source: "來源",
    attributes: "通路屬性",
    tags: "標籤",
    lastVerified: "最後驗證日期",
    visitChannel: "前往這個通路",
    relatedChannels: "相關通路",
    jumpToCaseStudy: "看實戰案例 ↓",
    suitableProductTypes: "適合的產品類型",
    readCaseSource: "查看案例來源",
    quickSpecs: {
      heading: "通路速覽",
      audience: "受眾類型",
      promoFriendliness: "宣傳友善度",
      pricing: "費用",
      localeRegion: "地區／語言",
      lastVerified: "最後驗證日期",
    },
    copyChecklist: {
      button: "複製發文避雷清單",
      copied: "已複製 ✓",
      failed: "複製失敗，請手動選取",
    },
    checklistText: {
      title: (name) => `${name} 發文避雷清單`,
      channelLine: (name, url) => `通路：${name}（${url}）`,
      promoRules: "宣傳規則",
      antiRemoval: "避免被刪文",
      guidance: "發文建議",
      dos: "建議這樣做",
      donts: "千萬別這樣做",
      attribution: "來源：FirstAtlas",
      todos: "發文前檢查",
      templateTitle: "範例標題",
      templateBody: "範例內文",
    },
    postTemplate: {
      heading: "發文範本（範例）",
      note: "這是範例，請改成你的產品內容。發文前再對照上方規則與檢查清單。",
      titleLabel: "範例標題",
      bodyLabel: "範例內文",
    },
    faq: {
      whoIsItFor: (name) => `${name} 的主要受眾是誰？`,
      canIPromote: (name) => `可以在 ${name} 宣傳自己的產品嗎？`,
      howToAvoidRemoval: (name) => `在 ${name} 發文要怎麼避免被刪？`,
    },
  },
  newsletter: {
    heading: "每週一封：新通路與實戰推廣心得",
    body: "我們會持續驗證並新增通路，也整理獨立開發者實際拿到第一批用戶的方法。不灌水、隨時可退訂。",
    emailLabel: "電子郵件",
    emailPlaceholder: "you@example.com",
    submit: "免費訂閱",
    submitting: "訂閱中…",
    privacy: "我們只會用這個信箱寄送電子報，不會分享給第三方。",
    status: {
      subscribed: "訂閱成功！第一封信很快就會寄到你的信箱。",
      alreadySubscribed: "這個信箱已經訂閱過囉，感謝你的支持！",
      invalidEmail: "請輸入有效的電子郵件地址。",
      error: "訂閱時發生錯誤，請稍後再試。",
      network: "網路連線異常，請確認連線後再試一次。",
    },
    banner: {
      eyebrow: "FirstAtlas 週報",
      headline: "每週 1 個通路規則深拆＋不踩雷發文範本",
      subcopy: "每週一封，隨時可退訂。",
    },
    compact: {
      heading: "每週 1 個通路規則深拆",
      subcopy: "附不踩雷發文範本，每週一封，隨時可退訂。",
    },
  },
  footer: {
    about: "由獨立開發者為獨立開發者整理的推廣通路目錄。",
    disclaimer: "各社群規則可能隨時變動，本站資訊僅供參考，發文前請以官方版規為準。",
    dataNotice: "目前資料為示範用途，案例為虛構情境。",
    llmsTxt: "給 AI 助理的 llms.txt",
    sitemap: "網站地圖",
    copyright: (year) => `© ${year} FirstAtlas 首批用戶通路圖鑑`,
    howWeVerify: {
      heading: "我們如何驗證通路",
      body: "我們對照各通路的官方版規與說明頁查核宣傳規則，並記錄最後驗證日期。距上次驗證超過 90 天時，通路詳情頁會顯示提醒。",
    },
  },
  seo: {
    directoryTitle: "FirstAtlas 首批用戶通路圖鑑｜獨立開發者推廣通路目錄",
    directoryDescription:
      "整理 PTT、Threads、iT 邦幫忙、方格子、Reddit、Product Hunt、Hacker News、Indie Hackers 與各大產品發表目錄等推廣通路，依受眾（真實客戶／開發者）、產品類型與地區篩選，附版規與避免刪文技巧。",
    channelTitle: (name) => `${name} 推廣攻略：版規、避雷與案例`,
    channelDescription: (name, summary) => `${name}：${summary}`,
    notFoundTitle: "找不到這個頁面",
    notFoundBody: "這個通路可能已被移除或網址有誤。",
  },
  foldedMap: foldedMapZhHant,
};

const en: Dictionary = {
  format: { colon: ": ", listSeparator: ", " },
  site: {
    brand: "FirstAtlas",
    brandSubtitle: "First-User Channel Atlas",
    title: "FirstAtlas — Distribution Channels for Indie Developers",
    shortTitle: "FirstAtlas",
    tagline: "Stop launching only to other builders. Find where your paying customers actually hang out.",
    description:
      "A curated directory of launch and distribution channels for indie developers — Reddit, Product Hunt, Hacker News, Indie Hackers, launch directories and Taiwanese communities such as PTT, Threads, iThome iT Help and Vocus — with posting rules, anti-removal tips and case studies.",
  },
  nav: {
    directory: "Directory",
    about: "About",
    newsletter: "Newsletter",
    newsletterShort: "Weekly",
    switchLanguage: "Switch language",
    pageSections: "Page sections",
    mobileSections: "Mobile page sections",
    languageName: "English",
    skipToContent: "Skip to main content",
  },
  hero: {
    eyebrow: "A launch map for indie developers",
    title: "Find your first users",
    subtitle: "Find where your real customers are, and learn each channel's promo rules before you post.",
    primaryCta: "Browse channels",
    secondaryCta: "Get weekly updates",
    stats: { channels: "channels", lastUpdated: "Last updated" },
    trustPill: "2026 rules checked against official sources · Skip builder echo chambers",
    metrics: (total, realCustomers) => `${total} curated channels · ${realCustomers} real-customer · EN & zh-Hant`,
    metricLabels: { total: "Curated channels", realCustomers: "Real-customer", twCount: "Taiwan / zh-Hant" },
    quickStart: {
      label: "Quick start",
      chips: {
        taiwanRealCustomers: "Taiwan real customers",
        taiwanZh: "Taiwan / zh-Hant",
        realCustomersOnly: "Real customers only",
        mobileApp: "Promote Mobile App",
        saasAi: "SaaS & AI tools",
        freeOnly: "Free channels only",
      },
    },
  },
  sampleNotice: {
    title: "Sample data",
    body: "This MVP ships with illustrative sample data; case studies are fictional examples. Always double-check each community's current rules before posting.",
    badge: "Sample",
  },
  enums: {
    audienceType: {
      "real-customers": {
        label: "Real customers",
        description: "Mostly potential buyers and end users, not developers. Best for validating demand and earning first revenue.",
      },
      builders: {
        label: "Builders",
        description: "Mostly fellow developers and founders. Great for feedback, beta testers and buzz — but rarely your buyers.",
      },
      mixed: {
        label: "Mixed",
        description: "A blend of builders and end users. Strong posts reach both, but you must be explicit about who it's for.",
      },
    },
    platform: {
      reddit: { label: "Reddit", description: "Topic-based subreddits with strict rules and a strong anti-spam culture." },
      x: { label: "X (Twitter)", description: "Personal accounts and hashtags; ideal for building in public." },
      threads: { label: "Threads", description: "Meta's short-form network; very active in Taiwan, with algorithmic reach to strangers." },
      "fb-group": { label: "Facebook Group", description: "Moderated, join-to-post groups; rules vary widely by admin." },
      discord: { label: "Discord", description: "Real-time chat communities, usually with dedicated showcase channels." },
      directory: { label: "Directory", description: "Sites where you submit a listing for discovery and long-tail SEO." },
      newsletter: { label: "Newsletter", description: "Reach curated subscribers through editorial picks or sponsorships." },
      forum: { label: "Forum", description: "Classic discussion boards (e.g. PTT boards) that reward depth." },
      community: { label: "Maker community", description: "Community sites for builders and founders (e.g. Hacker News, Indie Hackers) that reward sharing your journey." },
      media: { label: "Publishing platform", description: "Long-form content and tech publishing platforms where an article can showcase your product." },
      social: { label: "Social media", description: "Personal-account social networks that reach strangers through followers and algorithmic feeds." },
    },
    productType: {
      saas: { label: "SaaS", description: "Subscription web software." },
      "mobile-app": { label: "Mobile app", description: "iOS / Android apps." },
      "ai-tool": { label: "AI tool", description: "Products built around AI / LLM features." },
      b2b: { label: "B2B", description: "Sold to businesses, teams or shops." },
      devtool: { label: "Dev tool", description: "Tools, libraries or APIs for engineers." },
      consumer: { label: "Consumer", description: "Products for the general public." },
      "content-creator": { label: "Content & creators", description: "Products for content creators, writers and publishers." },
    },
    localeRegion: {
      "zh-TW": { label: "Taiwan / zh-Hant", description: "Traditional Chinese, Taiwan-centric communities." },
      "global-en": { label: "Global / English", description: "International, English-speaking communities." },
      both: { label: "Both", description: "Active in both Chinese and English." },
    },
    pricing: {
      free: { label: "Free", description: "Posting or listing costs nothing." },
      paid: { label: "Paid", description: "Exposure mainly through paid sponsorships or listings." },
      freemium: { label: "Freemium", description: "Free to use, with optional paid boosts or upgrades." },
    },
    promoFriendliness: {
      high: { label: "Promo-friendly", description: "Sharing your own product is allowed or encouraged if you follow the format." },
      medium: { label: "Conditional", description: "Self-promo only in specific threads, days or formats." },
      strict: { label: "Strict", description: "Overt promotion gets removed or banned; lead with genuine value." },
    },
  },
  filters: {
    heading: "Filter channels",
    searchLabel: "Search",
    searchPlaceholder: "Search channels, rules or tags…",
    audienceType: "Audience",
    platform: "Platform",
    productType: "Product type",
    localeRegion: "Region / language",
    pricing: "Cost",
    promoFriendliness: "Promo friendliness",
    any: "Any",
    clearAll: "Clear all filters",
    apply: "Apply",
    showFilters: "Show filters",
    hideFilters: "Hide filters",
    resultsCount: (count) => `${count} ${count === 1 ? "channel" : "channels"}`,
    activeFilters: "Active filters",
    removeFilter: (label) => `Remove filter: ${label}`,
    all: "All",
    clearSearch: "Clear search",
    resultSummary: (shown, total) => `Showing ${shown} of ${total} ${total === 1 ? "channel" : "channels"}`,
    advanced: {
      toggle: "More filters",
      open: "Show advanced filters",
      close: "Hide advanced filters",
      activeCount: (count) => `${count} advanced ${count === 1 ? "filter" : "filters"} applied`,
    },
  },
  emptyState: {
    title: "No channels match your filters",
    body: "Try loosening your filters or searching for a different keyword.",
    reset: "Reset filters",
  },
  card: {
    viewDetails: "Read the playbook",
    lastVerified: "Last verified",
    visitChannel: "Visit channel",
    sampleBadge: "Sample data",
    caseStudyBadge: "Case study",
    moreProductTypes: (count) => `${count} more product ${count === 1 ? "type" : "types"}`,
    openDetails: (name) => `Read the ${name} playbook`,
    keyRule: "Key rule",
  },
  freshness: { fresh: "Within 90 days", stale: "Over 90 days ago" },
  channel: {
    backToDirectory: "← Back to directory",
    overview: "Overview",
    targetAudience: "Who's there?",
    promoRules: "Promotion rules",
    antiRemoval: "Avoid getting removed",
    guidance: "Posting tips",
    dos: "Do",
    donts: "Don't",
    caseStudies: "Case studies",
    caseStudyExample: "Illustrative example",
    takeaway: "Takeaway",
    source: "Source",
    attributes: "Channel attributes",
    tags: "Tags",
    lastVerified: "Last verified",
    visitChannel: "Visit this channel",
    relatedChannels: "Related channels",
    jumpToCaseStudy: "Jump to case study ↓",
    suitableProductTypes: "Suitable product types",
    readCaseSource: "Read source",
    quickSpecs: {
      heading: "Channel at a glance",
      audience: "Audience",
      promoFriendliness: "Promo friendliness",
      pricing: "Cost",
      localeRegion: "Region / language",
      lastVerified: "Last verified",
    },
    copyChecklist: {
      button: "Copy anti-ban checklist",
      copied: "Copied ✓",
      failed: "Copy failed, please select manually",
    },
    checklistText: {
      title: (name) => `${name} anti-ban checklist`,
      channelLine: (name, url) => `Channel: ${name} (${url})`,
      promoRules: "Promotion rules",
      antiRemoval: "Avoid getting removed",
      guidance: "Posting tips",
      dos: "Do",
      donts: "Don't",
      attribution: "Source: FirstAtlas",
      todos: "Pre-post checklist",
      templateTitle: "Example title",
      templateBody: "Example body",
    },
    postTemplate: {
      heading: "Example post template",
      note: "This is an example. Rewrite it for your product, then check it against the rules and checklist above.",
      titleLabel: "Example title",
      bodyLabel: "Example body",
    },
    faq: {
      whoIsItFor: (name) => `Who is the main audience on ${name}?`,
      canIPromote: (name) => `Can I promote my own product on ${name}?`,
      howToAvoidRemoval: (name) => `How do I avoid having my post removed on ${name}?`,
    },
  },
  newsletter: {
    heading: "One email a week: new channels & real launch lessons",
    body: "We keep verifying and adding channels, and share how indie developers actually landed their first users. No fluff, unsubscribe anytime.",
    emailLabel: "Email",
    emailPlaceholder: "you@example.com",
    submit: "Subscribe for free",
    submitting: "Subscribing…",
    privacy: "We only use your email to send the newsletter. Never shared.",
    status: {
      subscribed: "You're in! Your first issue is on its way.",
      alreadySubscribed: "You're already subscribed — thanks for being here!",
      invalidEmail: "Please enter a valid email address.",
      error: "Something went wrong. Please try again later.",
      network: "Network error. Check your connection and try again.",
    },
    banner: {
      eyebrow: "FirstAtlas weekly",
      headline: "1 channel rule deep-dive + anti-ban post template every week",
      subcopy: "One email a week. Unsubscribe anytime.",
    },
    compact: {
      heading: "1 channel rule deep-dive every week",
      subcopy: "Plus an anti-ban post template. One email a week, unsubscribe anytime.",
    },
  },
  footer: {
    about: "A distribution-channel directory by indie developers, for indie developers.",
    disclaimer: "Community rules change often. Treat this as guidance and always check the official rules before posting.",
    dataNotice: "Current data is illustrative sample data; case studies are fictional.",
    llmsTxt: "llms.txt for AI assistants",
    sitemap: "Sitemap",
    copyright: (year) => `© ${year} FirstAtlas`,
    howWeVerify: {
      heading: "How we verify channels",
      body: "We check promotion rules against each channel's official rules and help pages and record the last verified date. The channel page shows a warning when more than 90 days have passed since that date.",
    },
  },
  seo: {
    directoryTitle: "FirstAtlas — Distribution Channels for Indie Developers",
    directoryDescription:
      "Curated launch channels — Reddit, Product Hunt, Hacker News, Indie Hackers, launch directories and Taiwanese communities such as PTT, Threads, iThome iT Help and Vocus — filterable by audience (customers vs. builders), product type and region, with posting rules and anti-removal tips.",
    channelTitle: (name) => `How to promote on ${name}: rules, pitfalls & examples`,
    channelDescription: (name, summary) => `${name}: ${summary}`,
    notFoundTitle: "Page not found",
    notFoundBody: "This channel may have been removed, or the URL is incorrect.",
  },
  foldedMap: foldedMapEn,
};

const DICTIONARIES: Record<Locale, Dictionary> = { "zh-Hant": zhHant, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
