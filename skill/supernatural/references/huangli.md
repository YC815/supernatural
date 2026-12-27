# 黃曆（huangli）解讀指南

這套看的是「今天」，不是命主出生日：日期取 cast 當下依命主時區換算的當地日曆日。只有 `ming` 相關斷語用到命主的出生年支與日支。宜忌、建除、星宿、沖煞出自《協紀辨方書》／通書資料（經 lunar-javascript 整理），月柱以節氣當日分界。

## facts

| id | 原典 | 選法 |
|---|---|---|
| `huangli.yi` | 協紀辨方書·逐日宜忌 | 固定一筆，今日宜 |
| `huangli.ji` | 同上 | 固定一筆，今日忌 |
| `huangli.jianchu.<神>` | 建除十二神（通書） | 例 `huangli.jianchu.閉`；statement 只說今日值哪一神，無吉凶描述 |
| `huangli.xiu.<宿>` | 二十八宿值日歌 | 例 `huangli.xiu.牛`；歌訣原文 |
| `huangli.chong.<地支>` | 沖煞（通書） | 例 `huangli.chong.辰`；今日沖的生肖與煞方 |
| `huangli.ming.clash.year`／`.day` | 地支六沖 | 今日日支沖命主年支／日支才出現 |
| `huangli.ming.he.year`／`.day` | 地支六合 | 今日日支六合命主年支／日支才出現 |

以上全部已實跑確認（clash.year／clash.day／he.year 都在實跑出現；he.day 樣式取自程式碼）。

## 吉凶

- `yi` 吉、`ji` 凶、`xiu` 依宿的吉凶、`ming.clash` 凶、`ming.he` 吉。
- `jianchu`、`chong` polarity 為 null：只陳述，不判吉凶，也不教模型從建除神名推論。

## chart 欄位

- `date`、`timezone`、`lunar`、`ganZhi`：今日日期與干支。
- `yi`、`ji`：條目陣列；可為空，statement 寫「無」。
- `ming.{yearZhi,dayZhi}`：命主的年支、日支；`clash`、`he` 是布林。
- `ming` 比對只做六沖、六合，不論刑害破。

## 解讀順序

1. 先講日期（只說「今天」，日期放這裡，不放 factId）。
2. 依使用者的 `--topic` 從 `yi`／`ji` 挑相關條目（嫁娶、置產、開光…）。條目是文言用語，翻成白話，不在宜忌清單外加編。
3. 星宿歌訣整句較長，只翻與使用者問題有關的句子。
4. `ming.*`：有才寫。有 clash 就提醒今天不宜替自己起大事、遠行、動土。
5. 沒有 clash 也沒有 he 時，不要說「今天與你無沖」，直接略過。

## 範例（實跑，日期 2026-11-20）

`huangli.ji`：忌置產、造船、開光、掘井、作灶 → 今天不適合買房或簽置產合約。

## 注意

- 只能看今天這一天。使用者問別天要重跑，不得推算。
- 時辰不詳不產生 failures，命主日支以 12:00 計。
- translation 為 null，自己讀原文。

## 常見錯誤

- 把 `huangli.ming.clash.year` 寫成 `huangli.ming.clash.yearZhi` → 錯。
- 把今天的宜忌說成命主一生的運勢 → 禁止。
