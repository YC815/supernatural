# Supernatural

中西術數整合占卜。不求準，求**忠實呈現**每一套術數：排盤由程式算，斷語照原典原文，LLM 只負責把原典翻成回答問題的白話，並且每個論點都要附引用。

設計見 [docs/design.md](docs/design.md)。

## 快速開始

```bash
pnpm install
```

```bash
pnpm dev
```

開 <http://localhost:3000>。自架自用，沒有登入；資料存在本機 `data/supernatural.db`（SQLite，第一次啟動自動建表）。

沒設定 LLM 也能用：排盤、原典原文、白話譯文都會顯示，只是沒有逐套解讀、總整合與追問。

## 頁面

| 路徑 | 內容 |
|---|---|
| `/`、`/ask` | 問事：輸入問題 → 程式自動起卦 → 五套卜卦結果與總整合 |
| `/divinations/[id]` | 單次占卜：各套盤面、原典、逐套解讀、總整合、追問 |
| `/history` | 占卜紀錄 |
| `/profiles` | 個人檔案（可存多份）與四張命盤 |

## 當成 Claude Code skill 用

不開網站也能用：把排盤程式打包成單檔 CLI，並連結到 `~/.claude/skills/supernatural`。共 31 套術數，用法見 [skill/supernatural/SKILL.md](skill/supernatural/SKILL.md)。

```bash
pnpm install:skill
```

## 設定 LLM

建立 `.env.local`，三個級別各填一個模型 id：

```ini
# anthropic | openrouter | openai-compatible
LLM_PROVIDER=anthropic

ANTHROPIC_API_KEY=
OPENROUTER_API_KEY=

# openai-compatible（Ollama、LM Studio 等）
OPENAI_COMPATIBLE_BASE_URL=http://localhost:11434/v1
OPENAI_COMPATIBLE_API_KEY=

LLM_MODEL_FAST=claude-haiku-5-5        # 問題理解
LLM_MODEL_STANDARD=claude-sonnet-5-5   # 逐套解讀、追問
LLM_MODEL_STRONG=claude-opus-5-5       # 總整合
```

`LLM_PROVIDER=anthropic` 時三個模型有預設值，可以不填；其他供應商必須自己填。

資料庫路徑可用 `SUPERNATURAL_DB` 改，預設 `./data/supernatural.db`。

## 隱私

問題、出生資料、排出來的盤面與原典斷語，會送給**你自己設定的 LLM 供應商**。除此之外不對外連線：出生地用內建的離線城市表，不查外部 API。

## 術數與原典來源

排盤是確定性的：同樣的輸入加同樣的 seed，結果一定相同。每次占卜都存下 seed、engine 版本與流派設定。

| 術數 | 排盤 | 斷語原典 | 取得來源 |
|---|---|---|---|
| 易經（三錢起卦） | 自寫；朱熹《易學啟蒙》變爻規則 | 《周易》卦辭、爻辭 | 中文維基文庫 |
| 梅花易數 | 自寫；時間起卦 | 《梅花易數》卷二體用總訣、《周易》爻辭 | 中文維基文庫 |
| 塔羅 | 自寫；三張、凱爾特十字 | A. E. Waite《The Pictorial Key to the Tarot》(1910) | 英文維基文庫 |
| 籤詩 | 自寫；請示聖筊 → 抽籤 → 聖筊確認 | 觀音一百籤 | chance.org.tw 籤詩網 |
| 卜卦占星 | `astronomy-engine`；Regiomontanus 宮制 | William Lilly《Christian Astrology》(1659) | 英文維基文庫 |
| 八字 | `lunar-javascript`；真太陽時 | 《滴天髓》《子平真詮》 | 中文維基文庫、ncc.com.tw |
| 紫微斗數 | `iztro` | 《紫微斗數全書》卷一 | 中文維基文庫 |
| 西洋占星本命盤 | `astronomy-engine` | William Lilly《Christian Astrology》(1659) | 英文維基文庫 |
| 生命靈數 | 自寫 | L. Dow Balliett《How to Attain Success Through the Strength of Vibration》(1905) | Internet Archive |

每份原典資料檔（`src/data/<術數>/*.json`）的 `meta` 欄位記錄確切網址、版本、授權與做過的機械處理。原文不改字；來源本身的錯字照留，並記在 `meta`。資料由 `scripts/<術數>/build-data.mjs` 從來源機械產生。

白話譯文由 LLM 一次產生後存檔（`translations.json`，標 `translator: 'llm'`），執行時不即時翻譯。譯文可能有誤，以原文為準。

### 已知缺口

- 卜卦占星的「判斷前考量」沒有原文：維基文庫的《Christian Astrology》只轉錄到一半。四個條件照算並顯示在盤面，但不出斷語。
- 占星的上升、天頂、宮頭沒有對照外部排盤軟體，只有兩種算法互相比對；行星黃經有對照 JPL Horizons。
- 八字只對照節氣時刻與口訣手算，沒有對照線上排盤程式。
- 紫微斗數以 `iztro` 的輸出為準。
- 時辰不詳時：八字只排三柱、紫微不排、占星不算宮位。

## 素材來源

取自第三方專案的資料，授權全文見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

塔羅牌面為程式繪製的幾何 SVG（見 `src/components/tarot/`），不使用外部牌圖檔案。

## 開發

```bash
pnpm typecheck
```

```bash
pnpm lint
```

```bash
pnpm test
```

```bash
pnpm build
```

```
src/
  core/          共用型別、可重現亂數、時間處理（真太陽時、夏令時、時區）、星曆
  data/          原典資料與白話譯文
  engines/       每套術數一個資料夾：cast（排盤）與 annotate（查表標斷語）
  orchestrator/  engine 註冊表、執行、存檔格式
  llm/           四個階段的 prompt、zod schema、引用驗證
  server/        服務層：串 orchestrator、llm、db
  db/            SQLite（Drizzle + better-sqlite3）
  app/           頁面與 API routes
  components/    問事流程、結果頁與各套術數的盤面元件
```

engine 不碰網路、LLM、資料庫；亂數只用 `ctx.rng`，時間只用 `ctx.now`。LLM 只讀 engine 給的 `Fact[]`，引用了不存在的 fact id 會被程式退回重寫。

## 授權

程式碼採 [MIT](LICENSE)。`src/data/` 收錄的原典與第三方資料不在此限，依各檔 `meta` 或檔頭註明的授權，另見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
