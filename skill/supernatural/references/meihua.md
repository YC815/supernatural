# 梅花易數（meihua）解讀指南

流派：年月日時起卦（農曆、年取地支、先天八卦數），動爻所在三爻卦為用、另一個為體。時間取提問當下，不能指定。

## facts（共 5 條，固定）

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `meihua.tiyong.primary.<關係>` | 梅花易數·體用總訣 | 體卦 vs 本卦的用卦 |
| `meihua.tiyong.mutual-upper.<關係>` | 同上 | 體卦 vs 互卦上卦 |
| `meihua.tiyong.mutual-lower.<關係>` | 同上 | 體卦 vs 互卦下卦 |
| `meihua.tiyong.changed.<關係>` | 同上 | 體卦 vs 變卦中由用卦變出的那個三爻卦 |
| `meihua.hex.<卦名>.yao.<1-6>` | 周易·<卦名>卦·爻辭（polarity null） | 本卦的動爻爻辭 |

- `<關係>` 五選一，用字固定：`比和`｜`體生用`｜`體剋用`｜`用生體`｜`用剋體`（id 用「剋」，原文 statement 用「克」）。
- 輕重：`比和`、`用生體`、`體剋用` 為吉；`體生用`、`用剋體` 為凶。原典只有吉凶，沒有平。
- facts 不隨 `--topic` 改變，同一時刻問任何主題 facts 都一樣。
- 例（實跑）：`meihua.tiyong.primary.體剋用`＝「體克用，諸事吉」，吉；`meihua.hex.小畜.yao.5`＝「有孚攣如，富以其鄰」，null。

## chart

- `upper`、`lower`：上下卦。`moving`：動爻 1–6。`primary`、`mutual`、`changed`：本、互、變卦名。`ti`、`yong`：體、用卦。`relations`：四組體用關係，與前四條 facts 一一對應。`numbers`、`lunar`：起卦用數與農曆日期，只是紀錄。
- 互卦、變卦的卦名、卦辭、爻辭沒有 fact，不做判斷。

## 解讀順序

1. 先看 `primary` 那條：體用關係是主論，說明事情本身與自己的關係。
2. 再看 `mutual-upper`、`mutual-lower`：過程中的助力或阻力（原典未分上下的意義，兩條並講，不自己分配意義）。
3. 最後看 `changed`：結果走向。原典是整體吉凶斷語，不要編時間點。
4. 動爻爻辭是場景＋斷語，翻成與使用者問題同類的處境；它的 polarity 是 null，不用來定吉凶，只補充情境。
5. 四條體用關係的吉凶不一致（例：本卦吉、變卦凶）就攤開講「過程與結果不同」。

## 常見錯誤

- 自己推體用旺衰、季節、方位、外應 → 禁止，facts 沒有。
- 把 `體生用` 說成好事：原文是「有耗失之患」，標凶。
- 互卦兩條 `mutual-upper`、`mutual-lower` 的關係可能相同，兩條仍各自引用。
- 把爻辭當結論：爻辭只補充，吉凶以體用 facts 為主。
- `translation` 可能為 null，那就直接讀 `statement`。

## failures

- 實跑無 failures 情況。若出現，照實告知使用者梅花沒算出來與原因。
- 沒有隨機性，同一分鐘重跑結果相同；`--seed` 對這套無效。
