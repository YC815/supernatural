# 卜卦占星（horary）解讀指南

流派：回歸黃道、Regiomontanus 分宮、古典七星＋北交點、Lilly moiety。原典 William Lilly《Christian Astrology》(1659)。看事：以提問當下與地點（預設台北）起盤。

## facts

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `horary.house.<n>` | Book I Chap. VII 該宮宮義（英文） | `--topic` 對應問題宮：感情7、事業10、財運2、健康6、學業9、其他1 |
| `horary.significator.querent.<行星>` | 該星 [Nature] 段 | 問卜者徵象星＝1 宮宮頭星座的守護星 |
| `horary.significator.quesited.<行星>` | 同上 | 所問事徵象星＝問題宮宮頭星座的守護星；topic 其他時與 querent 同星 |
| `horary.consideration.<slug>` | Lilly「判斷前考量」 | 程式有判定的 slug；**目前資料庫沒有條文，實際不會產生** |

- 行星拼法：`Sun Moon Mercury Venus Mars Jupiter Saturn`。
- 恆為 3 筆（宮義＋兩個徵象星）。範例（事業）：`horary.house.10`、`horary.significator.querent.Sun`、`horary.significator.quesited.Venus`。
- facts 不含問題內容，同一時刻同一 topic 的盤一樣；問題本身只決定 topic。

## 原文怎麼讀

- statement 是 1659 英文，translation 是 LLM 白話，可能是 null；null 就自己讀英文。
- 行星段是該星本質（Fortune 吉、Infortune 凶、冷熱乾濕），不是答案。polarity 一律 null，不自己加分。
- 讀法：querent 星＝使用者，quesited 星＝所問的事。分別講兩顆星的本質，再用宮義描述問的是什麼領域。
- 兩星相同（topic 其他）：只講一次，說明問卜者與所問事同一顆星。

## chart 欄位

- `questionHouse`、`querent`、`quesited`、`askedAt`。
- `significatorAspect`：兩徵象星間最緊的相位，無則 null；`moonNextAspect`：月亮下一個入相位（星、相位、`exactAt`）；`chart.voidOfCourse`；`considerations[]`（標籤 `slug`／`label`）。
- 這些**沒有斷語，不做判斷**。不得據此說「事成／不成」「兩星相位所以會成」。可以陳述事實（「兩顆徵象星之間沒有相位」），但不下結論。
- `considerations` 有項目時（如月亮空亡），只能照實告訴使用者「盤面出現此狀況，程式沒有對應原文」。

## 解讀順序

1. 問題宮宮義：問的是哪個領域。
2. 問卜者星：你這個提問者的狀態本質。
3. 所問事星：事情本身的本質。
4. 結論只能是「原典描述了什麼」，不能給 yes/no。使用者要明確答案：說明卜卦的成敗判斷（相位、尊貴）程式沒有斷語，建議搭配易經或塔羅。

## failures

- 正常不失敗。地點預設台北；想換地點用 `--place`。

## 常見錯誤

- 把 topic 其他當成有第二宮 → 其他問題宮是 1，兩徵象星同星。
- 看到 `voidOfCourse` 就說「問了也白問」→ 禁止，無斷語。
- 日期改成別天重問以求好結果 → 違反鐵律 1。
