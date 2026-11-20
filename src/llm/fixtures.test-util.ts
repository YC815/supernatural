import { MockLanguageModelV4 } from 'ai/test'
import type { QuestionInput, Reading } from '@/core/types'

export const question: QuestionInput = {
  text: '我今年換工作順利嗎？',
  topic: '事業',
  timeframe: '今年',
  askedAt: '2026-01-01T00:00:00Z',
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
}

function reading(engine: 'iching' | 'tarot', ids: string[]): Reading {
  return {
    engine,
    version: '1',
    school: {},
    input: {},
    seed: 's',
    castAt: '2026-01-01T00:00:00Z',
    chart: { demo: engine },
    facts: ids.map((id) => ({
      id,
      statement: `斷語 ${id}`,
      source: `出處 ${id}`,
      polarity: null,
      topics: ['事業'],
    })),
  }
}

export const ichingReading = reading('iching', ['iching.hex.1', 'iching.hex.2'])
export const tarotReading = reading('tarot', ['tarot.card.1'])

/** 依序回傳每個 JSON 物件的 mock model；呼叫次數與 prompt 可由 model.doGenerateCalls 取得。 */
export function mockJsonModel(outputs: unknown[]) {
  let i = 0
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [
        { type: 'text', text: JSON.stringify(outputs[Math.min(i++, outputs.length - 1)]) },
      ],
      finishReason: { unified: 'stop', raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  })
}
