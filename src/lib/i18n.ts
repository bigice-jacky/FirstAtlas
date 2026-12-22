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
}

const zhHant: Dictionary = {
  format: { colon: "：", listSeparator: "、" },
  site: {
    brand: "FirstAtlas",
    brandSubtitle: "首批用戶通路圖鑑",
    title: "FirstAtlas 首批用戶通路圖鑑｜獨立開發者通路目錄",
    shortTitle: "FirstAtlas 首批用戶通路圖鑑",
    tagline: "別再只在開發者圈子裡打轉，找到真正會付錢的客戶在哪裡。",
    description:
      "專為台灣與全球獨立開發者整理的推廣通路目錄：Threads、PTT、FB 社團、Reddit、Product Hunt、電子報等，附發文規則、避免被刪文技巧與案例。",
  },
  nav: {
    directory: "通路目錄",
    about: "關於",
    newsletter: "訂閱電子報",
    newsletterShort: "週報",
    switchLanguage: "切換語言",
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
    trustPill: "2026 人工核對板規 · 拒收開發者自嗨清單",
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
      body: "我們透過人工或自動化方式查核通路的宣傳規則，並記錄最後驗證日期。距上次驗證超過 90 天時，通路詳情頁會顯示提醒。",
    },
  },
  seo: {
    directoryTitle: "FirstAtlas 首批用戶通路圖鑑｜獨立開發者推廣通路目錄",
    directoryDescription:
      "整理 Threads、PTT、FB 社團、Discord、Reddit、Product Hunt、Hacker News 與電子報等推廣通路，依受眾（真實客戶／開發者）、產品類型與地區篩選，附版規與避免刪文技巧。",
    channelTitle: (name) => `${name} 推廣攻略：版規、避雷與案例`,
    channelDescription: (name, summary) => `${name}：${summary}`,
    notFoundTitle: "找不到這個頁面",
    notFoundBody: "這個通路可能已被移除或網址有誤。",
  },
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
      "A curated directory of launch and distribution channels for indie developers — Reddit, Product Hunt, Hacker News, X, Threads, Taiwanese communities and newsletters — with posting rules, anti-removal tips and case studies.",
  },
  nav: {
    directory: "Directory",
    about: "About",
    newsletter: "Newsletter",
    newsletterShort: "Weekly",
    switchLanguage: "Switch language",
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
    trustPill: "2026 rules manually verified · Skip builder echo chambers",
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
      body: "We check promotion rules manually or with automated tools and record the last verified date. The channel page shows a warning when more than 90 days have passed since that date.",
    },
  },
  seo: {
    directoryTitle: "FirstAtlas — Distribution Channels for Indie Developers",
    directoryDescription:
      "Curated launch channels — Reddit, Product Hunt, Hacker News, X, Threads, Discord, newsletters and Taiwanese communities — filterable by audience (customers vs. builders), product type and region, with posting rules and anti-removal tips.",
    channelTitle: (name) => `How to promote on ${name}: rules, pitfalls & examples`,
    channelDescription: (name, summary) => `${name}: ${summary}`,
    notFoundTitle: "Page not found",
    notFoundBody: "This channel may have been removed, or the URL is incorrect.",
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = { "zh-Hant": zhHant, en };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
