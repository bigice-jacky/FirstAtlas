# 通路資料說明 / Channel Data

> **English summary** — Each distribution channel lives in its own JSON file at
> `data/channels/<slug>.json`. You can edit those files directly, or batch
> (re-)import a research export with `npm run import:data && npm run validate:data`
> (reads `channels.json` at the repo root). Files are validated against `ChannelSchema`
> (`src/lib/schema.ts`, the source of truth) and mirrored by the JSON Schema in
> `data/channels.schema.json`. Run `npm run validate:data` after every change;
> it exits with code 1 on any error. Automated jobs should write one file per
> channel, keep `slug` equal to the filename, bump `lastVerifiedAt` when a
> channel is re-checked, and only open a PR when validation passes. See the
> [English section](#english) at the bottom for details.

---

## 檔案結構

```
channels.json                  ← （repo 根目錄）研究匯出的批次資料，用 `npm run import:data` 匯入
data/
├── README.md                  ← 本文件
├── channels.schema.json       ← JSON Schema（draft 2020-12），供編輯器自動完成與外部工具驗證
├── channels/
│   ├── reddit-saas.json       ← 一個通路一個檔案，檔名＝slug
│   ├── ptt-soft-job.json
│   └── …
└── subscribers.local.json     ← 本機電子報訂閱名單（已加入 .gitignore，不要提交）
```

- **一個通路＝一個檔案**：`data/channels/<slug>.json`。檔名必須與 `slug` 完全一致。
- 只會讀取 `.json` 檔，其他副檔名（例如 `.md`、`.bak`）會被忽略。
- 網站在建置時讀取全部檔案並驗證；任何一個檔案不合法，`npm run build` 就會失敗。
- 目錄頁排序固定為：`real-customers` → `mixed` → `builders`，同類別再依 `lastVerifiedAt` 新到舊、`slug` 字母順序。

## 欄位說明

所有「雙語文字」欄位格式為 `{ "zhHant": "…", "en": "…" }`，兩種語言都必填且不可為空字串。
「雙語清單」格式為 `{ "zhHant": ["…"], "en": ["…"] }`，兩個陣列都至少要有一項。
**不允許出現未定義的欄位**（拼錯欄位名稱會驗證失敗）。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `slug` | string | 小寫 kebab-case，符合 `^[a-z0-9]+(?:-[a-z0-9]+)*$`，同時是網址 `/channels/<slug>` 與檔名。全站唯一。 |
| `name` | 雙語文字 | 通路名稱。 |
| `url` | string | 通路網址，只接受 `http://` 或 `https://`（會拒絕 `javascript:` 等）。 |
| `platform` | enum | 平台類型，見下表。 |
| `audienceType` | enum | 受眾類型：真實客戶、開發者同行或混合，見下表。**這是本站最重要的分類。** |
| `productTypes` | enum[] | 適合的產品類型，至少一項且不可重複。 |
| `localeRegion` | enum | 地區／語言。 |
| `pricing` | enum | 在此通路曝光的成本。 |
| `promoFriendliness` | enum | 對自我宣傳的友善程度。 |
| `summary` | 雙語文字 | 一到兩句話的通路介紹（會用在卡片、meta description、llms.txt）。 |
| `targetAudience` | 雙語文字 | 誰在這裡、他們會不會付費。 |
| `promoRules` | 雙語清單 | 宣傳相關規則（版規重點）。 |
| `antiRemovalTips.guidance` | 雙語清單（選填） | 避免被刪文：一般發文建議（原文照錄，例如批次匯入的研究資料）。 |
| `antiRemovalTips.dos` | 雙語清單（選填） | 避免被刪文：建議做法。 |
| `antiRemovalTips.donts` | 雙語清單（選填） | 避免被刪文：千萬別做。 |
| `caseStudies` | 物件[] | 至少一則案例，見下方。 |

> `antiRemovalTips` 的 `guidance`、`dos`、`donts` 三者**至少要有一項**。原始資料只有一段建議文字時，請放在 `guidance`，**不要**自行拆成或編造 `dos`／`donts`。
| `tags` | string[] | 搜尋用標籤，至少一項、不可重複、不可為空字串。 |
| `lastVerifiedAt` | string | 最後驗證日期（對照該通路官方版規／說明頁查核宣傳規則的日期），格式 `YYYY-MM-DD`，必須是真實存在的日期（`2026-02-31` 會被拒絕）。 |
| `sampleData` | boolean | 是否為示範資料。`true` 時網站會顯示「示範資料」提示。 |

### `caseStudies[]`

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `summary` | 雙語文字（必填） | 發生了什麼事。 |
| `title` | 雙語文字（選填） | 案例標題；原始資料沒有就不要填。 |
| `takeaway` | 雙語文字（選填） | 重點啟示；原始資料沒有就不要填。 |
| `sourceUrl` | string（選填） | 來源連結，只接受 http/https。 |
| `isExample` | boolean（預設 `false`） | 只有虛構的說明用情境才設 `true`，網站才會顯示「示範案例」標記。真實資料（不論有沒有 `sourceUrl`）都是 `false`。 |

### 列舉值（enum）

**`audienceType` 受眾類型**

| 值 | 中文 | 意義 |
| --- | --- | --- |
| `real-customers` | 真實客戶 | 成員多為潛在付費用戶或企業採購者，不是開發者。適合驗證需求、拿到第一筆營收。 |
| `builders` | 開發者同行 | 成員多為其他開發者、創業者。適合拿回饋、找測試者、累積聲量，但不一定付費。 |
| `mixed` | 混合受眾 | 開發者與一般用戶都有，需要清楚說明「誰該用」。 |

**`platform` 平台**

| 值 | 中文 | 意義 |
| --- | --- | --- |
| `reddit` | Reddit | 以 subreddit 為單位的國際論壇。 |
| `x` | X（Twitter） | 個人帳號與 hashtag 擴散。 |
| `threads` | Threads | Meta 旗下短文社群。 |
| `fb-group` | Facebook 社團 | 需審核加入的社團。 |
| `discord` | Discord | 即時聊天社群。 |
| `directory` | 產品目錄 | 可提交產品上架的網站（如 Product Hunt、BetaList）。 |
| `newsletter` | 電子報 | 編輯推薦或付費贊助。 |
| `forum` | 論壇 | 傳統討論區（如 PTT 各看板）。 |
| `community` | 創作者社群 | 開發者／創業者社群網站（如 Hacker News、Indie Hackers）。 |
| `media` | 內容平台 | 可發表長文的內容或技術媒體（如 iThome 鐵人賽、方格子）。 |
| `social` | 社群媒體 | 以個人帳號經營的社群媒體（如 Threads 上的話題圈）。 |

**`productTypes` 產品類型**

| 值 | 中文 |
| --- | --- |
| `saas` | SaaS |
| `mobile-app` | 手機 App |
| `ai-tool` | AI 工具 |
| `b2b` | B2B |
| `devtool` | 開發者工具 |
| `consumer` | 一般消費者 |
| `content-creator` | 內容／創作者 |

**`localeRegion` 地區**：`zh-TW`（台灣／繁中）、`global-en`（全球／英文）、`both`（中英皆可；篩選 `zh-TW` 或 `global-en` 時也會出現）。

**`pricing` 費用**：`free`（免費）、`paid`（付費）、`freemium`（免費＋付費加值）。

**`promoFriendliness` 宣傳友善度**：`high`（允許或鼓勵分享產品）、`medium`（限定串／日期／格式才可宣傳）、`strict`（明顯宣傳會被刪或封鎖）。

## 新增或更新通路

有兩種方式，兩者都以 `ChannelSchema` 為準：

### A. 直接編輯單一檔案（少量修改）

1. 複製一個現有檔案，改名為 `data/channels/<新的-slug>.json`。
2. 在檔案最上方可選擇加上編輯器提示（VS Code 會自動完成欄位）：在 `.vscode/settings.json` 設定
   `"json.schemas": [{ "fileMatch": ["data/channels/*.json"], "url": "./data/channels.schema.json" }]`。
   （請不要在資料檔中加入 `$schema` 欄位，嚴格驗證會拒絕未知欄位。）
3. 填寫所有欄位，`lastVerifiedAt` 填今天日期。
4. 執行 `npm run validate:data`，全部通過後再提交。

> ⚠️ 只要使用批次匯入，`channels.json` 就是唯一的資料來源：`npm run import:data` 會覆寫匯入清單內的檔案，並**刪除**不在 `channels.json` 裡的檔案。要保留手動修改，請同步改進 `channels.json`。

### B. 從 `channels.json` 批次匯入／重新匯入

```bash
npm run import:data && npm run validate:data
# 或指定其他檔案：
npm run import:data -- path/to/channels.json
```

`scripts/import-channels.ts` 會：

- 讀取 repo 根目錄的 `channels.json`（或命令列指定的路徑），先驗證原始格式，再把每個通路轉換並用 `ChannelSchema` 驗證；**任何一筆失敗就完全不寫檔**。
- 欄位對應：`id`→`slug`、`platform_type`→`platform`、`product_types`→`productTypes`（`"SaaS"`→`saas`、`"Mobile App"`→`mobile-app`、`"AI Tool"`→`ai-tool`、`"Developer Tool"`→`devtool`、`"Consumer App"`→`consumer`、`"B2B"`→`b2b`、`"Content/Creator"`→`content-creator`）、`audience_type`→`audienceType`（`end_users`→`real-customers`）、`language_region`→`localeRegion`（`global_en`→`global-en`、`zh_hant_tw`→`zh-TW`）、`cost`→`pricing`、`self_promo_friendliness`→`promoFriendliness`（`low`→`strict`）、`last_verified_date`→`lastVerifiedAt`。
- `promo_rules` 與 `anti_ban_tips` 依 `；`／`;` 拆成清單項目（內容一字不改，只去除分隔符號與前後空白；腳本會檢查沒有遺漏任何文字）。`anti_ban_tips` 放進 `antiRemovalTips.guidance`，不會編造 `dos`／`donts`。
- `case_study` 轉為 `caseStudies[0]`：`summary_zh`／`summary_en`→`summary`，有 `url` 才寫入 `sourceUrl`，`isExample: false`，不產生 `title`／`takeaway`。
- `sampleData` 一律為 `false`；`tags` 由 `id`、`platform_type`、產品類型與地區自動產生（小寫、去重）。
- **刪除 `data/channels/` 中不在匯入清單內的 `.json` 檔**，讓目錄與 `channels.json` 完全一致。
- 冪等：重跑不會改動內容相同的檔案（輸出為 2 空格縮排、結尾換行）。

## 給自動排程任務（scheduled jobs）的規範

自動化腳本或 AI agent 可以定期新增／更新通路，請遵守以下規則：

- **一次只改一個檔案對應一個通路**，以 `slug` 作為唯一識別。新增時用新的檔名；更新時覆寫同名檔案。
- **不要改動既有的 `slug`**（會讓網址失效）。若真的需要更名，新增新檔並另外處理轉址。
- **重新驗證後更新 `lastVerifiedAt`**：確認通路仍存在、規則沒有變化（或已同步更新 `promoRules`／`antiRemovalTips`）後，把日期改為驗證當天（UTC，`YYYY-MM-DD`）。只有真的檢查過才更新日期。
- **真實資料請設定 `"sampleData": false`**；案例若有可查證的公開來源，設 `"isExample": false` 並附 `sourceUrl`。
- 輸出格式：UTF-8、2 空格縮排、結尾換行；陣列順序有意義（第一項最重要）。
- 寫檔時建議先寫暫存檔再 rename，避免網站建置時讀到寫到一半的檔案。
- 執行 `npm run validate:data`，**exit code 為 0 才能開 PR 或部署**；非 0 時報告會列出每個檔案的錯誤路徑（例如 `antiRemovalTips.dos.en: Too small`）。

## 驗證

```bash
npm run validate:data
```

會檢查：

- `data/channels/` 下至少有一個 `.json` 檔
- 每個檔案都是合法 JSON
- 每個檔案都通過 `ChannelSchema`（含網址協定、真實日期、陣列不重複、不允許未知欄位）
- 檔名等於 `<slug>.json`
- 所有 `slug` 不重複

任何錯誤都會以非 0 的 exit code 結束，適合放在 CI。

---

## English

**Layout.** One channel per file at `data/channels/<slug>.json`; the filename must equal `slug`. Only `*.json` files are read. The site loads and validates every file at build time, so an invalid file fails `npm run build`. Directory order is `real-customers` → `mixed` → `builders`, then `lastVerifiedAt` (newest first), then `slug`.

**Fields.** Localized text is `{ "zhHant", "en" }` (both required, non-empty); localized lists are `{ "zhHant": [], "en": [] }` (each with ≥ 1 item). Unknown keys are rejected. Key fields: `slug` (kebab-case, unique), `url` (http/https only), `platform`, `audienceType` (the core taxonomy: `real-customers` = potential buyers, `builders` = fellow developers/founders, `mixed` = both), `productTypes` (unique, ≥ 1), `localeRegion` (`both` also matches `zh-TW` and `global-en` filters), `pricing`, `promoFriendliness`, `summary`, `targetAudience`, `promoRules`, `antiRemovalTips` (at least one of free-form `guidance`, `dos`, `donts`; never synthesize dos/donts from free-form text), `caseStudies` (≥ 1; `summary` required, `title` / `takeaway` / http(s) `sourceUrl` optional, `isExample` defaults to `false` and should be `true` only for illustrative scenarios), `tags` (unique, ≥ 1), `lastVerifiedAt` (`YYYY-MM-DD`, must be a real date) and `sampleData`.

**Enums.** `platform`: `reddit`, `x`, `threads`, `fb-group`, `discord`, `directory`, `newsletter`, `forum`, `community` (maker communities such as Hacker News / Indie Hackers), `media` (long-form publishing platforms), `social` (personal-account social media). `productTypes`: `saas`, `mobile-app`, `ai-tool`, `b2b`, `devtool`, `consumer`, `content-creator`.

**Two ways to edit.** (A) Edit `data/channels/<slug>.json` directly, then run `npm run validate:data`. (B) Batch import / re-import a research export: `npm run import:data && npm run validate:data` (optionally `npm run import:data -- path/to/channels.json`). The importer validates the source and every converted channel before writing anything, maps fields verbatim (`promo_rules` / `anti_ban_tips` are split on `;` / `；` with a no-text-lost check; tips go to `antiRemovalTips.guidance`; `case_study` becomes `caseStudies[0]` with `isExample: false`), sets `sampleData: false`, derives tags, **deletes `data/channels/*.json` files not in the import set**, and is idempotent. Note that a re-import overwrites manual edits to imported channels.

**Automated jobs.** Write one file per channel keyed by `slug`; never rename an existing slug. Bump `lastVerifiedAt` (UTC date) only after actually re-checking the channel and syncing any rule changes. Set `sampleData: false` for real data and `isExample: false` + `sourceUrl` for verifiable case studies. Use UTF-8, 2-space indentation and a trailing newline; write to a temp file and rename. Only open a PR / deploy when `npm run validate:data` exits 0.

**Verify.** `npm run validate:data` checks that at least one file exists, each parses as JSON, passes `ChannelSchema`, matches `<slug>.json`, and that slugs are unique. It prints a per-file report and exits 1 on any error.
