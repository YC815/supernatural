import { createAnthropic } from '@ai-sdk/anthropic'
import { createOpenAICompatible } from '@ai-sdk/openai-compatible'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import type { LanguageModel } from 'ai'

/** 程式其他地方只認級別，不認模型名稱。 */
export type Tier = 'fast' | 'standard' | 'strong'

export type Env = Record<string, string | undefined>

const PROVIDERS = ['anthropic', 'openrouter', 'openai-compatible'] as const
type Provider = (typeof PROVIDERS)[number]

const TIER_ENV: Record<Tier, string> = {
  fast: 'LLM_MODEL_FAST',
  standard: 'LLM_MODEL_STANDARD',
  strong: 'LLM_MODEL_STRONG',
}

/** 只有 anthropic 有預設模型 id；其他供應商必須自己填。 */
const ANTHROPIC_DEFAULTS: Record<Tier, string> = {
  fast: 'claude-haiku-5-5',
  standard: 'claude-sonnet-5-5',
  strong: 'claude-opus-5-5',
}

function required(env: Env, name: string): string {
  const value = env[name]?.trim()
  if (!value) throw new Error(`缺少環境變數 ${name}，請在 .env.local 設定`)
  return value
}

function readProvider(env: Env): Provider {
  const value = required(env, 'LLM_PROVIDER')
  if (!(PROVIDERS as readonly string[]).includes(value)) {
    throw new Error(
      `LLM_PROVIDER 的值 "${value}" 無效，必須是 ${PROVIDERS.join(' | ')}`,
    )
  }
  return value as Provider
}

function readModelId(env: Env, provider: Provider, tier: Tier): string {
  const name = TIER_ENV[tier]
  const value = env[name]?.trim()
  if (value) return value
  if (provider === 'anthropic') return ANTHROPIC_DEFAULTS[tier]
  throw new Error(`缺少環境變數 ${name}（${provider} 沒有預設模型）`)
}

const BUILDERS: Record<
  Provider,
  (env: Env, modelId: string) => LanguageModel
> = {
  anthropic: (env, id) =>
    createAnthropic({ apiKey: required(env, 'ANTHROPIC_API_KEY') })(id),
  openrouter: (env, id) =>
    createOpenRouter({ apiKey: required(env, 'OPENROUTER_API_KEY') })(id),
  'openai-compatible': (env, id) =>
    createOpenAICompatible({
      name: 'openai-compatible',
      baseURL: required(env, 'OPENAI_COMPATIBLE_BASE_URL'),
      // Ollama、LM Studio 通常不需要 key
      apiKey: env.OPENAI_COMPATIBLE_API_KEY || undefined,
    })(id),
}

export function getModel(tier: Tier, env: Env = process.env): LanguageModel {
  const provider = readProvider(env)
  return BUILDERS[provider](env, readModelId(env, provider, tier))
}
