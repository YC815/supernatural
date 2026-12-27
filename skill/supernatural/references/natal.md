# 西洋占星本命盤（natal）解讀指南

流派：回歸黃道、Regiomontanus 分宮、古典七星＋北交點、Lilly moiety 容許度。原典 William Lilly《Christian Astrology》(1659)。看人。

## facts

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `natal.house.<n>` | Book I Chap. VII 該宮宮義（英文） | `--topic` 對應宮：感情7、事業10、財運2、健康6、學業9、其他1 |
| `natal.house.<n>.planet.<行星>` | 該星 Book I 各章 [Nature] 段 | 落在該宮內的古典七星，每顆一筆 |
| `natal.house.<n>.ruler.<行星>` | 同上 | 該宮宮頭星座的守護星；若已在上面出現過則略 |
| `natal.luminary.<Sun\|Moon>` | 同上 | 太陽、月亮若尚未出現過才補 |

- 行星拼法：`Sun Moon Mercury Venus Mars Jupiter Saturn`。北交點沒有 fact。
- 宮義與行星 fact 只在時辰已知才產生；時辰不詳時只有 `natal.luminary.Sun`、`natal.luminary.Moon` 兩筆。
- 範例（事業）：`natal.house.10`、`natal.house.10.planet.Venus`、`natal.house.10.ruler.Mars`、`natal.luminary.Sun`、`natal.luminary.Moon`。
- 同一顆星只出現一次：若日月是宮內星或宮主，不會再有 `natal.luminary.*`。

## 原文怎麼讀

- statement 是 1659 年英文，translation 是 LLM 白話，可能是 null；null 就自己讀英文。
- 行星段講的是該星的本質（冷熱乾濕、吉凶、主事），不是這張盤的具體預言。要講成「這顆星代表的特質，落在這個宮的領域」。
- 吉凶用語：Fortune（Jupiter「大吉」、Venus「小吉」）、Infortune（Saturn「大凶」、Mars「小凶」）。polarity 一律 null，輕重只依原文用語，不自己加分。
- 範例：`natal.house.10.planet.Venus` 原文 "the lesser Fortune, author of Mirth and Jolity" → 金星屬小吉星、帶歡樂，落在十宮（事業）。

## chart 欄位

- `asc`、`mc`、`cusps`（12 宮頭黃經）、`houseSystem`：時辰不詳為 null。
- `bodies.<星>`：`sign`、`degree`、`retrograde`、`house`（時辰不詳為 null）、`dignity`（domicile/exaltation/detriment/fall）。
- `aspects[]`：兩星相位 `type`、`orb`、`applying`。
- 星座、尊貴、逆行、相位：**沒有斷語，不做判斷**。只能用來說明 fact 的位置（例：金星在金牛 23°、十一宮），不能自己判「得力」「受剋」。

## 解讀順序

1. 對應 topic 的宮義 → 宮內星 → 宮主星。
2. 太陽、月亮（若有）：講核心個性與情緒。
3. 十宮以外的 topic 同理；`其他` 看一宮，講整體氣質。

## failures

- 本 engine 不因時辰不詳失敗。時辰不詳：`asc`、`cusps` 為 null、宮位 facts 全缺，要告訴使用者「沒有上升與宮位，只能看太陽月亮」。

## 常見錯誤

- id 的行星名首字大寫（`Sun`、`Moon`）；id 內沒有 topic。
- 時辰不詳還講上升星座或宮位 → 禁止。
- 引用 `considerations`／`dignity` 當斷語 → 禁止。
