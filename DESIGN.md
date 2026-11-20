# Design：石刻星圖

世界：蘇州石刻天文圖。深色石面、骨白刻線、一個銅金色。三十一套術數是同一張天上的星，答案是把其中幾顆連起來的那條線。

這份是派工規格。class 寫到能照抄的程度；token 只能從 `src/app/globals.css` 取，元件裡不准寫 hex 或 oklch。

## 色彩

策略：Restrained。中性色帶石藍色調，只有一個強調色（銅金）。顏色要負責具體的工作：金色＝被答案引用、目前位置、可互動的焦點。不准用來裝飾。

| token | 深色（預設情境） | 淺色（星圖印本） | 用途 |
|---|---|---|---|
| `background` | `#0D1522` | `#EEF1F4` | 頁面底 |
| `card` | `#142033` | `#F7F8FA` | 石板：盤面、對照區塊 |
| `muted` | `#1A2840` | `#E2E7EC` | 次層底、hover |
| `foreground` | `#E4E8EE` | `#141C28` | 內文、刻線 |
| `muted-foreground` | `#9AA8BC` | `#4A5568` | 說明、出處、時間 |
| `border` | `#2A3A52` | `#C5CED9` | 分隔線、星圖軌道 |
| `primary` | `#D4B062` | `#7A5A1C` | 銅金：引用、目前頁、主要動作 |
| `primary-foreground` | `#0D1522` | `#F7F8FA` | 金底上的字 |
| `engrave` | `#5C6F8A` | `#7C8A9E` | 星圖連線、卦爻底線這類非文字刻線 |
| `destructive` | `#F08A7E` | `#B3261E` | 錯誤 |

- 五行（wood fire earth metal water）、good／bad／neutral 照舊保留，只用在傳統本來就要上色的盤面（八字五行、吉凶標記）。
- 深淺色跟隨系統（`prefers-color-scheme`）。

## 字體

- 標題：`font-serif` = Chiron Sung HK（next/font，`preload: false`），字重 600。只用在 h1–h3、卦名、原典引文。
- 內文與 UI：`font-sans` = Geist（拉丁與數字）→ PingFang TC → Noto Sans TC → Microsoft JhengHei。
- 數字：表格、日期、度數一律加 `tabular-nums`。
- 不加 `antialiased`。

字級階梯（行動 → `sm:` 以上）：

| 角色 | class |
|---|---|
| h1 頁面主題／答案結論 | `font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]` |
| h2 區段 | `font-serif text-2xl sm:text-3xl font-semibold leading-[1.4]` |
| h3 單套術數名 | `font-serif text-xl font-semibold` |
| 長文（解讀、論點） | `.reading`（18px／1.85／0.03em／max 36em） |
| UI 文字、表單 | `text-base` |
| 出處、時間、圖例 | `text-sm text-muted-foreground`（下限 14px） |
| 盤面內小標 | `text-[13px]`，只准出現在 SVG 盤面與盤面格子內 |

- 禁止 `text-xs`（盤面格子除外）。
- 多行文字禁止 `leading-tight` 和 `leading-snug`。
- 標題上方不放小標（eyebrow）。

## 版面

- 外框寬度：結果頁、命盤頁用 `max-w-5xl`；表單、提問、歷史用 `max-w-2xl`。左右 padding `px-4 sm:px-8`。
- 區段之間 `gap-16`（行動版 `gap-12`）。標題上方的空間要大於下方：區段內用 `gap-5`。
- 容器只有一種：石板 = `rounded-sm bg-card`，必要時加 `border border-border`。石板裡面不准再套石板，清單改用 `divide-y divide-border`。
- 禁止 `shadow-*`。靠底色與 1px 線分層。
- 圓角：`--radius: 0.25rem`。膠囊（`rounded-full`）只准用在引用標籤。

## 簽名元件：星圖 `StarChart`

位置：結果頁的第一屏。桌面版放在答案左側（`lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]`），行動版放在答案下方。

資料：只用既有資料，不准推論吉凶。
- 外圈：看事術數。內圈：命盤術數（`engineMeta(engine).group` 或既有分組）。
- 實心金星（r=7）：被 `integration.answer` 引用。
- 空心骨白星（r=7, stroke 1.5）：只出現在 `consensus` 或 `conflicts`。
- 小點（r=3.5, `engrave`）：本次有排、沒被引用。
- 失敗的 engine 不畫。
- 中心點到每顆實心星畫一條 `engrave` 細線（1px）。

畫法：
- SVG `viewBox="0 0 560 560"`。軌道是 `border` 色的圓，外圈 r=200（虛線 `2 6`），內圈 r=110。
- 標籤 15px，`fill` 用 foreground／muted-foreground。行動版（`< sm`）隱藏標籤，改成星圖下方一行圖例，列出被引用的幾套。
- 互動：每顆星都是 `<a href="#engine-<id>">`，帶 `aria-label="<術數名>，被答案引用"`（或「出現在對照」「沒有被引用」）。點下去走的流程跟點引用一樣：展開、捲動、聚焦。focus 時顯示 `primary` 的 2px 圓環。
- SVG 加 `role="group"` 與 `aria-labelledby` 指向圖說；圖說用一句話寫出數字（「31 套裡，答案引用了 6 套」）。

## 元件語法

- **引用標籤**：`inline-flex items-center rounded-full border border-primary/45 px-2.5 text-sm text-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring align-[0.15em] ml-1.5`，內容只放術數名，不放數字上標。保留現有的 aria-label 與行為。
- **按鈕**：primary = 金底石字；outline = `border-border` 透明底；ghost 照舊。所有尺寸保留 `pointer-coarse:min-h-11`。
- **導覽**：站名用 `font-serif tracking-[0.1em] text-lg`。目前頁的連結 = `text-foreground` 加 `border-b-2 border-primary`，不加底色塊。其他連結 = `text-muted-foreground hover:text-foreground`。
- **對照（conflicts）**：每組一塊石板，上方放一個 320×40 的雙星小圖（兩顆同樣式空心星，中間虛線，`aria-hidden`），下方用 `<dl>` 逐方列「術數：主張」。兩方視覺上必須對等，不准用顏色暗示誰對。
- **卦爻、盤面**：刻線風格。陽爻是實線，陰爻是兩段，顏色用 `foreground`；動爻用 `primary`，外圍再加一圈 `ring-1 ring-primary/50 ring-offset-4 ring-offset-background`。格線用 `border`。除了五行與吉凶標記，盤面裡不准出現其他顏色。
- **原典引文**：`<blockquote>`，原文用 `font-serif text-2xl tracking-[0.08em]`，出處另起一行 `text-sm text-muted-foreground`。不加左側色條。
- **收合的術數區段**：`divide-y` 列表中的一列。標頭 = h3 術數名＋一句 verdict（`.reading text-muted-foreground`），右側 chevron。
- **空狀態、錯誤**：一句話說明現況，再接一個動作按鈕。不用插圖，不用 emoji。

## 瀏覽器表面

`::selection` 用 `primary/30` 底；`caret-color: var(--primary)`；`scrollbar-color: var(--border) transparent`；focus ring 是 `ring` 色（金），2px。

## 動態

整站只有一個主要時刻：星圖第一次出現時，連線從中心往外畫（`stroke-dashoffset`，600ms，`cubic-bezier(0.16,1,0.3,1)`），星點在線畫到時淡入。內容預設是可見的，動畫只負責「畫上去」。`prefers-reduced-motion` 時直接顯示，不播動畫。起卦、翻牌等既有動畫保留。

## 禁止清單

- 米白或奶油底；靛紫、紫色主色（hue 260–300 且彩度 > 0.08）。舊的 `oklch(... 280)` 全部移除。
- 字沒有層級：h1、h2、內文不准同一個字族、同一個字重。
- 盤面各自一套視覺語言：所有盤面共用上面的刻線語法與 token。
- `shadow-*`、glow（零偏移的彩色 box-shadow）、漸層字、玻璃擬態。
- 一側色條（`border-l-*`、`border-r-*` 搭配底色或圓角）。
- emoji 和 Unicode 符號當圖示用，要用 lucide。
- 標題上方的小標、01／02 區段編號。
- 霓虹色、發光星星。星星是刻上去的，不是在發光。
