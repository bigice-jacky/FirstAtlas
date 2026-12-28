/**
 * Editorial pre-post checklists and example templates for each channel.
 * Derived from the verified rules already stored on the channel; not a second
 * copy of those rules. Templates are illustrative and must be rewritten.
 */
import type { LocalizedList, LocalizedText } from "./schema";

export interface PostTemplate {
  title: LocalizedText;
  body: LocalizedText;
}

export interface PostingGuide {
  checklist: LocalizedList;
  template: PostTemplate;
}

const GUIDES: Record<string, PostingGuide> = {
  "ptt-ios": {
    checklist: {
      zhHant: [
        "先決定這次是 [iAPP] 介紹自己的 App，還是屬於 [廣宣]",
        "若是商業廣宣，或內容是教學 App／網站：確認今天是週一，且這次只發一篇",
        "標題用對分類；[iAPP] 文寫功能、使用情境，並可附截圖",
        "若有推廣碼、招待碼：改貼到置底專區，不要寫進一般文章",
        "確認不是重複發表相似內容",
      ],
      en: [
        "Decide whether this is an [iAPP] intro of your own app or a promo-category post",
        "If it is commercial promotion, or a tutorial app or site: confirm today is Monday and you are posting only once",
        "Use the matching tag; an [iAPP] post describes features and use cases and can include screenshots",
        "If you have referral or invite codes, put them in the sticky thread, not in the regular post",
        "Confirm this is not a duplicate of a similar post",
      ],
    },
    template: {
      title: {
        zhHant: "[iAPP] 範例記帳：三秒記下每天花在哪",
        en: "[iAPP] Example Ledger: log a day's spending in three seconds",
      },
      body: {
        zhHant:
          "我是開發者。做這個 App 是因為自己記帳常常拖到月底才補。\n\n它做什麼：打開就能記一筆，並依類別看本週花費。\n適合誰：想快速記帳、不想先設一堆預算的人。\n截圖：（附 2–3 張主要畫面）\n\n歡迎板友試用後告訴我哪裡卡關。推廣碼／招待碼請見置底專區，不放在本文。",
        en: "I'm the developer. I built this because I kept putting off bookkeeping until the end of the month.\n\nWhat it does: open the app, log one expense, and see this week's spending by category.\nWho it's for: people who want a fast log without setting up a full budget first.\nScreenshots: (attach 2-3 main screens)\n\nIf you try it, tell me where it gets stuck. Referral or invite codes belong in the sticky thread, not in this post.",
      },
    },
  },
  "ptt-android": {
    checklist: {
      zhHant: [
        "用開發者身分自我介紹，說明解決什麼問題",
        "連結只用官方 Google Play，不用分潤或誘導點擊連結",
        "不散佈付費 APK",
        "若是宣傳文或活動文，先準備送板主審核",
        "發文後回來回答裝置與操作問題",
      ],
      en: [
        "Introduce yourself as the developer and say which problem the app solves",
        "Link only to the official Google Play listing, with no affiliate or click-bait links",
        "Do not distribute paid APKs",
        "If this is a promo or event post, be ready to send it to the moderators for approval",
        "Come back to answer device and usage questions",
      ],
    },
    template: {
      title: {
        zhHant: "[開發] 範例練字：每天 10 分鐘練習筆順",
        en: "[Dev] Example handwriting practice: 10 minutes of stroke order a day",
      },
      body: {
        zhHant:
          "我是開發者。做這個 App 是因為孩子練字時很難自己對筆順。\n\n功能：依年級練習筆順，寫錯會標出哪一筆。\nGoogle Play：（官方連結）\n\n歡迎不同裝置的板友回報操作問題。",
        en: "I'm the developer. I built this because kids practicing handwriting could not check stroke order on their own.\n\nWhat it does: grade-level stroke practice that marks the stroke that went wrong.\nGoogle Play: (official listing)\n\nPlease report any issues you hit on your device.",
      },
    },
  },
  "ptt-mac": {
    checklist: {
      zhHant: [
        "用 [軟體] 發文，不要寫成常態性廣告",
        "寫清楚功能、更新內容與系統需求",
        "下載連結用官方來源或 GitHub",
        "買賣等商業資訊不要發在一般文章，只能在 [商業] 佈告欄",
        "不要頻繁重複發文",
      ],
      en: [
        "Post as a software post, not a habitual ad",
        "State features, changelog and system requirements",
        "Use an official download link or GitHub",
        "Keep buying or selling info out of regular posts; it belongs in the commercial bulletin",
        "Do not repost frequently",
      ],
    },
    template: {
      title: {
        zhHant: "[軟體] 範例輸入法 0.5：修正候選字延遲",
        en: "[Software] Example Input 0.5: fixed candidate-window lag",
      },
      body: {
        zhHant:
          "這次更新：修正候選字延遲，並補上深色模式。\n系統需求：macOS 14 以上。\n下載：（GitHub 或官網）\n\n歡迎回報你平常輸入時卡住的地方。",
        en: "This update fixes candidate-window lag and adds dark mode.\nRequires: macOS 14 or later.\nDownload: (GitHub or official site)\n\nPlease tell me where typing still feels stuck.",
      },
    },
  },
  "ptt-ezsoft": {
    checklist: {
      zhHant: [
        "標題用 [自製]，不要只丟自己網站連結",
        "寫出軟體名稱、系統需求、下載來源與功能重點",
        "說明它跟內建或其他工具差在哪",
        "不要用連結衝流量，也不要濫發廣告文",
        "發文後回覆推文提問",
      ],
      en: [
        "Use the self-made software tag; do not post only your own site link",
        "Include the software name, system requirements, download source and key features",
        "Say how it differs from built-in or other tools",
        "Do not farm traffic with links or flood the board with ads",
        "Answer questions in the replies",
      ],
    },
    template: {
      title: {
        zhHant: "[自製] 範例截圖：Windows 極簡截圖工具",
        en: "[Self-made] Example Shot: a minimal screenshot tool for Windows",
      },
      body: {
        zhHant:
          "軟體名稱：範例截圖\n系統需求：Windows 10 以上\n下載：（官方來源）\n功能：框選後直接存檔或複製，沒有帳號。\n和內建快捷鍵的差別：可以連續截多張並自動命名。\n\n歡迎提問。",
        en: "Name: Example Shot\nRequires: Windows 10 or later\nDownload: (official source)\nWhat it does: select a region, then save or copy it, with no account.\nHow it differs from built-in shortcuts: it can take several shots in a row and name the files automatically.\n\nQuestions welcome.",
      },
    },
  },
  "ptt-soft-job": {
    checklist: {
      zhHant: [
        "先確認板上是否有當月指定的分享串，或先詢問板主",
        "若走分享串：用推文，勿超過五行",
        "若發 [心得]：以開發過程與技術內容為主，不要寫成廣告",
        "內容須與軟體業相關",
        "附上可查看的連結與你實際做過的步驟",
      ],
      en: [
        "Check whether this month's designated sharing threads are up, or ask the moderators first",
        "If you use a sharing thread, reply there and stay within five lines",
        "If you write an experience post, lead with the build process and technical content, not an ad",
        "Keep the post related to the software industry",
        "Include a link people can open and the steps you actually took",
      ],
    },
    template: {
      title: {
        zhHant: "[心得] 用本地工具查職缺時踩到的三個坑",
        en: "[Notes] Three pitfalls I hit while searching jobs with a local tool",
      },
      body: {
        zhHant:
          "背景：我想在本機查職缺，不想把履歷丟到第三方。\n做法：資料怎麼抓、哪裡失敗、後來怎麼改。\n可重現的步驟與連結：（GitHub）\n\n想請板上工程師看看這個流程有沒有明顯漏洞。",
        en: "Context: I wanted to search job posts locally without sending a resume to a third party.\nWhat I tried: how I fetched the data, where it failed, and what I changed.\nSteps and link: (GitHub)\n\nI'd like engineers here to point out any obvious holes in the flow.",
      },
    },
  },
  "indie-hackers-taiwan": {
    checklist: {
      zhHant: [
        "用 Google 帳號登入後再上架",
        "作品頁寫清楚解決什麼問題、目前能不能用",
        "內容具體，不放詐騙、廣告或惡意連結",
        "到回饋交流區試用別人的作品並留言",
      ],
      en: [
        "Sign in with Google before listing",
        "Make the product page clear about the problem solved and whether it is usable now",
        "Keep the content substantive, with no scams, ads or malicious links",
        "Try other projects in the feedback area and leave a comment",
      ],
    },
    template: {
      title: {
        zhHant: "範例週報：把每週進度收成一封信",
        en: "Example Weekly: turn weekly progress into one email",
      },
      body: {
        zhHant:
          "解決什麼問題：獨立開發者每週進度散在各處，很難回顧。\n目前狀態：可建立專案、寫本週完成事項、匯出成一封信。\n想請大家試：新增一週進度是否夠直覺。\n產品網址：（你的網址）",
        en: "Problem: an indie developer's weekly progress is scattered and hard to review.\nStatus: you can create a project, log what shipped this week, and export it as one email.\nPlease try: whether adding a week's progress feels obvious.\nURL: (your URL)",
      },
    },
  },
  "ithome-ithome-helper": {
    checklist: {
      zhHant: [
        "用教學或開發紀錄來寫，不要寫成純廣告",
        "若介紹自己的服務，在文章開頭揭露",
        "寫出技術選型、步驟與踩坑",
        "作品連結放在文末，並說明讀者能從文章學到什麼",
      ],
      en: [
        "Write a tutorial or build log, not a pure ad",
        "If the article introduces your own service, disclose that at the start",
        "Include tech choices, steps and pitfalls",
        "Put the project link at the end and say what the reader can learn",
      ],
    },
    template: {
      title: {
        zhHant: "Day 1：我為什麼做範例排程，以及第一個卡住的地方",
        en: "Day 1: why I built Example Scheduler, and the first place I got stuck",
      },
      body: {
        zhHant:
          "揭露：以下服務是我自己做的。\n\n我想解決的問題：……\n今天做了什麼：……\n卡住的地方與後來怎麼查：……\n讀者可以帶走的步驟：1. 2. 3.\n作品連結：（文末）",
        en: "Disclosure: the service below is mine.\n\nProblem I wanted to solve: ...\nWhat I did today: ...\nWhere I got stuck and how I investigated: ...\nSteps a reader can reuse: 1. 2. 3.\nProject link: (at the end)",
      },
    },
  },
  "threads-zh-indie-dev": {
    checklist: {
      zhHant: [
        "先搜尋「獨立開發」「side project」「有沒有推薦」等關鍵字，找到相關討論",
        "先回覆別人的問題或痛點，再決定要不要附作品連結",
        "這則內容是在分享過程、請人試用，還是只丟宣傳句",
        "附上截圖或短影片，並準備回覆留言",
        "不要把同一段宣傳文重複貼到很多串",
      ],
      en: [
        "Search indie-dev, side project and recommendation phrases first, then open related threads",
        "Reply to someone's question or pain point before deciding whether to add a product link",
        "Check whether this post shares a process, asks for a trial, or only drops a promo line",
        "Attach a screenshot or short video, and stay around to reply",
        "Do not paste the same promo into many threads",
      ],
    },
    template: {
      title: {
        zhHant: "（Threads 通常沒有獨立標題，第一句就是開頭）",
        en: "(Threads usually has no separate title; the first line is the opening)",
      },
      body: {
        zhHant:
          "這週把範例記帳的「新增一筆」從 5 步收成 2 步。\n原本卡在選類別，現在打開就能記。\n截圖：（附圖）\n如果你也在記帳，最煩的是哪一步？我先看大家怎麼做，再決定下一版改哪裡。",
        en: "This week I cut adding an expense in Example Ledger from 5 steps to 2.\nThe slow part was picking a category; now you can log as soon as the app opens.\nScreenshot: (attach)\nIf you also track spending, which step is the most annoying? I'll read how people actually do it before changing the next version.",
      },
    },
  },
  "vocus-indie-dev-tag": {
    checklist: {
      zhHant: [
        "用長文寫故事：為什麼做、怎麼做、學到什麼",
        "文末再附作品連結，不要整篇只剩下載呼籲",
        "加上「獨立開發」等相關標籤",
        "確認內容是你自己發布的完整文章",
      ],
      en: [
        "Write a long-form story: why you built it, how, and what you learned",
        "Add the product link at the end instead of making the whole piece a download plea",
        "Add relevant tags, including the indie-dev tag",
        "Confirm you are publishing a complete article yourself",
      ],
    },
    template: {
      title: {
        zhHant: "我做了一個記帳 App，上線第一週只收到三種回饋",
        en: "I built a bookkeeping app, and the first week of launch brought only three kinds of feedback",
      },
      body: {
        zhHant:
          "為什麼做：……\n怎麼做：技術選擇與取捨……\n上線後實際聽到的回饋：……\n我接下來會改什麼：……\n作品連結：（文末）\n標籤：獨立開發、App",
        en: "Why I built it: ...\nHow I built it: tech choices and tradeoffs ...\nWhat people actually said after launch: ...\nWhat I will change next: ...\nProduct link: (at the end)\nTags: indie dev, apps",
      },
    },
  },
  "product-hunt": {
    checklist: {
      zhHant: [
        "用個人帳號發表，不用公司或品牌帳號",
        "準備一句話介紹、截圖與可直接試用的 demo",
        "不要請人投票，也不要找換票",
        "發表當天留在留言區回覆問題",
        "確認產品在太平洋時間 00:01 後能正常打開",
      ],
      en: [
        "Launch from a personal account, not a company or brand account",
        "Prepare a one-line pitch, screenshots and a demo people can try",
        "Do not ask for upvotes or trade votes",
        "Stay in the comments on launch day and answer questions",
        "Confirm the product opens after 12:01 AM Pacific",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳 — 三秒記下每天花在哪",
        en: "Example Ledger — log a day's spending in three seconds",
      },
      body: {
        zhHant:
          "一句話：打開就能記一筆，並看到本週花費。\nMaker 第一則留言：我為什麼做、跟試算表差在哪、歡迎試用後告訴我卡關處。\n請大家試用並留言，不要寫「請幫我投票」。",
        en: "One line: open the app, log one expense, and see this week's spending.\nMaker's first comment: why I built it, how it differs from a spreadsheet, and where I'd like people to tell me it gets stuck.\nAsk people to try it and comment. Do not write \"please upvote.\"",
      },
    },
  },
  betalist: {
    checklist: {
      zhHant: [
        "確認產品使用自有網域，不是 vercel.app 這類免費子網域",
        "準備清楚的價值主張、landing page 與可註冊入口",
        "確認產品仍屬早期，不是已被大量報導的知名產品",
        "投稿前看過表單最後顯示的付費方案",
      ],
      en: [
        "Confirm the product uses its own domain, not a free subdomain such as vercel.app",
        "Prepare a clear value proposition, a landing page and a working sign-up",
        "Confirm the product is still early, not already widely known",
        "Review the paid plans shown at the end of the submission form before you submit",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "一句話：給還不想設預算、只想先記下花費的人。\n網址：https://example-ledger.com\n目前狀態：公開 beta，可直接註冊。\n為什麼適合早期採用者：核心流程已可用，正在收集第一批回饋。",
        en: "One line: for people who want to log spending before they set up a budget.\nURL: https://example-ledger.com\nStatus: public beta, sign-up is open.\nWhy early adopters: the core flow works, and we are collecting a first round of feedback.",
      },
    },
  },
  alternativeto: {
    checklist: {
      zhHant: [
        "登入並驗證 email",
        "用 Suggest new application 新增，或加到既有軟體的替代方案",
        "挑 3–5 個真正相似的知名產品",
        "寫清楚支援平台、價格模式與差異",
        "不要灌票或留假評論",
      ],
      en: [
        "Sign in and verify your email",
        "Use Suggest new application, or add the product as an alternative on an existing app page",
        "Pick 3-5 genuinely similar well-known products",
        "Describe supported platforms, pricing model and differences",
        "Do not manipulate votes or post fake reviews",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "描述：快速記帳工具，打開就能記一筆並依類別看本週花費。\n平台：iOS、網頁\n授權／價格：免費下載，進階報表需付費\n可列為這些產品的替代：知名記帳 App A、B、C\n差異：不用先建預算也能開始記。",
        en: "Description: a fast expense log that shows this week's spending by category.\nPlatforms: iOS, web\nLicense / pricing: free download, paid advanced reports\nList as an alternative to: well-known bookkeeping apps A, B and C\nDifference: you can start logging without building a budget first.",
      },
    },
  },
  "future-tools": {
    checklist: {
      zhHant: [
        "確認產品是 AI 工具",
        "準備工具名稱、網址、簡短描述、分類與價格模式",
        "描述講清楚用途，不要只寫模型名稱",
        "接受審核結果不保證被收錄",
      ],
      en: [
        "Confirm the product is an AI tool",
        "Prepare the tool name, URL, short description, category and pricing model",
        "Describe the job it does, not only the model name",
        "Accept that review does not guarantee inclusion",
      ],
    },
    template: {
      title: {
        zhHant: "範例摘要",
        en: "Example Brief",
      },
      body: {
        zhHant:
          "工具名稱：範例摘要\n網址：（你的網址）\n簡短描述：把一小時會議錄音整理成待辦與決議。\n分類：生產力\n價格模式：免費試用，其後月費",
        en: "Tool name: Example Brief\nURL: (your URL)\nShort description: turns a one-hour meeting recording into action items and decisions.\nCategory: productivity\nPricing: free trial, then a monthly plan",
      },
    },
  },
  microlaunch: {
    checklist: {
      zhHant: [
        "先決定只要免費產品頁，還是要付費上榜",
        "若付費：準備 demo、清楚定位，並能回覆 roast",
        "想好要把來訪的人導到哪裡留下聯絡方式",
        "不要把預期放在大量終端客戶",
      ],
      en: [
        "Decide whether you only need the free product page or a paid leaderboard launch",
        "If you pay: prepare a demo, clear positioning, and time to answer roasts",
        "Decide where visitors should go to leave an email",
        "Do not expect a large pool of end customers",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "定位：給自由工作者每週對一次帳。\nDemo：（連結）\n希望大家 roast 的點：新增一筆的步驟是否太多。\n若有興趣後續更新，可留下 email：（你的名單頁）",
        en: "Positioning: a weekly reconcile for freelancers.\nDemo: (link)\nRoast this: whether adding one expense still takes too many steps.\nIf you want later updates, leave an email: (your list page)",
      },
    },
  },
  uneed: {
    checklist: {
      zhHant: [
        "若走免費排隊，接受發表日至少 50 天後，並提早投稿",
        "準備產品頁、截圖與可試用連結",
        "發表當天回覆留言",
        "知道保留刊登與 do-follow 連結需要達到的 upvote 分數",
      ],
      en: [
        "If you join the free line, accept a launch date at least 50 days out and submit early",
        "Prepare the product page, screenshots and a try-it link",
        "Reply to comments on launch day",
        "Know the upvote scores needed to stay published and to keep the do-follow link",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "一句話：打開就能記一筆。\n適合誰：自由工作者與小工作室。\n試用：（連結）\nMaker 留言：歡迎告訴我第一筆記帳卡在哪。",
        en: "One line: open the app and log one expense.\nWho it's for: freelancers and small studios.\nTry it: (link)\nMaker comment: tell me where the first expense gets stuck.",
      },
    },
  },
  devhunt: {
    checklist: {
      zhHant: [
        "確認產品是開發者工具",
        "先免費刊登，取得永久頁面",
        "再決定要不要付費正式發表",
        "準備開發者看得懂的說明與可試用連結",
      ],
      en: [
        "Confirm the product is a developer tool",
        "List it for free first to get the permanent page",
        "Then decide whether a paid launch is worth it",
        "Prepare a description developers can follow and a try-it link",
      ],
    },
    template: {
      title: {
        zhHant: "範例日誌：在本機搜尋結構化 log",
        en: "Example Logs: search structured logs on your machine",
      },
      body: {
        zhHant:
          "給誰：要在本機查 API log 的後端工程師。\n做什麼：匯入 JSON log，用欄位過濾，不用先架服務。\n試用：（連結）\n和 grep 的差別：能依 request id 把同一筆請求串起來。",
        en: "Who it's for: backend engineers searching API logs locally.\nWhat it does: import JSON logs and filter by field, with no service to host.\nTry it: (link)\nHow it differs from grep: it can join one request by request id.",
      },
    },
  },
  fazier: {
    checklist: {
      zhHant: [
        "若選免費方案，先在網站首頁或頁尾加上 Fazier 回連或徽章",
        "準備產品名稱、一句話介紹與連結",
        "把預期放在刊登與反向連結，而不是大量用戶",
      ],
      en: [
        "If you choose the free plan, add the Fazier backlink or badge on your homepage or footer first",
        "Prepare the product name, a one-line pitch and the link",
        "Expect a listing and a backlink, not a large pool of users",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "一句話：三秒記下每天花在哪。\n網址：（你的網址）\n免費方案：已在頁尾放上 Fazier 回連。",
        en: "One line: log a day's spending in three seconds.\nURL: (your URL)\nFree plan: the Fazier backlink is already in the footer.",
      },
    },
  },
  theresanaiforthat: {
    checklist: {
      zhHant: [
        "確認產品是 AI 工具、MCP 或 GPT",
        "預算有限就先看每月免費投稿串",
        "描述對應使用者會搜尋的任務，而不是只寫技術名詞",
        "準備好付費審核或接受未刊登退款的流程",
      ],
      en: [
        "Confirm the product is an AI tool, MCP or GPT",
        "If budget is tight, check the monthly free submission thread first",
        "Describe the task people would search for, not only technical terms",
        "Be ready for the paid review, or for a refund if it is not published",
      ],
    },
    template: {
      title: {
        zhHant: "範例摘要",
        en: "Example Brief",
      },
      body: {
        zhHant:
          "使用者會搜尋的任務：把會議錄音整理成待辦。\n工具做什麼：上傳錄音後產出決議、負責人與期限。\n價格：免費試用 3 次。\n網址：（你的網址）",
        en: "Task people would search: turn a meeting recording into action items.\nWhat it does: upload a recording and get decisions, owners and due dates.\nPricing: 3 free tries.\nURL: (your URL)",
      },
    },
  },
  "reddit-iosapps": {
    checklist: {
      zhHant: [
        "確認帳號 karma、註冊天數，以及 App 上架天數是否達主 feed 門檻",
        "未達門檻就改發 App Shelf Megathread",
        "選好價格 flair，並自己寫 PCP：問題、比較、價格",
        "確認 30 天內沒有發過另一篇宣傳",
        "不要用 AI 代寫，也不要放聯盟連結",
      ],
      en: [
        "Check account karma, account age, and how long the app has been on the App Store or TestFlight",
        "If you miss the main-feed bar, post in the App Shelf Megathread instead",
        "Pick a pricing flair and write the PCP section yourself: Problem, Comparison, Pricing",
        "Confirm you have not posted another promo in the last 30 days",
        "Do not use AI-written text or affiliate links",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳：給不想先設預算的人",
        en: "Example Ledger: for people who do not want to set up a budget first",
      },
      body: {
        zhHant:
          "Problem: 月底才發現錢花去哪。\nComparison: 和試算表比，少了自己建類別；和另一款記帳 App 比，少了投資追蹤，但記一筆比較快。\nPricing: 免費下載，進階報表需付費。\n\n我是開發者。歡迎試用後告訴我第一筆記帳卡在哪。",
        en: "Problem: you only notice where the money went at the end of the month.\nComparison: unlike a spreadsheet, you do not build categories first; unlike another bookkeeping app, it skips investment tracking but logs one expense faster.\nPricing: free download, paid advanced reports.\n\nI'm the developer. If you try it, tell me where the first expense gets stuck.",
      },
    },
  },
  "reddit-macapps": {
    checklist: {
      zhHant: [
        "確認 200+ karma、帳號 60 天以上",
        "先完成發文核准流程",
        "選好價格 flair，並寫 Problem 與 Comparison",
        "下載連結只指向 Mac App Store、官網或 GitHub",
        "確認 30 天內沒有再發另一篇 App 文",
      ],
      en: [
        "Confirm 200+ karma and an account older than 60 days",
        "Complete the post-approval step first",
        "Pick a pricing flair and write Problem and Comparison",
        "Point download links only to the Mac App Store, your site, or GitHub",
        "Confirm you have not posted another app post in the last 30 days",
      ],
    },
    template: {
      title: {
        zhHant: "範例觸控板：微調 macOS 捲動速度",
        en: "Example Trackpad: fine-tune scrolling speed on macOS",
      },
      body: {
        zhHant:
          "Problem: 系統設定只能粗調觸控板速度。\nComparison: 和系統內建比，可以依 App 記住速度；和另一款工具比，沒有手勢錄製，但設定比較少。\nPricing: 免費試用，完整版一次買斷。\n下載：（官網或 GitHub）\n\n我是開發者，歡迎指出比較不公平的地方。",
        en: "Problem: System Settings only lets you change trackpad speed in coarse steps.\nComparison: unlike the built-in setting, it can remember speed per app; unlike another tool, it has no gesture recorder but fewer settings.\nPricing: free trial, one-time purchase for the full version.\nDownload: (official site or GitHub)\n\nI'm the developer. Please say if the comparison is unfair.",
      },
    },
  },
  "reddit-smallbusiness": {
    checklist: {
      zhHant: [
        "主 feed 只發小型企業相關提問，不發宣傳文",
        "若要宣傳，只放到每週 Promote-your-business 串",
        "回答別人問題時提供具體建議，必要時才表明身分",
        "主 feed 不放連結、產品推薦或部落格內容",
        "不發市場調查或痛點挖掘貼文",
      ],
      en: [
        "Use the main feed only for small-business questions, not promo posts",
        "If you promote, do it only in the weekly Promote-your-business thread",
        "When answering someone, give concrete advice and disclose who you are only when needed",
        "Keep links, product recommendations and blog posts out of the main feed",
        "Do not post market-research or pain-point mining threads",
      ],
    },
    template: {
      title: {
        zhHant: "（主 feed 請改寫成真實提問；下面是每週宣傳串範例）",
        en: "(Rewrite a main-feed post as a real question; the body below is for the weekly promo thread)",
      },
      body: {
        zhHant:
          "每週宣傳串範例：\n我做了一個給小店對帳的工具。適合每週要把收據和銀行紀錄對一次的店。\n我是開發者。若你願意試，我想知道第一週對帳卡在哪。\n\n主 feed 不要用這段；去回答別人的問題即可。",
        en: "Weekly promo-thread example:\nI built a reconcile tool for small shops that match receipts to bank records once a week.\nI'm the developer. If you try it, I want to know where the first week's reconcile gets stuck.\n\nDo not use this text in the main feed; answer other people's questions there instead.",
      },
    },
  },
  "hacker-news-show-hn": {
    checklist: {
      zhHant: [
        "確認別人能實際試用，不是只有部落格、註冊頁或清單",
        "標題以 Show HN: 開頭，誠實簡短",
        "準備不需註冊就能看的 demo",
        "第一則留言說明為什麼做、怎麼做、跟現有方案差在哪",
        "不請朋友投票，也不貼 AI 生成留言",
      ],
      en: [
        "Confirm people can actually try it, not just a blog post, sign-up page or list",
        "Start the title with Show HN: and keep it honest and short",
        "Prepare a demo people can open without signing up",
        "In the first comment, say why you built it, how, and how it differs from existing options",
        "Do not ask friends to vote or post AI-generated comments",
      ],
    },
    template: {
      title: {
        zhHant: "Show HN: 範例日誌 – 在本機用欄位搜尋 JSON log",
        en: "Show HN: Example Logs – search JSON logs by field on your machine",
      },
      body: {
        zhHant:
          "連結：（可直接打開的 demo）\n\n第一則留言：\n我做這個是因為每次查 request id 都要在終端機拼指令。\n它可以匯入 JSON log，依欄位過濾。\n和現有 CLI 的差別是……\n目前限制是……\n歡迎直接試，不用註冊。",
        en: "Link: (a demo people can open)\n\nFirst comment:\nI built this because searching a request id meant stitching commands together in the terminal.\nIt imports JSON logs and filters by field.\nHow it differs from existing CLIs: ...\nCurrent limits: ...\nYou can try it without signing up.",
      },
    },
  },
  "indie-hackers": {
    checklist: {
      zhHant: [
        "用「我如何做／學到什麼」來寫，不要只丟連結",
        "放入你真的做過的步驟、取捨或失敗",
        "若提到數字，只用你能公開、且真實的數字；沒有就不要寫",
        "發文後回覆留言",
        "把這裡當成找回饋，而不是直接找終端客戶",
      ],
      en: [
        "Write a how-I-did-it / what-I-learned story, not a bare link",
        "Include steps, tradeoffs or failures you actually went through",
        "If you mention numbers, use only real figures you can share; if you have none, leave them out",
        "Reply to comments after posting",
        "Treat this as a place for feedback, not a direct hunt for end customers",
      ],
    },
    template: {
      title: {
        zhHant: "我如何把記帳流程從 5 步收成 2 步",
        en: "How I cut expense logging from 5 steps to 2",
      },
      body: {
        zhHant:
          "原本的問題：……\n我試過但沒用的做法：……\n後來怎麼改：……\n還不確定的地方：……\n產品連結：（放在文末）\n\n想聽做過類似流程的人怎麼取捨。",
        en: "The original problem: ...\nWhat I tried that did not work: ...\nWhat I changed: ...\nWhat I still do not know: ...\nProduct link: (at the end)\n\nI'd like to hear how people who built a similar flow made the tradeoff.",
      },
    },
  },
  "peerlist-launchpad": {
    checklist: {
      zhHant: [
        "先把個人檔案補完整並完成驗證",
        "確認今天是發表週（每週一開放）",
        "確認作品是你本人的，且不是抄襲、NSFW 或博弈",
        "附上清楚截圖與可試用連結",
        "去看其他作品並留言",
      ],
      en: [
        "Complete your profile and finish verification first",
        "Confirm the launch window is open (it opens every Monday)",
        "Confirm the work is yours and is not a copy, NSFW or gambling product",
        "Include clear screenshots and a try-it link",
        "Look at other launches and leave comments",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳",
        en: "Example Ledger",
      },
      body: {
        zhHant:
          "給誰：想快速記帳的自由工作者。\n這週可試的流程：新增一筆、看本週分類。\n截圖：（2–3 張）\n試用：（連結）\n想請你回饋：第一筆記帳會不會找不到按鈕。",
        en: "Who it's for: freelancers who want a fast expense log.\nWhat you can try this week: add one expense, then view this week's categories.\nScreenshots: (2-3)\nTry it: (link)\nFeedback wanted: whether the first expense button is easy to find.",
      },
    },
  },
  "reddit-sideproject": {
    checklist: {
      zhHant: [
        "標題用「[專案名稱] - [簡短描述]」",
        "開頭寫為什麼做、遇到什麼問題",
        "附截圖或 demo",
        "請大家給回饋，而不是只求下載",
        "發文後留在留言區",
      ],
      en: [
        "Use the title format [Project name] - [Short description]",
        "Open with why you built it and what problem you hit",
        "Attach screenshots or a demo",
        "Ask for feedback rather than only downloads",
        "Stay in the comments after posting",
      ],
    },
    template: {
      title: {
        zhHant: "範例記帳 - 三秒記下每天花在哪",
        en: "Example Ledger - log a day's spending in three seconds",
      },
      body: {
        zhHant:
          "我做這個是因為自己記帳總是拖到月底。\n現在打開就能記一筆，並看到本週分類。\n截圖：（附圖）\nDemo：（連結）\n\n想請大家試「新增一筆」，告訴我哪裡還是慢。",
        en: "I built this because I kept putting off bookkeeping until the end of the month.\nYou can now open the app, log one expense, and see this week's categories.\nScreenshots: (attach)\nDemo: (link)\n\nPlease try adding one expense and tell me where it still feels slow.",
      },
    },
  },
  "reddit-saas": {
    checklist: {
      zhHant: [
        "文章以經驗、數據或失敗教訓為主，產品只是案例",
        "在開頭或結尾揭露你和產品的關係",
        "確認 60 天內沒有超過 1 次提及或 3 個連結",
        "自己寫，不用 AI 生成，也不用短網址",
        "不做直接銷售；問卷先問過版主",
      ],
      en: [
        "Lead with experience, numbers or lessons; treat the product as a case, not the headline",
        "Disclose your relationship to the product at the beginning or end",
        "Confirm you have not gone over 1 mention or 3 links in 60 days",
        "Write it yourself, with no AI-generated text and no URL shorteners",
        "Do not sell directly; ask mods before posting a validation survey",
      ],
    },
    template: {
      title: {
        zhHant: "把 onboarding 從 5 步收成 2 步之後，我改看哪一個完成率",
        en: "After cutting onboarding from 5 steps to 2, this is the completion rate I watch",
      },
      body: {
        zhHant:
          "揭露：我是範例記帳的開發者。\n\n原本的 onboarding 有 5 步，很多人停在選類別。\n我拿掉兩步之後，改看「第一次成功記帳」而不是註冊數。\n還不確定的是：步驟變少之後，後面會不會更常記錯類別。\n\n想聽其他 SaaS 怎麼選要盯的完成率。本文不放購買連結。",
        en: "Disclosure: I'm the developer of Example Ledger.\n\nOnboarding used to take 5 steps, and many people stopped at category picking.\nAfter removing two steps, I watch first successful expense log instead of sign-ups.\nWhat I still do not know: whether fewer steps leads to more wrong categories later.\n\nI'd like to hear how other SaaS teams pick the completion rate they watch. No purchase link in this post.",
      },
    },
  },
  "reddit-vibecoding": {
    checklist: {
      zhHant: [
        "寫出用了哪些工具、流程與做法",
        "補上程式或設計上的心得，不要只丟連結",
        "若產品是 vibe coding 開發工具，先取得版主核准",
        "自己動手寫，不貼 AI 生成的文章",
        "最後再附作品連結",
      ],
      en: [
        "Name the tools, process and workflow you used",
        "Include code or design insights; do not just drop a link",
        "If the product is a vibe-coding developer tool, get mod approval first",
        "Write it yourself instead of pasting AI-generated text",
        "Add the project link at the end",
      ],
    },
    template: {
      title: {
        zhHant: "我怎麼用 AI 做出範例記帳的第一個可用版本",
        en: "How I used AI to get Example Ledger to a first usable version",
      },
      body: {
        zhHant:
          "工具：……\n流程：先寫資料結構，再讓 AI 補畫面，我自己改互動。\n踩坑：AI 把金額存成字串，加總會錯。\n我後來怎麼檢查：……\n作品：（連結）\n\n想問大家怎麼避免這種型別錯誤。",
        en: "Tools: ...\nProcess: I wrote the data shape first, used AI for the screens, then fixed the interactions myself.\nPitfall: the AI stored amounts as strings, so totals were wrong.\nHow I check for that now: ...\nProject: (link)\n\nHow do you keep this kind of type bug from slipping through?",
      },
    },
  },
};

export function getPostingGuide(slug: string): PostingGuide | null {
  return GUIDES[slug] ?? null;
}

export function listPostingGuideSlugs(): string[] {
  return Object.keys(GUIDES).sort();
}
