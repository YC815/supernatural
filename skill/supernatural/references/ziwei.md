# 紫微斗數（ziwei）解讀指南

流派：iztro 通行版十干四化、正月初一換年、閏月以十五日為界；空宮借對宮主星。原典《紫微斗數全書·諸星問答論》。看人，需出生時辰。

## facts

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `ziwei.palace.<宮名>.star.<星名>` | 諸星問答論該主星「答曰」第一段（文言，source 尾端為星名） | 該宮有主星時，每顆主星一筆 |
| `ziwei.palace.<宮名>.borrowed.<星名>` | 同上 | 該宮無主星（空宮），改取對宮主星，每顆一筆 |

- 宮名固定取兩個：`命宮`，加上 `--topic` 對應宮：感情→`夫妻`、事業→`官祿`、財運→`財帛`、健康→`疾厄`、學業→`官祿`、其他→`命宮`（只一個宮）。
- 只收十四主星。輔星、煞星、雜曜沒有原文，不產生 fact。
- 只有「主星為空」才算空宮；宮內只有輔星仍算空宮，改借對宮。
- 範例（事業）：`ziwei.palace.命宮.star.天機`、`ziwei.palace.官祿.star.巨門`。空宮例：`ziwei.palace.命宮.borrowed.武曲`。

## 原文怎麼讀

- statement 是文言，translation 是 LLM 白話（可能是 null，null 就自己讀原文）。引用以原文意思為準。
- 原文只有「吉凶等級」的語氣詞：「為福／為吉／為凶／宜…／忌…」。polarity 一律 null，不要自己加吉凶分數。
- 原文常寫「女命遇之…」「男命…」：以 `input` 的性別為準，只引用對應性別那句。
- `borrowed` 要告訴使用者：這個宮本身沒有主星，斷語借對宮的星來讀，力道比本宮有星弱。

## chart 欄位

- `palaces[]`：12 宮，順序固定從寅宮起；每宮 `name`、`stem`、`branch`、`isBody`（是否身宮）、`majorStars`／`minorStars`（含 `brightness` 廟旺利平陷、`mutagen` 祿權科忌）、`decadal.from/to`（大限虛歲）。
- `soulBranch`、`bodyBranch`、`fiveElementsClass`（五行局）、`lunarDate`、`chineseDate`。
- `currentDecadal`：現在所在大限落在哪個宮；`yearly`：流年干支、流年命宮落在哪個宮、虛歲。`asOf` 是計算當日。
- 亮度、四化、輔星、大限、流年：**沒有斷語，不做判斷**。只能用來描述（例：「天機在命宮，亮度為廟」）並掛回 fact id；不得推論吉凶。

## 解讀順序

1. 命宮 facts：講個性與處事。
2. 對應 topic 的宮 facts：感情→夫妻、事業／學業→官祿、財運→財帛、健康→疾厄。
3. 若 `borrowed`，先說明借星。
4. 大運／流年：只陳述 `currentDecadal`、`yearly` 的宮位與年齡範圍，明說「這套程式還沒有大限流年斷語，不做吉凶判斷」。

## failures

- 時辰不詳（`--time unknown`）：整套不排，`failures` 出現 `{"engine":"ziwei","error":"時辰不詳，不排紫微斗數"}`。照實告訴使用者「紫微必須知道出生時辰，這次沒算」，不要用中午或猜時辰補。

## 常見錯誤

- 把 `ziwei.palace.命宮.star.X` 寫成 `ziwei.palace.命宮.borrowed.X`（要看輸出實際是哪個）。
- 引用四化／亮度當吉凶（例：「化忌所以不好」）→ 禁止，沒有斷語。
- 把 `--topic 其他` 當成有第二個宮；其他只有命宮。
