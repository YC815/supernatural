# 盧恩符文（runes）解讀指南

## facts

三符文，位置固定 `past`／`present`／`future`，每個一條 fact：

- `runes.pos.<past|present|future>.rune.<runeId>`：該符文的《盎格魯-撒克遜符文詩》原文。`runeId` 為小寫拉丁名（例：`sowilo`、`ehwaz`、`nauthiz`、`thurisaz`、`laguz`、`mannaz`、`fehu`、`hagalaz`）。

- 字母表是 Elder Futhark 24 符文，意義取自 Old English Rune Poem（Dickins 1915 英譯），不是現代占卜書的牌義。
- `statement` 是古英語原詩（`/` 分隔詩行），不是現代英文；`translation` 為中譯（可能為 null，null 時改讀 `source` 裡的 Dickins 英譯）。
- `source` 內含：符文古英語名、字形、id、Dickins 英譯。實跑例：「Old English Rune Poem·Nyd（ᚾ nauthiz）；Dickins 英譯：Trouble is oppressive to the heart; yet often it proves a source of help and salvation…」。
- 古英語詩帶基督教語境（例：「the Lord」）。保留原意，不要改成現代靈性說法。
- 不採用逆位，`polarity` 一律 null：此盤沒有程式給的吉凶，吉凶要從詩句本身判斷，只依字面。

## chart

- `spread`：固定 `three`。
- `runes`：位置與符文 id，與 facts 一一對應，沒有額外斷語。
- 位置「過去／現在／未來」是通行三符文慣例，非原典；facts 沒有位置說明。

## 解讀方法

1. 每個符文讀一首短詩：詩多半是「一個事物＋它帶來的處境」（例：Nyd：困境壓心，但常成為幫助與得救）。先把意象翻成與使用者問題同類的處境。
2. 詩裡有轉折（例：「yet」之後）就兩層都講，轉折前後輕重照原句：Nyd 是先苦後助，Mann 是先樂後辜負，不要只挑一半。
3. 依 past → present → future 順序串成一條時間線，但只依各詩內容串；符文互相影響、對映的技法，facts 沒有，不做。
4. 三首方向不同就攤開寫，不抹平。
5. 實跑中同一符文可能出現在不同盤（例：`thurisaz`），每盤各自位置。
6. facts 不隨 `--topic` 改變。

## 常見錯誤

- 套用現代符文書意義（例：Fehu＝新開始）取代詩句 → 以 statement／Dickins 英譯為準。
- 因為是古詩就不翻中文 → 每首都要用白話講清楚。
- 補上「反轉符文」意義 → 此盤無逆位。
- 要求重抽 → 這次就是結果；要問新事才重新 `ask`。
