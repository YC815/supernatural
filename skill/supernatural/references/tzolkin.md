# 卓爾金曆（tzolkin）解讀指南

流派：傳統 Tzolk'in 260 日曆，GMT 對應常數 584283，尤卡坦日名；**不是 Dreamspell**（使用者若問「銀河印記」「Dreamspell Kin」，說明這套算的不一樣）。只看當地民用生日日期。

## facts（固定兩筆）

| id | 內容 | 選法 |
|---|---|---|
| `tzolkin.sign.<日名id>` | 日名、中文音譯、詞義＋性格白話 | 20 日名之一，id 為小寫 ASCII：`imix ik akbal kan chikchan kimi manik lamat muluk ok chuwen eb ben ix men kib kaban etznab kawak ajaw`（無撇號） |
| `tzolkin.tone.<1-13>` | 調性名（尤卡坦數詞）＋階段意涵 | 13 調性之一 |

- 兩筆的性格與調性意涵是現代通行說法、LLM 白話整理，**不是古典原典斷語**；`source` 已寫明。引用時別說「馬雅古籍說」。只有日名與數詞來自 Landa《Relación》（約 1566）。
- `statement` 已是繁中，`translation` 為 `null`。
- `polarity` 為 `null`，沒有吉凶。facts 不隨 `--topic` 改變。

## chart 欄位

- `label`（例 `3 K'an`，調性＋日名）、`kin`（1–260，1 Imix 為 Kin 1）、`tone`、`sign`、`date`、`jdn`、`longCountDays`。
- 用 `label` 與 `kin` 當「你是 Kin 224：3 K'an」的具體標示。
- 沒有斷語、不做判斷：Kin 數字本身、哈布曆（Haab）、守護日名、反向／類同日名、波符（wavespell）、城堡。程式沒算這些，不得補。

## 解讀順序

1. 日名（`tzolkin.sign`）：核心性格，一段。
2. 調性（`tzolkin.tone`）：這個性格以什麼節奏、階段展現，一段。
3. 兩者合讀要保守：只是「用調性的方式表現日名的性格」，不要編出兩者組合的新斷語。
4. 感情、錢、健康、近年運勢：沒有對應 fact，略過；topic 不改變選文。

## 時辰、姓名

- 不看時辰：`--time unknown` 結果與有時辰完全相同，不需要提醒不準。
- 沒填姓名、地點不影響結果。無 failures 情境；日期不存在才會報錯，照實轉告。

## 範例（1990-05-15）

`tzolkin.sign.kan`＋`tzolkin.tone.3`：chart `label` 為 `3 K'an`，Kin 224。K'an（成熟的種子）：重視累積、耐得住等待；調性 3（Ox）：動起來、愛行動與表達。講成：「像種子，慢慢長，但這個人愛動、愛互動，不會悶著不出聲。」

## 常見錯誤

- id 日名寫成 `k'an`、`Kan`：正確是 `tzolkin.sign.kan`；調性 id 是數字不是 `Kan`（那是調性 4 的名字）。
- 把 Dreamspell 的說法（銀河音調、色彩家族）混進來。
