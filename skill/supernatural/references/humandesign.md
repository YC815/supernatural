# 人類圖（humandesign）解讀指南

流派：熱帶黃道、設計時刻＝太陽回推 88°、真交點、13 體。類型／策略／權威／角色／中心／定義／交叉為 LLM 自撰白話，非官方文本；通道與太陽閘門的原典是《周易》（閘門號＝文王卦序號）。`polarity` 恆為 `null`，沒有吉凶，不得自己加。

## facts

`translation` 恆為 `null`；`statement` 已是繁中，直接讀。

| id | 內容 | 選法 |
|---|---|---|
| `humandesign.type.<類型>` | 類型白話 | 類型：`generator` `manifesting-generator` `projector` `manifestor` `reflector` |
| `humandesign.strategy.<類型>` | 策略白話 | 同類型 |
| `humandesign.authority.<權威>` | 內在權威 | `emotional` `sacral` `splenic` `ego-manifested` `ego-projected` `self-projected` `mental` `lunar` |
| `humandesign.profile.<個性爻>-<設計爻>` | 角色（例 `6-2`）：兩爻白話合併 | 一筆 |
| `humandesign.definition.<定義>` | `none` `single` `split` `triple-split` `quadruple-split` | 一筆 |
| `humandesign.center.<中心>` | 每個已定義中心一筆 | `head` `ajna` `throat` `g` `heart` `sacral` `solar-plexus` `spleen` `root`；未定義的中心沒有 fact |
| `humandesign.channel.<小閘>-<大閘>` | 每條已定義通道一筆（例 `13-33`）：兩閘對應之卦辭 | 周易卦辭 |
| `humandesign.sun.personality.<閘>.<爻>`、`humandesign.sun.design.<閘>.<爻>` | 個性／設計太陽所在閘門的卦辭＋該爻爻辭 | 周易 |
| `humandesign.cross.<角度>` | 輪迴交叉（`right` `juxtaposition` `left`），含四個閘號 | 白話 |

facts 不隨 `--topic` 改變（只標在 topics）。筆數隨 chart 變（實跑 12–20 筆）。

## 讀法順序

1. 類型＋策略：基本運作方式（對應「個性」「工作」）。
2. 權威：做決定的方式。
3. 角色、定義、已定義中心：個性、人際。
4. 通道、太陽閘門：statement 是易經原文（文言），要自己譯成白話；說明這是閘門對應到同號卦，不是人類圖官方文本。卦辭爻辭只當象徵，不當吉凶預言。
5. 交叉：人生主題，一句帶過。

## chart 欄位

`personality`／`design`：13 體各自的 `gate`、`line`、`stable`；`gates`、`channels`、`definedCenters`、`type`、`authority`、`definition`、`profile`、`cross`。只用來具體指出「哪個閘門」。**未定義中心（「開放」）、各星閘門、設計面各體、`channels` 以外的閘門：沒有斷語，不做判斷**，不得從 chart 自己寫開放中心的制約或行星意義。

## 時辰不詳（`--time unknown`）

- 程式以當日 24 小時取樣，只保留整天都不變的結論。實跑：`type`、`authority` 仍可能算出（有 fact）；`profile`、`definition`、`cross` 為 null，太陽閘門 `stable: false` → 這幾類 fact 都不產生；通道與中心只列整天都成立的（筆數變少）。
- `possibleChannels` 是「當天某些時刻才成立」的通道，沒有 fact，不得當成已定義。
- 若 `type` 也為 null，連類型／策略／權威都沒有。
- 都不進 failures。告訴使用者：時間不詳，角色、定義、交叉、太陽閘門算不出，其餘只含全天不變的部分，建議補時辰重算。

## 範例（1990-05-15 08:30 台北）

`humandesign.profile.6-2`：「人生角色 6/2…第 6 爻（角色模範）…第 2 爻（隱士）」。講成：人生前段多體驗、後段退後觀察，天生有才能卻愛獨處、常被人叫出來。

## 常見錯誤

- id 的類型、權威用小寫連字號（`solar-plexus`、`manifesting-generator`）。
- 把 `statement` 當官方人類圖教義；它是 LLM 白話，講到時要說「這套的說法」。
- 通道 fact 的卦辭當成運勢預測。
