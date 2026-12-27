# 雷諾曼（lenormand）解讀指南

## facts

五張一線，由左至右 `pos1`–`pos5`，每張一條 fact：

- `lenormand.pos.<pos1-pos5>.card.<cardId>`：該牌的傳統關鍵詞。`cardId` 是小寫英文牌名（例：`letter`、`fox`、`whip`、`garden`、`ship`、`clouds`、`mountain`）。

- 沒有位置說明 fact。位置只有先後順序（左到右）；不要賦予「過去／現在／未來」之類的意義，除非使用者問題本身有時間先後可對上，且你明說這是順序讀法。
- `statement` 是英文關鍵詞，`translation` 為中譯（可能為 null，null 時自己讀英文）。
- 牌義不是 1846 說明書原文，是 LLM 依傳統整理的關鍵詞（`source` 會寫「傳統關鍵詞，非 1846 原文」）。引用時照實說是傳統關鍵詞，不說是原典。
- 無逆位。

## 吉凶（polarity）

- 吉、平、凶是這張牌的傳統等級，來自 fact 的 `polarity`。
- `man`、`woman` 兩張 `polarity` 為 null，代表當事人，傳統上依鄰牌而定。此盤沒有鄰牌組合斷語；只講「這張牌指向所問的那個男性／女性」，不判吉凶。

實跑範例：`lenormand.pos.pos3.card.whip`，polarity 凶，「Quarrels, repeated conflict and sharp words; also discipline and vigor…」。

## chart

- `spread`：固定 `line5`。
- `cards`：位置與牌 id，與 facts 一一對應，沒有額外斷語。

## 解讀方法

1. 逐張讀 fact：先講 polarity，再挑與使用者問題同類的關鍵詞（statement 常用分號帶兩層意思，例：「Quarrels…；also discipline and vigor」，兩層都是原句，選與問題相關那層，另一層可帶過）。
2. 由左至右把五張串成一個故事線。串連只用各牌 fact 的內容；鄰牌互相修飾、牌對、九宮格等 Lenormand 技法，facts 沒有，不做。
3. 吉凶比數可以講（例：五張中有兩凶一吉），但必須列出所指的 fact id，且不得把數量當成機率。
4. 五張互相矛盾時（例：疑慮 `clouds` 與平靜 `lily`）攤開寫，不要抹平。
5. facts 不隨 `--topic` 改變；topic 只影響你選哪個關鍵詞。

## 常見錯誤

- 把 `Woman`／`Man` 當成使用者本人的性別 → 傳統上指所問之人，不能代入。
- 補上牌義書的其他意思（例：Fox 還能指職場）→ 關鍵詞以外不寫。
- 要求換牌 → 這次就是結果；要問新事才重新 `ask`。
