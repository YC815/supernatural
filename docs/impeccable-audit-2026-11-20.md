# Impeccable 全站稽核 2026-11-20

基線：`docs/impeccable-baseline.json`。方法：6 個部件各一個唯讀子代理（impeccable audit 5 維度 + critique），主線逐條讀碼抽查 P0／P1。沒有 PRODUCT.md；`docs/DESIGN.md` 實為產品設計文件（與 `docs/design.md` 同檔，macOS 不分大小寫），不是視覺規格。

## 分數

| 部件 | 範圍 | mode | A11y | Perf | Theming | Resp | Integrity | 總分 |
|---|---|---|---|---|---|---|---|---|
| A 共用外殼 | layout、globals.css、site-nav、ui/* | Operate | 2 | 3 | 2 | 3 | 2 | 12 |
| B 首頁＋歷史 | `/`、`/history` | Read | 3 | 3 | 4 | 3 | 3 | 16 |
| C 提問與等待 | `/ask` | Experience | 2 | 3 | 3 | 3 | 3 | 14 |
| D 結果頁解讀 | `/divinations/[id]` reading/* | Read | 3 | 2 | 3 | 3 | 2 | 13 |
| E 結果頁盤面 | 10 套盤面元件 | Read | 2 | 3 | 3 | 2 | 2 | 12 |
| F 命盤檔案 | `/profiles*` | Operate | 3 | 3 | 3 | 3 | 3 | 15 |

P0：0 條。P1：13 條。P2：約 30 條。P3：約 15 條。

## 跨部件系統性問題

1. **字體系統是壞的**：`globals.css:10` `--font-sans: var(--font-sans)` 自我參照，Geist 白載（`layout.tsx:6-14`），全站落回瀏覽器預設；`font-serif` 也沒載中文襯線，原典引文與內文沒有字體分工。
2. **中文排版底線全站沒落實**：`layout.tsx:23` 有 `antialiased`；body 沒設行高（約 1.5）；主要解讀內容 `text-sm leading-7`（14px）。
3. **框包框是全站語法**：首頁、結果頁、命盤列表、提問選項、盤面都用 `rounded-xl border` 包內容再包 chip／表格（偵測器 nested-cards 3 處）。
4. **觸控目標不一致**：導覽與表單 h-11，但 `ui/button` 預設 h-8、sm h-7；列表動作、「換人看」、ProfileChip「換／取消」都偏小。
5. **文案混進開發者語言**：`.env.local`、`LLM_PROVIDER`、README、IANA、「讓 LLM 判斷」、原始錯誤字串直出。
6. **標題層級**：`/ask` 無 h1、`preview.tsx:25` h1→h3、首頁 SSR 無 h1；`<main>` 由 6 個元件各寫，寬度 max-w-xl／2xl／3xl 不齊。
7. **五行／吉凶色只靠顏色**：wood 155 vs good 158 幾乎同色；earth／metal／neutral 色相 78／95／80 難分。

## 需要使用者決定（今天沒影響）

- 深色模式：`.dark` token 完整，但全專案沒有任何機制套上 `.dark`，也沒 `prefers-color-scheme`。要啟用（跟系統）還是刪掉？
- 米白底＋靛紫主色（偵測器 cream-palette 每頁都報）：刻意的紙張感，還是要換？
- 首頁進來就自動跑 LLM 整合、命盤頁一次平行打 5 個 LLM：是費用與等待取捨，不是 bug。

## 各部件問題

### A 共用外殼
- [P1] 字體變數自我參照，Geist 沒生效｜globals.css:10、layout.tsx:6-14｜/impeccable typeset
- [P1] 沒有「跳到主內容」｜layout.tsx:25-28｜/impeccable harden
- [P1] token 只做了顏色；字級、行高無 token，body 行高約 1.5｜globals.css:148-156｜/impeccable typeset
- [P2] `antialiased` 讓中文細筆畫變糊｜layout.tsx:23｜/impeccable typeset
- [P2] `<main>` 與容器寬度散在 6 個元件｜divination-view.tsx:133、me-view.tsx:252、ask-flow.tsx:54、page-shell.tsx:17、history-list.tsx:112、divinations/[id]/page.tsx:11｜/impeccable layout
- [P2] 動畫 class 在 @layer 外，utility 蓋不過｜globals.css:46-52、99-103、145-153｜/impeccable polish
- [P2] `.geo-pop` 回彈 easing｜globals.css:190｜/impeccable animate
- [P2] ui/button 預設 h-8／h-7 低於 44px｜ui/button.tsx:23-31｜/impeccable adapt
- [P3] 導覽選中態只差 400→500 字重｜site-nav.tsx:34｜/impeccable clarify
- [P3] 全域 focus outline 半透明，米白底上對比低｜globals.css:149｜/impeccable harden
- [P3] title 無 template｜layout.tsx:16-19｜/impeccable polish

### B 首頁＋歷史
- [P1] 有命盤時「去問事」埋在長解析與 N 張摘要之後｜me-view.tsx:197｜/impeccable layout
- [P2] 卡片包卡片（偵測器確認）｜me-view.tsx:58 在 :165 內｜/impeccable layout
- [P2] 「換人看」h-7｜me-view.tsx:264｜/impeccable adapt
- [P2] 歷史時間含秒｜history-list.tsx:32-33｜/impeccable typeset
- [P2] 歷史錯誤態沒有重試｜history-list.tsx:128-132｜/impeccable harden
- [P2] 空狀態把術語清單丟給新用戶，「問事」降成小灰字｜me-view.tsx:224-229｜/impeccable clarify
- [P2] 歷史列看不出結論與術數｜history-list.tsx:56-59｜/impeccable layout
- [P3] 每列常駐刪除鈕，緊貼整列連結｜history-list.tsx:62-70｜/impeccable polish
- [P3] 空／載入狀態兩處各自手寫｜history-list.tsx:35、me-view.tsx:219｜/impeccable polish

### C 提問與等待
- [P1] 狀態切換焦點掉到 body｜ask-flow.tsx:55-77｜/impeccable harden
- [P1] 等待文字與 `role=status` 同時掛載，讀屏不播報｜waiting.tsx:55-57｜/impeccable harden
- [P1] 等待畫面無進度感，文字永遠同一句｜waiting.tsx:42-61、ask-flow.tsx:69｜/impeccable animate
- [P2] 無 h1，標題是 Label｜question-form.tsx:162｜/impeccable clarify
- [P2] 「開始」在三組選項上方，手機看不到選項｜question-form.tsx:178-207｜/impeccable layout
- [P2] 「自動＝讓 LLM 判斷」、原始錯誤字串直出｜question-form.tsx:183、api.ts:3-12｜/impeccable clarify
- [P2] ProfileChip「換／取消」約 16px 高｜question-form.tsx:127-134｜/impeccable adapt
- [P2] reduced-motion 下等待畫面完全靜止，像當掉｜waiting.tsx:21-36｜/impeccable harden
- [P2] 錯誤頁看不到剛問的問題｜ask-flow.tsx:15-34｜/impeccable clarify
- [P3] 無取消／AbortController｜ask-flow.tsx:36-44｜/impeccable harden
- [P3] 唯一的產品說明放在頁尾 text-xs｜ask-flow.tsx:63｜/impeccable typeset

### D 結果頁解讀
- [P1] 論點的 factIds 完全沒顯示；`factDomId`／`highlight` 沒人用｜integration-view.tsx:12-24、engine-section.tsx:40-46、fact-list.tsx:7-21｜/impeccable layout
- [P1] 31 套全攤開，無摺疊無目錄｜engine-section.tsx:49-71、divination-view.tsx:70-83｜/impeccable layout
- [P2] 解讀主文 14px、與小標同級｜engine-section.tsx:42、integration-view.tsx:42-45｜/impeccable typeset
- [P2] 英文原典 serif 長行超標（偵測器 line-length 3）｜fact-list.tsx:28｜/impeccable typeset
- [P2] 使用者看到 `.env.local`、`LLM_PROVIDER`｜llm-notice.tsx:8-12｜/impeccable clarify
- [P2] 框包框｜engine-section.tsx:57、integration-view.tsx:36-40｜/impeccable quieter
- [P2] 看事 15 套／命盤 16 套只靠 text-sm 灰字分組｜divination-view.tsx:56｜/impeccable layout
- [P2] 追問框夾在整合與 31 套之間，讀完要捲回頂｜divination-view.tsx:89-110｜/impeccable layout
- [P3] 追問內層捲動在手機與頁面捲動打架｜followup-chat.tsx:102｜/impeccable adapt

### E 結果頁盤面
- [P1] 紫微 10.4px 小字（化祿權科忌、命宮、身宮）｜ziwei-chart.tsx:18、21、57、59｜/impeccable typeset
- [P1] 西洋星盤 SVG 在手機宮號約 7px、逆行約 6px｜natal-chart.tsx:85、103、125｜/impeccable adapt
- [P1] 紫微 `min-w-[40rem]`，手機只看到約 55% 的盤｜ziwei-chart.tsx:109｜/impeccable adapt
- [P1] 十種盤三套視覺語言，同頁並列像不同產品｜iching／bazi／ziwei／natal／qian／tarot／name 各元件｜/impeccable layout
- [P2] 小號五行 chip（藏干、五行個數）對比 3.8–4.4:1（大字天干地支 text-2xl 已達大字 3:1，主線判定及格）｜bazi-chart.tsx:7-11、36-47｜/impeccable colorize
- [P2] 五行只靠顏色；土／金色相太近｜globals.css:83-87、bazi-chart.tsx:23-34｜/impeccable colorize
- [P2] ELEMENT_BAR／ELEMENT_TEXT 被 token class 蓋掉成死碼｜elements.ts:7-23、bazi-chart.tsx:132-141｜/impeccable polish
- [P2] 塔羅 aria-label 掛在無 role 的 div｜card-face.tsx:179-181｜/impeccable harden
- [P2] 大運橫捲列首貼邊（偵測器 edge-flush-cards）｜bazi-chart.tsx:187-193｜/impeccable polish
- [P2] 藏干角色只在 hover title｜bazi-chart.tsx:49｜/impeccable clarify
- [P2] 卜卦占星沒有星盤輪，只有表格｜horary-chart.tsx:175-191｜/impeccable layout
- [P3] `.fade-seq` 無 reduced-motion｜globals.css:186｜/impeccable harden
- [P3] 吉凶用 `includes('凶')` 判斷｜name-chart.tsx:4｜/impeccable harden

### F 命盤檔案
- [P2] 錯誤 `<p>` 無 aria-live；fieldset 沒掛 describedby（送出時焦點已移到第一個錯誤欄，主線降級）｜field.tsx:13-20、profile-form.tsx:51-55｜/impeccable harden
- [P2] 必填 `*` aria-hidden，input 無 aria-required｜field.tsx:52-55、86-91｜/impeccable harden
- [P2] 分頁未選字色 4.2:1（根源 ui/tabs）｜natal-view.tsx:41-46｜/impeccable polish
- [P2] 刪除鈕 4.2:1（根源 ui/button destructive）｜profile-list.tsx:56｜/impeccable polish
- [P2] h1→h3 跳級（偵測器確認）｜preview.tsx:25｜/impeccable harden
- [P2] 列表動作鈕約 32px｜profile-list.tsx:49-59｜/impeccable adapt
- [P2] 兩個姓名欄位令人困惑｜profile-form.tsx:72、124｜/impeccable clarify
- [P2] 時辰不詳的後果要勾了才看到｜date-time-fields.tsx:232-239｜/impeccable clarify
- [P2] 命盤頁五分頁等權，沒有跨術數總覽｜natal-view.tsx、natal-panel.tsx:52-62｜/impeccable layout
- [P3] 隱私文案重複兩處｜profile-editor.tsx:20-28、profile-form.tsx:153｜/impeccable distill
- [P3] 列表整卡 Link 與「看命盤」重複，刪除權重等同主動作｜profile-list.tsx:39-53｜/impeccable polish
- [P3] 刪除後焦點遺失｜profile-list.tsx:138｜/impeccable harden

## AI 感證據

1. 米白底＋靛紫主色、shadcn 預設圓角 0.875rem 沒客製｜globals.css:60、66、84
2. 框包框、每塊都是 `rounded-xl border`｜me-view.tsx:58/165、engine-section.tsx:57、integration-view.tsx:36-40、question-form.tsx:182、name-chart.tsx:9
3. 標題上方 tracking-widest 小標｜question-header.tsx:37、qian-result.tsx:14、iching-chart-view.tsx:22、horary-chart.tsx:168
4. 文案像系統訊息／開發者說明｜llm-notice.tsx:8-12、question-form.tsx:183、me-view.tsx:92-94
5. 字級字重差距小：大量 text-xs／sm 與 medium／semibold 互換，h2 與內文同大｜site-nav.tsx:34、natal-panel.tsx:17、bazi-chart.tsx:97-141

無 emoji 圖示。

## 做得好的

- 文案有人味（「這是你」「合起來講你是怎樣的人」「在幫你排盤，等我一下」），不是罐頭腔。
- 狀態齊全：骨架、錯誤、空、重試、刪除確認；reduced-motion 在 CSS 逐項替代而非一刀切。
- 表單：分格數字日期、即時預覽真太陽時、label／hint／error id 全對得上；表格有 caption／scope；易經變爻用幾何不只靠色。
- 總整合置頂、矛盾並列不抹平，呼應產品原則；自殺意念提示附台灣專線。

## 偵測器誤報

- 紫微宮格被判 nested-cards：是格線，不是卡片。
- 大運 edge-flush-cards：橫捲列慣例，只需補捲動提示。
- cream-palette：屬設計取向，列入「需要使用者決定」。
- 偵測器沒抓到的：字體自我參照、`.dark` 沒觸發、skip link、焦點遺失、live region、factIds 未顯示，全來自讀碼。
