import { describe, expect, it } from 'vitest'
import { ichingReading, mockJsonModel, question, tarotReading } from './fixtures.test-util'
import { PERSONA_LIMITS, SHARE_LIMITS, type PersonaCard, type ShareCard } from './schemas'
import { charLength, finalizePersonaCard, finalizeShareCard, personaCardOverflow, shareCardOverflow } from './share'
import { CitationError, summarizeForShare } from './stages'

const integration = {
  consensus: [],
  conflicts: [],
  answer: [{ text: '會順利', citations: [{ engine: 'iching' as const, factIds: ['iching.hex.1'] }] }],
  advice: [],
}
const cite = (engine: 'iching' | 'tarot', id: string) => [{ engine, factIds: [id] }]

function card(over: Partial<ShareCard> = {}): ShareCard {
  return {
    question: '換工作順利嗎',
    headline: '順，但要等到下半年',
    points: [
      { text: '易經說時機還沒到', citations: cite('iching', 'iching.hex.1') },
      { text: '塔羅看到新的機會', citations: cite('tarot', 'tarot.card.1') },
    ],
    advice: { text: '先把作品集整理好', citations: cite('iching', 'iching.hex.2') },
    ...over,
  }
}
const long = (n: number) => '字'.repeat(n)

describe('shareCardOverflow', () => {
  it('都在上限內 → 空陣列', () => {
    expect(shareCardOverflow(card(), question.text)).toEqual([])
  })
  it('原問題夠短時不檢查 question 欄位', () => {
    expect(shareCardOverflow(card({ question: long(99) }), question.text)).toEqual([])
  })
  it('原問題太長時檢查壓縮版；列出超標欄位與字數', () => {
    const out = shareCardOverflow(card({ question: long(40), headline: long(21) }), long(80))
    expect(out).toEqual(['question 40 字（上限 36）', 'headline 21 字（上限 20）'])
  })
})

describe('finalizeShareCard', () => {
  it('原問題夠短就用原文，不用模型改寫的版本', () => {
    expect(finalizeShareCard(card({ question: '改寫過的' }), ' 我今年換工作順利嗎？ ').question).toBe('我今年換工作順利嗎？')
  })
  it('原問題太長就用壓縮版；超標欄位截斷加省略號且不超過上限', () => {
    const out = finalizeShareCard(card({ question: '壓縮版', headline: long(30) }), long(80))
    expect(out.question).toBe('壓縮版')
    expect(charLength(out.headline)).toBe(SHARE_LIMITS.headline)
    expect(out.headline.endsWith('…')).toBe(true)
  })
})

describe('summarizeForShare', () => {
  const readings = [ichingReading, tarotReading]
  it('字數超標 → 回饋重試，第二次 prompt 帶超標欄位', async () => {
    const model = mockJsonModel([card({ headline: long(25) }), card()])
    const out = await summarizeForShare(question, readings, integration, { model })
    expect(out.headline).toBe('順，但要等到下半年')
    expect(model.doGenerateCalls).toHaveLength(2)
    expect(JSON.stringify(model.doGenerateCalls[1].prompt)).toContain('headline 25 字')
  })
  it('重試用完仍超標 → 不丟錯，程式截斷', async () => {
    const model = mockJsonModel([card({ headline: long(25) })])
    const out = await summarizeForShare(question, readings, integration, { model })
    expect(model.doGenerateCalls).toHaveLength(3)
    expect(charLength(out.headline)).toBe(SHARE_LIMITS.headline)
  })
  it('引用不存在的 factId 重試用完 → 丟 CitationError', async () => {
    const model = mockJsonModel([card({ advice: { text: 'x', citations: cite('tarot', 'iching.hex.1') } })])
    const err = await summarizeForShare(question, readings, integration, { model }).catch((e) => e)
    expect(err).toBeInstanceOf(CitationError)
    expect(err.invalidIds).toEqual(['iching.hex.1'])
  })
})

describe('人物卡字數', () => {
  const persona: PersonaCard = {
    headline: long(21),
    traits: [
      { topic: '個性', text: '短', citations: cite('iching', 'iching.hex.1') },
      { topic: '工作與錢', text: long(30), citations: cite('iching', 'iching.hex.1') },
    ],
    advice: { text: '短', citations: cite('iching', 'iching.hex.1') },
  }
  it('列出超標欄位', () => {
    expect(personaCardOverflow(persona)).toEqual(['headline 21 字（上限 20）', 'traits[1] 30 字（上限 28）'])
  })
  it('收尾截斷到上限', () => {
    const out = finalizePersonaCard(persona)
    expect(charLength(out.headline)).toBe(PERSONA_LIMITS.headline)
    expect(charLength(out.traits[1].text)).toBe(PERSONA_LIMITS.trait)
  })
})
