@AGENTS.md

# Supernatural

開工前先讀 `docs/design.md`。依其「MVP 順序」實作。

## 驗證

`pnpm typecheck`、`pnpm lint`、`pnpm test`、`pnpm build`

## Engine 規則

- 每套術數一個 `src/engines/<id>/`：`index.ts` 匯出實作 `Engine<I, C>`（`src/core/types.ts`）的物件，另附 `*.test.ts`。
- 亂數只能用 `ctx.rng`（`src/core/rng.ts` 的 `createRng`），不准用 `Math.random`。時間只能用 `ctx.now`。
- 排盤測試要用固定 seed 或固定出生資料，對照權威來源（萬年曆、文墨天機、Astro.com 等）算出的值。測試註解寫明對照來源。
- 排盤邏輯有改動，就要升 `version`。
- `annotate` 選用哪段原典由寫死的規則決定；規則有流派之分時寫進 `school`。
- `Fact.id` 格式：`<engine>.<分類>.<鍵>...`，同一盤內唯一且可重現。

## 原典資料

- 放在 `src/data/`，存成 TS 或 JSON，每個檔案開頭註明出處、版本、授權。
- 只收公有領域或授權允許的文本。原文不改寫；白話譯文另放欄位，並標明譯者（若由 LLM 產生，就標 `llm`）。

## LLM

- LLM 只能讀 `Fact[]` 與盤面，不得排盤、選卦、抽牌、補斷語。
- 輸出用 structured output（zod schema），每個論點都要帶 `factIds`；程式驗證 id 存在，不存在就重試。
- 一律經 Vercel AI SDK（`ai`）呼叫，不直接用任何一家的原生 SDK。程式只指定級別 `fast` / `standard` / `strong`，實際模型由 `.env.local` 決定。
- 寫 LLM 程式前先查 `node_modules/ai` 的文件確認 API，不要憑記憶寫。
