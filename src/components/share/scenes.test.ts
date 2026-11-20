import { describe, expect, it } from 'vitest'
import type { NatalIntegration } from '@/llm/schemas'
import { askerLine, personaRoles } from './scenes'

const cite = (engine: 'bazi' | 'ziwei' | 'natal') => [{ engine, factIds: [`${engine}.x`] }]

describe('personaRoles', () => {
  it('畫像與面向引用的是金星；只在共識或說法不一出現的是空心星', () => {
    const integration: NatalIntegration = {
      portrait: [{ text: 'p', citations: cite('bazi') }],
      topics: [{ topic: '個性', text: 't', citations: cite('ziwei') }],
      consensus: [{ text: 'c', citations: cite('bazi') }],
      conflicts: [{ text: 'x', sides: [{ engine: 'natal', position: 'a', factIds: [] }] }],
      advice: [],
    }
    expect(Object.fromEntries(personaRoles(integration))).toEqual({ bazi: 'answer', ziwei: 'answer', natal: 'contrast' })
  })
})

describe('askerLine', () => {
  it('有名字寫「某某 問」；沒綁檔案或預設名不寫', () => {
    expect(askerLine('陳小明')).toBe('陳小明 問')
    expect(askerLine(null)).toBeUndefined()
    expect(askerLine('未命名')).toBeUndefined()
  })
})
