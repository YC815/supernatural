# 數字命理（numerology）解讀指南

看人。畢達哥拉斯系統：只用出生日期，不用姓名、時辰、地點（沒有 failures 情形）。

## facts（固定 1 筆）

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `numerology.lifepath.<n>` | L. Dow Balliett《How to Attain Success Through the Strength of Vibration》（1905）·Numbers in Detail | 生命靈數 n（1–9，或 11、22） |

## 算法（chart 可驗證）

- 生命靈數：年月日全部數字相加（19900515 → 1+9+9+0+0+5+1+5＝30），再各位數相加到個位；**中途碰到 11 或 22 就停，保留為主數**。`steps` 是完整化簡鏈（例：[30,3]、[11]、[22]）。
- `birthday`：日的數字化簡。**沒有斷語**，不做判斷，不得拿來解讀。

## fact 欄位

- `statement` 是英文原文（有多段，用空行分隔），`translation` 為中文白話，可能為 null；null 時自己讀英文原文。書中把數字當性格與人生課題寫，用詞偏宗教（例：3 寫「治病、祝福世界」「Christ principle」）。
- `polarity` 為 null。原書是對 11、22 與 1–9 各自陳述，沒有吉凶詞等級。不要說「某數字比較好」。
- 原文的 OCR 痕跡（例：`ii` 代表 11）是掃描錯誤，翻譯時按語意修正。

## chart 欄位

- `date`、`steps`、`lifePath`、`birthday`：說明數字怎麼來。`lifePath` 一定對應 fact 的 `<n>`。

## 解讀順序

1. 先講數字怎麼來（一句即可，例：生日各位數加起來 30，再加成 3）。
2. 把原文的特質翻成個性、人際、工作態度。原文有宗教色彩的句子，改成生活場景（「要幫助人、療癒他人」→ 適合照顧、教導類角色），不要照搬教義。
3. 原文沒寫的面向（財運、健康、近年運勢）略過。
4. 11、22 是主數：原文獨立成段，照該段讀，不要說「其實是 2／4」。

## failures

日期是唯一輸入；`--time unknown`、沒填姓名都照常出 facts。

## 常見錯誤

- id 寫成 `numerology.lifePath.3` → 錯，全小寫 `lifepath`。
- 對 `birthday` 或姓名數下斷語 → 這套沒有。
- 範例（1990-05-15）：`numerology.lifepath.3`，Balliett 把 3 寫成三位一體的外在表現、使命是治療與祝福他人 → 個性偏愛照顧、表達。
