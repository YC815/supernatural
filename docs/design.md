# Supernatural 設計文件

中西術數整合占卜。不求準，求**忠實呈現**每一套術數，再由 LLM 整合。

## 核心原則

1. **排盤由程式算，LLM 只解讀。** 四柱、星曆、宮位、卦象一律由確定性程式產生，LLM 不得自行排盤。
2. **每個 engine 輸出結構化 JSON 加原典斷語。** LLM 解讀時必須引用來源。
3. **矛盾要攤開，不要抹平。** LLM 必須先逐套列出結論（「八字說 A、塔羅說 B」），再做綜合。
4. **卜卦用 `crypto` 亂數。** 起卦、抽牌都要可重現：記錄 seed 和起卦時間。

## 兩條資料流

| | 看人（命） | 看事（卜） |
|---|---|---|
| 輸入 | 出生年月日時、出生地經緯度、性別 | 一個具體問題，加上提問時間 |
| 多久算一次 | 一次，存成個人檔案 | 每問一次就重算 |
| 回答什麼 | 性格、大運、流年 | 這件事的發展與建議 |

### 使用流程

1. **第一次使用**：填出生資料，排好四張命盤後存檔。使用者可以單獨看命盤解讀（看人模式）。
2. **每次問事**：使用者只輸入問題；五套卜卦全部由程式用 crypto seed 自動起卦，記錄 seed 與起卦時間以重現。
3. **LLM 整合**：五套卜卦結果，加上命盤中和問題相關的部分（例如問感情就帶入夫妻宮、金星與第七宮）。
4. **沒填出生資料也能問事**：只是少了命盤這一塊。

## 採用的術數（9 套，7 個 engine）

### 看人

| 術數 | 實作 | 備註 |
|---|---|---|
| 八字 | `lunar-javascript`（6tail） | 四柱、十神、大運 |
| 紫微斗數 | `iztro` | 四化、大限、流年 |
| 西洋占星本命盤 | `astronomy-engine`（MIT） | 用 Swiss Ephemeris 的話要處理 AGPL 授權 |
| 生命靈數 | 自寫 | 數字加總 |

### 看事

| 術數 | 實作 | 備註 |
|---|---|---|
| 易經（三錢起卦） | 自寫 | 本卦、變爻、之卦；卦辭與爻辭是公有領域 |
| 梅花易數 | 自寫 | 用時間或數字起卦，和易經共用 64 卦資料 |
| 塔羅 | 自寫 | 78 張牌，分正逆位，用固定牌陣；Rider-Waite 1909 年版牌圖在美國是公有領域 |
| 籤詩加擲筊 | 自寫 | 觀音一百籤；請示擲到聖筊 → 抽籤 → 再擲一筊，聖筊定籤，否則重抽 |
| 卜卦占星 | 共用占星 engine | 用提問的那一刻排盤 |

## 出生資料的坑

- 上升星座、宮位需要出生地經緯度。
- 八字時辰要用真太陽時，依經度校正。
- 台灣 1945–1979 年間部分年份有夏令時，要先扣回來。
- 八字大運順逆、紫微排盤都需要性別。

## 之後再做

| 階段 | 術數 |
|---|---|
| 第二期 | 吠陀占星（和西洋占星共用星曆，加 ayanamsa 修正）、姓名學五格（要有康熙筆畫資料）、盧恩符文、雷諾曼、地占 |
| 第三期 | 奇門遁甲 |
| 彩蛋 | 稱骨算命、小六壬 |

## 不做的術數

| 術數 | 原因 |
|---|---|
| 鐵板神數、七政四餘 | 條文祕傳或資料散失，沒辦法忠實呈現 |
| 測字 | 只能靠 LLM 自由發揮 |
| 手相、面相 | 要靠影像辨識，結果不可靠 |
| 風水 | 需要格局資料 |
| 大六壬、太乙神數 | 投入產出不划算 |
| 人類圖 | 商標問題 |
| 生肖 | 八字已經包含 |
| 周公解夢 | 和主線無關 |

## MVP 順序

1. 易經、梅花易數、塔羅、籤詩：不用出生資料，最快能驗證 LLM 整合。
2. 八字、生命靈數。
3. 紫微斗數。
4. 西洋占星本命盤、卜卦占星。

## 技術棧

Next.js、shadcn/ui、Vercel AI SDK（`ai`）、SQLite + Drizzle、vitest、pnpm。

## 發布與部署

- **開源、自架自用。** 使用者 clone 下來、填自己的 API key 就能跑。不做登入、不做多租戶。
- **個人檔案存在本機 SQLite**，可以存多份（幫朋友算）。driver 用 better-sqlite3（Drizzle 沒有 `node:sqlite` 的 driver），已在 `pnpm-workspace.yaml` 允許 native build。
- **專案授權建議 MIT。** 用到的 `lunar-javascript`、`iztro`、`astronomy-engine` 都是 MIT。Swiss Ephemeris 是 AGPL，所以不用。
- **隱私**：出生資料會送給使用者自己設定的 LLM 供應商，README 要寫明。

## LLM 供應商

- 用 Vercel AI SDK 抽象化供應商，第一批支援 Anthropic、OpenRouter，以及任何 OpenAI 相容端點（Ollama、LM Studio 等）。
- structured output 用 `generateText` 的 `output: Output.object({ schema })` 搭配 zod schema（ai SDK v7 的 `generateObject` 已 deprecated）。模型不支援 JSON schema 時，靠 SDK 的 fallback 加上引用驗證後重試來補。
- 模型分三級，各階段只指定級別，不寫死模型名稱：

| 級別 | 用在哪個階段 | Anthropic 預設 |
|---|---|---|
| `fast` | 0. 問題理解 | Haiku |
| `standard` | 1. 逐套解讀、3. 追問 | Sonnet |
| `strong` | 2. 總整合 | Opus |

- 設定放 `.env.local`，欄位見 README「設定 LLM」：`LLM_PROVIDER`、各供應商的 key 或 base URL、`LLM_MODEL_FAST`、`LLM_MODEL_STANDARD`、`LLM_MODEL_STRONG`。

## 素材

- **塔羅牌圖**：用 Rider-Waite-Smith 1909 原版（Pamela Colman Smith 繪），美國公有領域。放 `public/tarot/`，README 註明來源。不要用 1971 年以後重新上色、仍受版權保護的版本。
- **原典白話譯文**：由 LLM 一次產生，存進 `src/data/`，標 `translator: 'llm'`，可以人工抽查。執行時不即時翻譯，確保每次解讀用的譯文都一樣。原文欄位一字不改。

## 架構

```
輸入正規化 → 排盤 engines（純函式）→ 傳統斷語標註 → LLM 逐套解讀 → LLM 總整合 → UI
```

```
src/
  core/          共用型別、亂數(seed)、時間處理(真太陽時/夏令時/時區)
  data/          原典資料：64卦卦辭爻辭、78張牌義、觀音百籤、星曜宮位斷語
  engines/
    iching/  meihua/  tarot/  qian/  horary/     ← 看事
    bazi/  ziwei/  natal/  numerology/           ← 看人
  orchestrator/  engine 註冊表、執行、收集結果
  server/        服務層：串 orchestrator、llm、db，供 API routes 呼叫
  llm/           prompts、structured output schema、引用驗證
  db/            個人檔案、每次占卜的完整紀錄
  app/           Next.js 頁面與 API routes
  components/    問事流程、結果頁與各 engine 的盤面元件
```

- `engines/` 不碰網路、LLM、資料庫。同樣的輸入加同樣的 seed，輸出一定相同。
- 每個 engine 都要有單元測試，對著萬年曆或專業排盤軟體驗算。

## 收集的使用者資料

### 看人（填一次，存成個人檔案）

| 欄位 | 必填 | 用在哪裡 | 缺了怎麼處理 |
|---|---|---|---|
| 出生日期 | ✅ | 全部 | — |
| 出生時間（到分鐘） | 強烈建議 | 八字時柱、紫微命宮、上升星座 | 「時辰不詳」：八字只排三柱、紫微不排、占星不算宮位 |
| 出生地（城市） | ✅ | 經緯度、時區、真太陽時、上升星座 | 用內建的離線城市表，不送外部 API |
| 性別 | ✅ | 八字大運順逆、紫微排盤 | 傳統規則只分男女，要在 UI 上說明 |
| 曆法 | 預設公曆 | 可改成輸入農曆生日 | — |
| 姓名 | 選填 | 第二期的姓名學 | — |

### 看事（每問一次）

| 欄位 | 用途 |
|---|---|
| 問題文字 | 主要輸入 |
| 類別：感情、事業、財運、健康、學業、其他 | 決定帶入哪個命盤宮位、用哪個牌陣 |
| 時間範圍：三個月、今年、不限 | 決定看流年還是流月 |
| 提問時間、所在地 | 自動帶入，梅花易數和卜卦占星要用 |

### 儀式互動

使用者只輸入問題；五套卜卦全部由程式用 crypto seed 自動起卦，記錄 seed 與起卦時間以重現。等待畫面只播放銅錢、塔羅牌、筊杯的動畫，不需要任何操作。

## Engine 介面

```ts
interface Engine<I, C> {
  id: EngineId
  kind: 'natal' | 'divination'
  school: Record<string, string>   // 流派設定：宮制、晚子時、逆位採用與否…
  cast(input: I, ctx: { rng: Rng; now: Date }): C          // 純排盤
  annotate(chart: C, focus: Focus): Fact[]                 // 查表標上傳統斷語
}

interface Fact {
  id: string                 // 'iching.hex.乾.yao.2'
  statement: string          // 原典或傳統斷語原文
  source: string             // '周易·乾卦·九二'
  polarity: '吉' | '凶' | '平' | null
  topics: Topic[]
}
```

- 每次占卜存成一筆：`{ engine, version, school, input, seed, chart, facts }`，任何一卦都能重現。
- `annotate` 要用哪一段原典，由寫死的規則決定，不交給 LLM。

| Engine | `cast` | `annotate` 的規則 |
|---|---|---|
| 易經 | 六爻（6/7/8/9）→ 本卦、變爻、之卦 | 朱熹變爻規則 |
| 梅花易數 | 年月日時數 → 上下卦、動爻、互卦、變卦 | 體用生剋 |
| 塔羅 | 洗牌 → 牌陣位置 → 牌和正逆位 | 牌義乘上位置意義 |
| 籤詩 | 請示擲筊（聖筊才繼續）→ 抽籤 → 確認擲筊（聖筊定籤，否則重抽）→ 籤號 | 籤詩、典故、解曰 |
| 卜卦占星 | 用提問時刻和地點排盤 | 卜卦占星判斷規則 |
| 八字 | 四柱、藏干、十神、五行力量、大運流年 | 十神含義；用神判斷標明採用哪一派 |
| 紫微斗數 | 十二宮、主星、四化 | 依問題類別取對應宮位的星曜斷語 |
| 西洋占星本命盤 | 行星位置、宮位、相位 | 行星落座落宮、相位的傳統解釋 |
| 生命靈數 | 數字加總 | 數字含義 |

## LLM 的參與方式

LLM 不排盤、不選牌、不選卦、不自己編斷語，只能看到 engine 給的 facts。

| 階段 | 做什麼 | 模型級別 | 輸出 |
|---|---|---|---|
| 0. 問題理解 | 歸類問題、抽出時間範圍；標記健康、法律、自傷相關問題 | `fast` | `{ topic, timeframe, cleanedQuestion, safetyFlag }` |
| 1. 逐套解讀 | 每套術數一次呼叫、平行跑，把 facts 翻成回答問題的白話 | `standard` | `{ verdict, points: [{ text, factIds[] }] }` |
| 2. 總整合 | 找出共識與矛盾，給最終回答和建議 | `strong` | `{ consensus, conflicts, answer, advice }`，每句都附 engine 和 fact id |
| 3. 追問 | 根據同一批結果繼續聊，不重新起卦 | `standard` | 串流文字 |

- **逐套解讀**：每一套各自解讀，不受其他套影響；算完一套就先顯示一套。
- **引用驗證**：程式檢查每個 `factId` 是否存在，引用了不存在的 id 就退回重寫。
- **命盤解讀快取**：同一個人的命盤解讀算一次就存，之後只有問事要即時算。
