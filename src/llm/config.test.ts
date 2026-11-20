import { describe, expect, it } from 'vitest'
import { getModel } from './config'

describe('getModel', () => {
  it('缺 LLM_PROVIDER → 指出變數名', () => {
    expect(() => getModel('fast', {})).toThrow('LLM_PROVIDER')
  })
  it('LLM_PROVIDER 值無效', () => {
    expect(() => getModel('fast', { LLM_PROVIDER: 'x' })).toThrow(/無效/)
  })
  it('anthropic 缺 key', () => {
    expect(() => getModel('fast', { LLM_PROVIDER: 'anthropic' })).toThrow(
      'ANTHROPIC_API_KEY',
    )
  })
  it('openrouter 缺 key／缺模型 id', () => {
    const base = { LLM_PROVIDER: 'openrouter' }
    expect(() => getModel('fast', base)).toThrow('LLM_MODEL_FAST')
    expect(() => getModel('strong', { ...base, LLM_MODEL_STRONG: 'm' })).toThrow(
      'OPENROUTER_API_KEY',
    )
  })
  it('openai-compatible 缺 base URL', () => {
    expect(() =>
      getModel('standard', { LLM_PROVIDER: 'openai-compatible', LLM_MODEL_STANDARD: 'm' }),
    ).toThrow('OPENAI_COMPATIBLE_BASE_URL')
  })
  it('anthropic 可建出 model（用預設 id 與假 key）', () => {
    const m = getModel('standard', { LLM_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'k' })
    expect(typeof m).toBe('object')
  })
  it('openrouter 可建出 model', () => {
    const m = getModel('fast', {
      LLM_PROVIDER: 'openrouter',
      OPENROUTER_API_KEY: 'k',
      LLM_MODEL_FAST: 'some/model',
    })
    expect(typeof m).toBe('object')
  })
  it('openai-compatible 可建出 model（不需 key）', () => {
    const m = getModel('strong', {
      LLM_PROVIDER: 'openai-compatible',
      OPENAI_COMPATIBLE_BASE_URL: 'http://localhost:11434/v1',
      LLM_MODEL_STRONG: 'llama',
    })
    expect(typeof m).toBe('object')
  })
})
