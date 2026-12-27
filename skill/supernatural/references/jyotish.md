# 吠陀占星（jyotish）解讀指南

流派：恆星黃道、Lahiri 歲差、整宮制、平均交點、Vimshottari 大運。斷語全取自 Varāhamihira《Brihat Jataka》（Iyer 英譯 1885）。

## facts（見 chart 而定，約 5–9 筆）

`<星>` 為七曜：Sun Moon Mars Mercury Jupiter Venus Saturn。`<座>` 為英文星座名（Aries…Pisces）。

| id | 原典 | 選法 |
|---|---|---|
| `jyotish.nakshatra.Moon.<星宿>` | Chap. XVI | 月亮所在星宿（如 `UttaraAshadha`、`Ardra`）。恆有 |
| `jyotish.graha.Moon.sign.<座>` | Chap. XVII | 月亮所在星座。恆有 |
| `jyotish.lagna.<座>` | Chap. XVII（依 XVIII st. 20 套用於上升） | 上升星座。僅時辰已知 |
| `jyotish.graha.<星>.house.<1-12>` | Chap. XX | 見下「主題宮」。僅時辰已知 |
| `jyotish.graha.<星>.sign.<座>` | Chap. XVIII（月亮為 XVII） | 同上，另含主題主宰星 |
| `jyotish.dasha.maha.<九曜>` | Chap. VIII st. 12–18 | 目前所在大運主星 |
| `jyotish.dasha.antar.<九曜>` | 同上 | 目前小運主星；與大運同星時不產生 |

選法（隨 `--topic` 變）：
- 主題宮：感情 7、事業 10、財運 2、健康 6、學業 5、其他 1。宮內有七曜 → 每顆各出 house＋sign 兩筆；宮內無七曜 → 改取該宮主星。
- 主題主宰星（karaka，恆出 sign；時辰已知才出 house）：感情金、事業日、財運木、健康火、學業木、其他日。
- 同 id 只出一次，所以主宰星與宮內星重疊時筆數會少。

## 讀法

- `statement` 是英文，`translation`（LLM 中譯）通常有；`dasha` 的羅睺／計都那筆 `translation` 為 `null`，自己讀英文。
- 大運斷語一筆內同時含「benefic dasa」與「malefic dasa」兩段。只有 `polarity` 為 `吉`／`凶` 才可擇一段講（大運主星入旺→吉、落陷→凶，依 Brihat Jataka VIII.5）；`polarity` 為 `null` 時兩段並陳，說明吉凶看該星在盤中的狀況，不得自行擇一。
- 羅睺、計都沒有原文：`source` 會註明改取其定主星的大運斷語。要跟使用者講「這段是借土星（等）的斷語」。
- `jyotish.lagna.<座>` 的原文寫「Moon in sign X」，實際是套用於上升，只當上升解。
- `house.<n>` 的 statement 可能含同章其他宮或其他星的句子（例：Venus house 一筆夾 Jupiter 十二宮句），只取與該宮、該星相關的句子。
- 大運的「目前」依執行當下日期，不同日期跑結果不同。

## chart 欄位

- `lagna`、`grahas.<九曜>`（`sign`、`degree`、`nakshatra`、`house`、`dignity`、`retrograde`、`vargottama`）、`houses`、`dasha`（`mahadashas` 含各小運起訖、`current`）、`ayanamsa`。
- 只用來指出「哪顆星在第幾宮、哪個星座」，讓 fact 講得具體。`dignity`（exalted／own 等）、`vargottama`、D9、逆行、羅睺計都落宮：**沒有斷語，不做判斷**。
- 沒有 fact 的面向（婚姻細節、yoga、流年、行運、合盤）一律不談。

## 時辰不詳（`--time unknown`，`chart.timeKnown: false`）

- `lagna`、`houses`、各星 `house` 為 null；不產生 lagna、house 兩類 fact。剩下：月亮星宿、月亮座、主宰星 sign、大運。
- 告訴使用者：上升與宮位算不出來，所以沒有「事業宮」「感情宮」的斷語。
- 不會進 failures；沒填姓名也不影響。

## 範例（1990-05-15 08:30 台北，事業）

`jyotish.graha.Venus.sign.Pisces`：金星落雙魚（Chap. XVIII st. 16）原文「will become rich」。引用時掛這個 id；金星在 chart 為第 10 宮，另有 `jyotish.graha.Venus.house.10`。`jyotish.dasha.antar.Venus` 的 `polarity` 為 `吉`（金星入旺於雙魚），可講吉的那段。

## 常見錯誤

- id 的星名、星座名用英文且首字大寫（`Sun`、`Sagittarius`、`UttaraAshadha`）；寫成中文或小寫會驗證失敗。
- 把大運兩段（benefic／malefic）都當成「會發生」。
- 從 chart 自己判斷吉星凶星、yoga、dosha、流年。
