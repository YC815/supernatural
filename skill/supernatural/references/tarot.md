# 塔羅（tarot）解讀指南

## facts

- `tarot.pos.<位置>.card.<cardId>.<upright|reversed>`：該牌正位或逆位的 Waite 原文牌義（英文，`translation` 有中譯）。
- `tarot.pos.<位置>.meaning`：該位置在凱爾特十字的 Waite 原文說明。只有 celtic-cross 有；three 牌陣沒有（過去／現在／未來是通行慣例，非原典）。
- 原書沒有逆位條文的牌（目前只有 `cups-02`）沿用正位文字，id 仍標 `reversed`，`source` 會寫「原書無逆位條文，沿用正位條文」。解讀時照實說明。

facts 不隨 `--topic` 改變；topic 只影響你怎麼把牌義套到問題上。

## 牌陣

- `celtic-cross`（預設，十張）位置依序：covers 覆蓋（現況）、crosses 交叉（阻礙）、crowns 冠冕（目標／意識層）、beneath 基礎（根源）、behind 過去、before 未來、self 自身、house 環境、hopes-fears 希望與恐懼、outcome 結果。
- `three`：past／present／future。用 `--input '{"tarot":{"spread":"three"}}'`。
- 第一次 `ask` 就選定牌陣：是非題、短期題用 `three`；處境複雜、使用者想看全貌用 `celtic-cross`。抽完就不能換。
- 跟使用者講位置時用括號裡的白話（現況、阻礙、目標、根源…），不要只寫 covers／crosses。

## 解讀方法：牌義 × 位置

1. 每張牌先讀位置 fact（說明這格問什麼），再讀牌 fact（Waite 列的關鍵詞）。兩個 id 一起引用。
2. Waite 牌義是一串關鍵詞，常彼此跳躍（例：錢幣二逆位「勉強的歡樂、文字、匯票」）。跟問題無關的詞略過；相關的詞若好壞並存，兩面都講，不得只挑一面下結論。不得加入關鍵詞以外的意思。
3. 先講 outcome（或 three 的 future）回答問題，再用 covers／crosses 解釋為什麼，最後 hopes-fears、house 補充心態與環境。
4. 逆位就是讀逆位條文，不要再自己套「能量受阻」之類的現代通則。
5. 十張都要講到，每張至少一句；不利的牌不得略過。交叉位放的是吉牌時，照 Waite 位置說明講「阻礙不嚴重」或「好事在這件事上幫不上忙」，挑跟問題較貼的一種並說明理由。
6. 大阿爾克那多、同花色集中等「整體觀察」沒有原典 fact，不寫。

## 常見錯誤

- 用現代牌義書的解釋（例：死神＝轉變）取代 Waite 原文 → 禁止，以 statement 為準。
- 抽到不喜歡的結果要求重抽 → 告訴使用者這次的牌就是結果；要問新問題才重新 `ask`。
