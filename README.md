# Supernatural

中西術數整合占卜：八字、紫微、占星、易經、塔羅等各自排盤，再由 LLM 整合回答。

設計見 [docs/design.md](docs/design.md)。

```bash
pnpm install
pnpm test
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

出生資料與問題會送給你設定的 LLM 供應商。

## 素材來源

塔羅牌圖使用 Rider-Waite-Smith 1909 原版（Pamela Colman Smith 繪），在美國屬公有領域。
