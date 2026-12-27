# 西洋土占（geomancy）解讀指南

看事。16 象之一組成盤，依 Agrippa（偽）《Fourth Book of Occult Philosophy》Turner 英譯 1655 斷語。`statement` 是英文原文，`translation` 為 null，自己讀原文再翻白話。

## topic 對應宮位（程式寫死）

感情 7｜事業 10｜財運 2｜健康 6｜學業 9｜其他 1。下表的 `<n>` 即此宮。

## facts

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `geomancy.houseMeaning.<n>` | 該宮所主 | 所問之宮 |
| `geomancy.house.<n>.<象>` | 該象在該宮 | 所問之宮裡的象 |
| `geomancy.judge.<象>.house.<n>` | 判官在該宮 | 判官（Judge）落在所問之宮的斷語 |
| `geomancy.house.1.<象>` | 該象在第 1 宮 | 問卜者本人的象；`<n>`＝1 時不重複出 |
| `geomancy.nature.<象>` | 該象本性 | 判官與所問宮之象各一筆；兩者同象只出一筆 |

`<象>` 為小寫拉丁名：via、populus、conjunctio、albus、puer、rubeus、carcer、tristitia、caput、cauda、acquisitio、amissio、laetitia、puella，另有帶連字號的 `fortuna-major`、`fortuna-minor`。

## fact 欄位

- `polarity`：吉／凶／平，是**該象整體**的屬性，不是該宮斷語的結論。以 `statement` 原文為準；兩者衝突時照原文講（例：判官 Acquisitio 為吉，但第 6 宮原文寫 many and grievous sicknesses）。
- cauda 在該宮的 statement 是「與 Caput 相反」，括號內附 Caput 在該宮的原文，要自己反向理解。
- 判官與所問宮是同一象時，`house.<n>.<象>` 與 `judge.<象>.house.<n>` 兩筆原文相同，合併成一個論點，兩個 id 都可引用。

## chart 欄位

- `mothers`（4）、`daughters`（4）、`nieces`（4）、`rightWitness`、`leftWitness`、`judge`、`houses`（第 1–12 宮依序，母象→女象→姪象）：用來說明 facts 來自哪個位置。
- `reconciler`（和解者）：沒有斷語，不做判斷，不得提。
- 其他象在其他宮、兩證人、各象之間的關係：沒有斷語，不做判斷。

## 解讀順序

1. 先講 `houseMeaning`：這一宮管什麼，確認使用者的題目對得上。
2. 所問宮的象（`house.<n>.<象>`）＝事情現況；判官（`judge…`）＝最終走向，引用時標明「判官」是程式選的最終位置，不自行加推論。
3. `house.1.<象>`＝問卜者自己的狀態，只補充，不當答案。
4. `nature` 用一句講象的本性與吉凶程度（照原文輕重翻：「both good, but the first the more Fortunate」就說兩者皆吉、前者更吉）。
5. 吉凶矛盾時（所問宮凶、判官吉）如實攤開：過程有阻、結果轉好。

## 常見錯誤

- 自己用行星、元素、宮與宮的關係論斷 → 禁止。
- 把 `polarity` 當結論，不讀原文。
- 範例（seed 5、事業）：`geomancy.house.10.cauda`（凶），原文「Cauda… giveth the contrary judgement to Caput」＋Caput 在第 10 宮為顯貴、官運 → 反向：官職上不順。`geomancy.judge.conjunctio.house.10`（吉）寫判官讓官員公正、利文書學問類職務，結果偏好。
