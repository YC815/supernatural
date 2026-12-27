# 凱爾特樹曆（celtictree）解讀指南

看人。只看出生的**公曆日期**，時辰、出生地、性別都不影響；`--time unknown` 不會進 failures，也沒有 `approximate`。

## facts（固定 1 筆）

| id 樣式 | 內容 | 選法 |
|---|---|---|
| `celtictree.tree.<樹月id>` | 該樹月的象徵意涵 | 出生日落在哪個樹月 |

樹月 id（小寫）：birch、rowan、ash、alder、willow、hawthorn、oak、holly、hazel、vine、ivy、reed、elder、yule。
日期區間（程式固定）：十三個樹月各 28 天，樺樹月 12/24–1/20 起算；12/23 單日是無樹日 `yule`；2/29 歸梣樹月 `ash`。

## fact 欄位

- `statement` 是繁中，`translation` 為 null（不需要）。`statement` 是 LLM 白話整理的民間象徵，**不是**古典原典，也不是 Graves 原文；`source` 已明寫這點。向使用者說明時，必須講「這是現代民間流傳的樹曆，不是古代凱爾特的曆法」。
- `polarity` 為 null：沒有吉凶，不判吉凶。
- `yule` 的 `source` 沒有樹名（為「無樹日」），statement 只講年與年之間的空檔與重生，沒有性格描述，不得補性格。

## chart 欄位

- `date`、`monthId`、`month`（樹名、歐甘字母、區間）、`dayInMonth`（樹月內第幾天，1–28；閏年梣樹月 1–29）：只用來說明「你出生在某樹月第幾天」。沒有斷語，不做判斷；不要因為 `dayInMonth` 大小推論早晚期特質。

## 解讀方法

1. 先講一句：這套把一年分成 13 個樹月，你生在哪一棵。
2. 把 statement 的象徵翻成個性（例：「性格熱烈、重情，也帶點矛盾與克制」→ 感情上投入快、又會自己踩煞車）。statement 沒講的面向（工作、財運、健康）略過。
3. 只有一筆 fact，段落要短，不拉長補充；建議與其他套（bazi 等）並讀時以其他套為主，不要用這套去推翻別套。

## failures

沒有 failures 的常態情況：同一天出生一定得到同一筆 fact，與 `--topic` 無關。

只有日期格式錯、日期不存在才會失敗；`--time unknown`、沒填姓名、沒填地點都能算。

## 常見錯誤

- 把 Graves 的《白色女神》或德魯伊傳說當依據 → facts 沒有。
- 說「古凱爾特人這樣算命」→ 錯，這是 1948 年後的現代構作。
- 對 1/1 出生者說「新年第一天所以…」之類自行推論 → 禁止。
- 範例（1990-05-15）：`celtictree.tree.hawthorn`，山楂月，`dayInMonth` 3。
