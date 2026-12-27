import { describe, expect, it } from 'vitest'
import {
  ichingReading,
  mockJsonModel,
  question,
  tarotReading,
} from './fixtures.test-util'
import { CitationError, integrate, interpretReading, understandQuestion } from './stages'
import { stage0Schema } from './schemas'

const stage1 = (ids: string[]) => ({
  verdict: 'v',
  points: [{ text: 't', factIds: ids }],
})
const stage2 = (ids: string[]) => ({
  consensus: [{ text: 'c', citations: [{ engine: 'iching', factIds: ids }] }],
  conflicts: [],
  answer: [],
  advice: [],
})

describe('understandQuestion', () => {
  it('回傳值通過 stage0 schema', async () => {
    const model = mockJsonModel([
      { topic: '事業', timeframe: '今年', cleanedQuestion: '今年換工作順利嗎', safetyFlag: 'none' },
    ])
    const out = await understandQuestion('我今年換工作順利嗎？', { model })
    expect(stage0Schema.safeParse(out).success).toBe(true)
    expect(model.doGenerateCalls).toHaveLength(1)
  })
})

describe('interpretReading', () => {
  const all = ['iching.hex.1', 'iching.hex.2']
  it('第一次壞 id、第二次正確 → 成功，呼叫 2 次，第二次 prompt 含壞 id', async () => {
    const model = mockJsonModel([stage1(['bad.id', ...all]), stage1(all)])
    const out = await interpretReading(question, ichingReading, { model })
    expect(out.points[0].factIds).toEqual(all)
    expect(model.doGenerateCalls).toHaveLength(2)
    expect(JSON.stringify(model.doGenerateCalls[1].prompt)).toContain('bad.id')
  })
  it('連續 3 次都壞 → 丟 CitationError 並帶壞 id', async () => {
    const model = mockJsonModel([stage1(['bad.id', ...all])])
    const err = await interpretReading(question, ichingReading, { model }).catch((e) => e)
    expect(err).toBeInstanceOf(CitationError)
    expect(err.invalidIds).toEqual(['bad.id'])
    expect(model.doGenerateCalls).toHaveLength(3)
  })
  it('第一次漏引一筆 fact、第二次補齊 → 成功，第二次 prompt 點名漏掉的 id', async () => {
    const model = mockJsonModel([stage1(['iching.hex.1']), stage1(all)])
    await interpretReading(question, ichingReading, { model })
    expect(model.doGenerateCalls).toHaveLength(2)
    const retry = JSON.stringify(model.doGenerateCalls[1].prompt.at(-1))
    expect(retry).toContain('iching.hex.2')
    expect(retry).toContain('沒有被引用')
  })
  it('連續 3 次都漏引 → 丟 CitationError 並帶漏掉的 id', async () => {
    const model = mockJsonModel([stage1(['iching.hex.1'])])
    const err = await interpretReading(question, ichingReading, { model }).catch((e) => e)
    expect(err).toBeInstanceOf(CitationError)
    expect(err.invalidIds).toEqual([])
    expect(err.missingIds).toEqual(['iching.hex.2'])
    expect(model.doGenerateCalls).toHaveLength(3)
  })
})

describe('integrate', () => {
  const readings = [ichingReading, tarotReading]
  it('第一次壞 id、第二次正確 → 成功，呼叫 2 次，第二次 prompt 含壞 id', async () => {
    const model = mockJsonModel([stage2(['tarot.card.1']), stage2(['iching.hex.1'])])
    await integrate(question, readings, {}, { model })
    expect(model.doGenerateCalls).toHaveLength(2)
    expect(JSON.stringify(model.doGenerateCalls[1].prompt)).toContain('tarot.card.1')
  })
  it('連續 3 次都壞 → 丟 CitationError', async () => {
    const model = mockJsonModel([stage2(['bad.id'])])
    await expect(integrate(question, readings, {}, { model })).rejects.toBeInstanceOf(
      CitationError,
    )
    expect(model.doGenerateCalls).toHaveLength(3)
  })
})
