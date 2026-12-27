# 迦勒底數字學（chaldean）解讀指南

看人。Cheiro《Cheiro's Book of Numbers》（1926）。字母數值表 A–Z 對 1–8（無 9）。`statement` 為英文原文，`translation` 為 null，自己讀原文再翻。

## facts

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `chaldean.birth.single.<1-9>` | 單數·（生日數） | 日期的「日」化簡到個位 |
| `chaldean.birth.compound.<10-52>` | 複合數·（生日複合數） | 日 ≥10 才有；日 1–9 沒有這筆 |
| `chaldean.name.compound.<10-52>` | 複合數·（姓名複合數） | 姓名總和化簡後落在 10–52 才有 |
| `chaldean.name.single.<1-9>` | 單數·（姓名單數） | 姓名有拉丁字母才有 |

- 化簡：總和 >52 先各位數相加到 ≤52；10–52 為複合數；再加到單數。不保留 11、22 主數（書中 11、22 是複合數）。
- 有些複合數書中與另一數同義，`source` 會寫（例：42「書中與 24 同義」），照該段原文讀。
- `polarity` 一律 null；吉凶看原文詞（fortunate、ominous、treachery…）。複合數原文常有明確吉凶（11「ominous」、23「Royal Star of the Lion」＝成功），單數是行星象徵與性格。

## chart 欄位

- `birthday`：`day`、`compound`（可為 null）、`single`、`steps`。
- `name`：`letters`、`words`（每個詞的總和）、`total`、`compound`、`single`、`steps`；`nameApplicable` 為 false 時 `name` 為 null。
- 計算過程只用來說明數字怎麼來。字母數值表本身不在 facts，不做判斷。

## failures 與缺漏

- 沒填 `--full-name`：engine 整個進 failures（「沒有填姓名，無法算迦勒底姓名數」），連生日數也沒有。告訴使用者要提供姓名，不要補。
- 姓名純中文（無拉丁字母）：**不進 failures**，`nameApplicable: false`，只出兩筆生日 facts。要告訴使用者：這套只認拉丁字母，沒有做拼音轉換；請他提供護照／常用英文名才有姓名數。
- 姓名中的非拉丁字元當分隔；音標去掉（José→JOSE）。時辰不詳不影響。

## 解讀順序

1. 生日數：單數＝核心性格（行星象徵），複合數＝這個日子帶的命運色彩。
2. 姓名數（有才講）：複合數＝名字帶的運勢與提醒，單數＝姓名的氣質。標明這是姓名的作用，與生日不同層。
3. 兩者矛盾時攤開（例：生日數說獨立，姓名複合數說易遭人欺），不要抹平。
4. 吉凶詞照原文輕重翻，不誇大。

## 常見錯誤

- `chaldean.birth.single.6` 與 `chaldean.name.single.6` 原文相同但是兩個 id，講的對象不同（生日／姓名）。
- 自行選「最常被稱呼的名字」→ 引擎用全名；使用者想換名字就再跑一次 cast。
- 範例（Wang Xiao-Ming，1990-05-17）：總和 42 → `chaldean.name.compound.42`，原文「fortunate；有地位者協助、與異性相關的收益」，`chaldean.name.single.6` 為金星。
