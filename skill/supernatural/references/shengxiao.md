# 生肖（shengxiao）解讀指南

流派：本命生肖以立春精確時刻換年；流年太歲以「執行 cast 當下」（換算北京時間）所在年、同樣以立春換年。出生時間取真太陽時。出處一律是「民間太歲習俗（通行說法，無單一出處）」，不得講成古籍。

## facts

| id | 原典 | 選法 |
|---|---|---|
| `shengxiao.taisui.<關係>` | 民間太歲習俗 | 本命地支與當年太歲地支的每一種關係各一筆，可並存多筆 |
| `shengxiao.zodiac.sanhe` | 同上 | 固定一筆，列本命的三合生肖 |
| `shengxiao.zodiac.liuhe` | 同上 | 固定一筆，列本命的六合生肖 |

`<關係>` 只有這八種小寫英文：`zhi`（值）、`chong`（沖）、`xing`（刑）、`zixing`（自刑）、`hai`（害）、`po`（破）、`sanhe`（三合）、`liuhe`（六合）。

- 實跑確認過：`zhi`、`zixing`、`chong`、`hai`、`po`、`sanhe`、`liuhe`。`xing` 在丙午年沒有任何生肖會觸發（午只有自刑），尚未實跑，樣式取自程式碼。
- 沒有任何關係時，就沒有 `shengxiao.taisui.*`，只剩兩筆 zodiac。

facts 不隨 `--topic` 改變。

## 吉凶

- 犯太歲 = 值、沖、刑、自刑、害、破：polarity 凶。
- 三合、六合太歲：polarity 吉。
- `shengxiao.zodiac.sanhe`／`liuhe`：polarity 吉。
- 犯太歲各條 statement 是白話小段，直接講；輕重沒有分級，不可自己說「沖比害重」。

## chart 欄位

- `birth`：`ganZhi`、`zhi`、`zodiac`；`byLunarNewYear` 非 null 表示若改用農曆正月初一換年，生肖不同。
- `taisui`：當年太歲干支與生肖。
- `relations`、`fanTaisui`：關係清單與是否犯太歲。
- `friends`：三合、六合夥伴生肖。

## 解讀順序

1. 先講本命生肖，再講今年太歲與關係（taisui facts）。
2. `byLunarNewYear` 非 null：告訴使用者「立春前出生、與農曆新年換年的生肖不同」，本盤以立春為準，並說明另一個生肖是什麼，不要替使用者選。
3. 三合、六合：講適合合作或婚姻知交的生肖。
4. 太歲只看當年，不要推到明年或「接下來三年」；要看別年得重跑。

## 範例（1990-05-15，實跑）

屬馬逢丙午年：`shengxiao.taisui.zhi`（值太歲，變動多、宜守成）與 `shengxiao.taisui.zixing`（自刑，愛自我消耗）並存，所以兩筆都要引用。

## 時辰不詳

`--time unknown` 不產生 failures，以 12:00 計。若出生當天剛好立春，`boundaryAmbiguous` 為 true，要告訴使用者生肖可能是前一年或當年，無法確定。

## 常見錯誤

- 寫成 `shengxiao.taisui.chongTaisui` 或中文關係名 → 錯，用上面八個英文鍵。
- 只引用一個關係，漏掉並存的另一個 → 錯，有幾筆就要處理幾筆。
- 說「本命年必有災」 → 禁止，只能照 statement 的程度寫。
