import { describe, expect, it } from 'vitest'
import { MockLanguageModelV4 } from 'ai/test'
import type { LanguageModel } from 'ai'
import type { BirthInput, Gender } from '@/core/types'
import { openDb, setDivinationIntegration, setNatalInterpretation, upsertNatalReading, type Db, type RawBirth } from '@/db'
import type { IchingChart } from '@/engines/iching'
import {
  askQuestion,
  BadRequestError,
  castNatal,
  createDivinationSession,
  createProfileService,
  followUpDivination,
  getDivinationService,
  listDivinationsService,
  getNatalState,
  integrateDivination,
  integrateNatal,
  NATAL_PROMPT_VERSION,
  interpretDivination,
  interpretNatal,
  NotFoundError,
  shareDivination,
  shareProfile,
  updateProfileService,
} from './index'
import { DIVINATION_ENGINES } from '@/orchestrator/registry'

const DIVINATION_IDS: string[] = DIVINATION_ENGINES.map((e) => e.id)

const rawBirth: RawBirth = {
  date: '1990-05-17',
  time: null,
  city: '台北',
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female' as Gender,
  calendar: 'solar',
}

const birthTimeUnknown: BirthInput = {
  instant: '1990-05-17T04:00:00.000Z',
  localCivil: '1990-05-17T12:00',
  trueSolar: '1990-05-17T11:46',
  timeKnown: false,
  latitude: 25.03,
  longitude: 121.56,
  timezone: 'Asia/Taipei',
  gender: 'female',
}

function mockJsonModel(outputs: unknown[]): MockLanguageModelV4 {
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

function mockStreamModel(text: string): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: 'text-delta', id: '1', delta: text })
          controller.close()
        },
      }),
      finishReason: { unified: 'stop', raw: undefined },
      usage: {
        inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
        outputTokens: { total: 1, text: 1, reasoning: undefined },
      },
      warnings: [],
    }),
  })
}

function makeDeps(db: Db, model?: LanguageModel) {
  return { db, model, now: () => new Date('2026-01-01T00:00:00.000Z') }
}

function makeProfile(db: Db) {
  return createProfileService(makeDeps(db), {
    name: '甲',
    rawBirth,
    birth: birthTimeUnknown,
  })
}

const fixedSeed = 'fixed-seed'

function stage0() {
  return { topic: '事業' as const, timeframe: '今年' as const, cleanedQuestion: '今年換工作順利嗎', safetyFlag: 'none' as const }
}

function stage1(ids: string[]) {
  return { verdict: '吉', points: [{ text: '可換', factIds: ids }] }
}

function stage2(factId: string) {
  return {
    consensus: [{ text: '共識', citations: [{ engine: 'iching' as const, factIds: [factId] }] }],
    conflicts: [],
    answer: [{ text: '可以', citations: [{ engine: 'iching' as const, factIds: [factId] }] }],
    advice: [{ text: '準備', citations: [{ engine: 'iching' as const, factIds: [factId] }] }],
  }
}

describe('askQuestion', () => {
  it('回傳問題理解的結果', async () => {
    const db = openDb(':memory:')
    const model = mockJsonModel([stage0()])
    const out = await askQuestion(makeDeps(db, model), { text: '今年換工作順利嗎？' })
    expect(out.topic).toBe('事業')
  })
})

describe('createDivinationSession', () => {
  it('沒有 rituals 時由服務層 cast 所有看事 engine', () => {
    const db = openDb(':memory:')
    const question = {
      text: '今年換工作順利嗎？',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { readings, failures } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })
    const engines = readings.map((r) => r.engine).sort()
    expect(engines).toEqual(DIVINATION_IDS.toSorted())
    expect(failures).toEqual([])
  })

  it('前端傳來 chart 時只跑 annotate', () => {
    const db = openDb(':memory:')
    const ichingChart: IchingChart = {
      tosses: [
        [2, 3, 3],
        [2, 3, 3],
        [2, 3, 3],
        [2, 3, 3],
        [2, 3, 3],
        [2, 3, 3],
      ],
      lines: [8, 8, 8, 8, 8, 8],
      primary: { number: 1, name: '乾' },
      changing: [],
      relating: null,
    }
    const question = {
      text: '問',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
      rituals: {
        iching: { chart: ichingChart },
      },
    })
    const ichingReading = readings.find((r) => r.engine === 'iching')
    expect(ichingReading?.chart).toEqual(ichingChart)
  })

  it('儀式的 clickTimes 與前端 seed 會存進 db', () => {
    const db = openDb(':memory:')
    const deps = makeDeps(db)
    const question = {
      text: '測試',
      topic: '其他' as const,
      timeframe: '不限' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { id } = createDivinationSession(deps, {
      question,
      focus: { topic: '其他', timeframe: '不限' },
      seed: 'client-seed',
      rituals: { qian: { clickTimes: [1, 2, 3] } },
    })
    const row = getDivinationService(deps, id)
    expect(row.seed).toBe('client-seed')
    expect(row.ritual).toEqual({ qian: { clickTimes: [1, 2, 3] } })
  })

  it('帶入 profileId 時把命盤重新標註後一併回傳', () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const deps = makeDeps(db)
    const { readings: natalReadings } = castNatal(deps, { profileId: profile.id })
    expect(natalReadings.some((r) => r.engine === 'numerology')).toBe(true)

    const question = {
      text: '問感情',
      topic: '感情' as const,
      timeframe: '三個月' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { readings } = createDivinationSession(deps, {
      question,
      focus: { topic: '感情', timeframe: '三個月' },
      seed: fixedSeed,
      profileId: profile.id,
    })
    const engines = readings.map((r) => r.engine)
    expect(engines).toContain('numerology')
  })

  it('列表與詳細都帶出問事對象的名稱，沒帶命盤為 null', () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const deps = makeDeps(db)
    const question = {
      text: '問感情',
      topic: '感情' as const,
      timeframe: '三個月' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const focus = { topic: '感情' as const, timeframe: '三個月' as const }
    const withProfile = createDivinationSession(deps, { question, focus, seed: fixedSeed, profileId: profile.id })
    const without = createDivinationSession(deps, { question, focus, seed: fixedSeed })

    expect(getDivinationService(deps, withProfile.id).profileName).toBe(profile.name)
    expect(getDivinationService(deps, without.id).profileName).toBeNull()
    const names = Object.fromEntries(listDivinationsService(deps).map((d) => [d.id, d.profileName]))
    expect(names).toEqual({ [withProfile.id]: profile.name, [without.id]: null })
  })
})

describe('interpretDivination', () => {
  it('呼叫 LLM 並把階段 1 存進 db', async () => {
    const db = openDb(':memory:')
    const question = {
      text: '今年換工作順利嗎？',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { id, readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })
    const ichingReading = readings.find((r) => r.engine === 'iching')!
    const validFactId = ichingReading.facts[0].id

    const model = mockJsonModel([stage1([validFactId])])
    const out = await interpretDivination(makeDeps(db, model), { id, engine: 'iching' })
    expect(out.verdict).toBe('吉')

    const stored = getDivinationService(makeDeps(db), id)
    expect((stored.interpretations as Record<string, unknown>)?.iching).toBeDefined()
  })
})

describe('integrateDivination', () => {
  it('所有看事 engine 解讀完後做總整合並存檔', async () => {
    const db = openDb(':memory:')
    const question = {
      text: '今年換工作順利嗎？',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { id, readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })

    const divinationEngines = readings.filter((r) => DIVINATION_IDS.includes(r.engine))
    const modelOutputs = divinationEngines.map((r) => stage1(r.facts.map((f) => f.id)))
    const model = mockJsonModel([...modelOutputs, stage2(divinationEngines[0].facts[0].id)])

    for (const r of divinationEngines) {
      await interpretDivination(makeDeps(db, model), { id, engine: r.engine })
    }
    const out = await integrateDivination(makeDeps(db, model), { id })
    expect(out.answer.length).toBeGreaterThan(0)

    const stored = getDivinationService(makeDeps(db), id)
    expect(stored.integration).toBeDefined()
  })

  it('尚有 engine 未解讀時丟 BadRequestError', async () => {
    const db = openDb(':memory:')
    const question = {
      text: '今年換工作順利嗎？',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { id, readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })
    const ichingReading = readings.find((r) => r.engine === 'iching')!
    const model = mockJsonModel([stage1([ichingReading.facts[0].id])])
    await interpretDivination(makeDeps(db, model), { id, engine: 'iching' })

    await expect(integrateDivination(makeDeps(db, model), { id })).rejects.toBeInstanceOf(
      BadRequestError,
    )
  })
})

describe('castNatal', () => {
  it('時辰不詳時紫微失敗、生命靈數成功', () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const { readings, failures } = castNatal(makeDeps(db), { profileId: profile.id })
    expect(readings.map((r) => r.engine)).toContain('numerology')
    expect(readings.map((r) => r.engine)).not.toContain('ziwei')
    expect(failures.map((f) => f.engine)).toContain('ziwei')
  })
})

describe('interpretNatal', () => {
  it('已有解讀快取時直接回，未解讀時呼叫 LLM', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const deps = makeDeps(db)
    castNatal(deps, { profileId: profile.id })

    const model = mockJsonModel([stage1(['numerology.lifepath.5'])])
    const first = await interpretNatal(makeDeps(db, model), { profileId: profile.id, engine: 'numerology' })
    const second = await interpretNatal(makeDeps(db), { profileId: profile.id, engine: 'numerology' })
    expect(second).toEqual(first)
    expect(model.doGenerateCalls).toHaveLength(1)
  })
})

describe('interpretNatal：engine 版本', () => {
  it('DB 留有舊版本的盤時，解讀現行版本的盤，不讀舊盤的解讀', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const { readings } = castNatal(makeDeps(db), { profileId: profile.id })
    const numerology = readings.find((r) => r.engine === 'numerology')!
    // 模擬 engine 升版前留下的舊列：版本號排序在現行版本之前，且已有解讀
    upsertNatalReading(db, { profileId: profile.id, engine: 'numerology', version: '0.0.1', reading: { ...numerology, version: '0.0.1' } })
    setNatalInterpretation(db, profile.id, 'numerology', '0.0.1', {
      verdict: '舊盤',
      points: [{ text: '舊', factIds: ['numerology.lifepath.5'] }],
      promptVersion: NATAL_PROMPT_VERSION,
    })

    const model = mockJsonModel([stage1(['numerology.lifepath.5'])])
    const stage = await interpretNatal(makeDeps(db, model), { profileId: profile.id, engine: 'numerology' })
    expect(stage.verdict).toBe('吉')
    expect(model.doGenerateCalls).toHaveLength(1)
    const state = getNatalState(makeDeps(db), { profileId: profile.id })
    expect(state.readings.find((r) => r.reading.engine === 'numerology')?.interpretation).toEqual(stage)
  })
})

describe('interpretNatal：prompt 版本', () => {
  it('舊版 prompt 存的解讀視同沒有，會重新解讀', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const { readings } = castNatal(makeDeps(db), { profileId: profile.id })
    const numerology = readings.find((r) => r.engine === 'numerology')!
    setNatalInterpretation(db, profile.id, 'numerology', numerology.version, stage1(['numerology.lifepath.5']))

    expect(getNatalState(makeDeps(db), { profileId: profile.id }).readings.find((r) => r.reading.engine === 'numerology')?.interpretation).toBeNull()
    const model = mockJsonModel([stage1(['numerology.lifepath.5'])])
    await interpretNatal(makeDeps(db, model), { profileId: profile.id, engine: 'numerology' })
    expect(model.doGenerateCalls).toHaveLength(1)
  })
})

describe('integrateNatal', () => {
  it('整合所有命盤、結果快取在檔案上，第二次不再呼叫 LLM', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const { readings } = castNatal(makeDeps(db), { profileId: profile.id })
    for (const r of readings) {
      setNatalInterpretation(db, profile.id, r.engine, r.version, {
        ...stage1([r.facts[0].id]),
        promptVersion: NATAL_PROMPT_VERSION,
      })
    }
    const cite = [{ engine: 'numerology', factIds: ['numerology.lifepath.5'] }]
    const out = {
      portrait: [{ text: '你是個閒不下來的人', citations: cite }],
      topics: [{ topic: '個性', text: '喜歡新鮮事', citations: cite }],
      consensus: [],
      conflicts: [],
      advice: [{ text: '給自己留空白', citations: cite }],
    }
    const model = mockJsonModel([out])
    const first = await integrateNatal(makeDeps(db, model), { profileId: profile.id })
    expect(first).toEqual(out)
    const second = await integrateNatal(makeDeps(db), { profileId: profile.id })
    expect(second).toEqual(out)
    expect(model.doGenerateCalls).toHaveLength(1)
    expect(getNatalState(makeDeps(db), { profileId: profile.id }).integration).toEqual(out)
  })
})

describe('getNatalState', () => {
  it('第一次讀時補排：成功的有盤；時辰不詳或沒填姓名而排不出、沒斷語的進 failures', () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    const state = getNatalState(makeDeps(db), { profileId: profile.id })
    expect(state.readings.map((r) => r.reading.engine)).toEqual([
      'bazi',
      'natal',
      'numerology',
      'shengxiao',
      'huangli',
      'jiuxing',
      'tzolkin',
      'xiu',
      'celtictree',
      'humandesign',
      'jyotish',
    ])
    expect(state.readings.every((r) => r.interpretation === null)).toBe(true)
    expect(state.failures.map((f) => f.engine)).toEqual(['ziwei', 'name', 'chaldean', 'chenggu', 'heluo'])
    expect(state.integration).toBeNull()
  })

  it('已解讀的盤原樣回傳解讀，不重排', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    getNatalState(makeDeps(db), { profileId: profile.id })
    const model = mockJsonModel([stage1(['numerology.lifepath.5'])])
    const stage = await interpretNatal(makeDeps(db, model), { profileId: profile.id, engine: 'numerology' })
    const state = getNatalState(makeDeps(db), { profileId: profile.id })
    expect(state.readings.find((r) => r.reading.engine === 'numerology')?.interpretation).toEqual(stage)
  })

  it('出生資料改了就重排並清掉舊解讀', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    getNatalState(makeDeps(db), { profileId: profile.id })
    const model = mockJsonModel([stage1(['numerology.lifepath.5'])])
    await interpretNatal(makeDeps(db, model), { profileId: profile.id, engine: 'numerology' })

    updateProfileService(makeDeps(db), profile.id, {
      birth: { ...birthTimeUnknown, instant: '1991-06-18T04:00:00.000Z', localCivil: '1991-06-18T12:00', trueSolar: '1991-06-18T11:46' },
    })
    const state = getNatalState(makeDeps(db), { profileId: profile.id })
    const numerology = state.readings.find((r) => r.reading.engine === 'numerology')
    expect(numerology?.interpretation).toBeNull()
    expect((numerology?.reading.chart as { date: string }).date).toBe('1991-06-18')
  })

  it('找不到檔案時丟 NotFoundError', () => {
    expect(() => getNatalState(makeDeps(openDb(':memory:')), { profileId: 'nope' })).toThrow(NotFoundError)
  })
})

describe('錯誤處理', () => {
  it('找不到占卜紀錄時丟 NotFoundError', () => {
    const db = openDb(':memory:')
    expect(() => getDivinationService(makeDeps(db), 'nope')).toThrow(NotFoundError)
  })
})

describe('followUpDivination', () => {
  it('回傳 streamText 結果', async () => {
    const db = openDb(':memory:')
    const question = {
      text: '今年換工作順利嗎？',
      topic: '事業' as const,
      timeframe: '今年' as const,
      askedAt: '2026-01-01T00:00:00.000Z',
      latitude: 25.03,
      longitude: 121.56,
      timezone: 'Asia/Taipei',
    }
    const { id, readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })
    const divinationEngines = readings.filter((r) => DIVINATION_IDS.includes(r.engine))
    const model = mockJsonModel([
      ...divinationEngines.map((r) => stage1(r.facts.map((f) => f.id))),
      stage2(divinationEngines[0].facts[0].id),
    ])
    for (const r of divinationEngines) {
      await interpretDivination(makeDeps(db, model), { id, engine: r.engine })
    }
    await integrateDivination(makeDeps(db, model), { id })

    const streamModel = mockStreamModel('可以換')
    const result = followUpDivination(makeDeps(db, streamModel), { id, message: '真的嗎' })
    expect(result.stream).toBeDefined()
  })
})

describe('shareDivination', () => {
  const question = {
    text: '今年換工作順利嗎？',
    topic: '事業' as const,
    timeframe: '今年' as const,
    askedAt: '2026-01-01T00:00:00.000Z',
    latitude: 25.03,
    longitude: 121.56,
    timezone: 'Asia/Taipei',
  }
  function setup() {
    const db = openDb(':memory:')
    const { id, readings } = createDivinationSession(makeDeps(db), {
      question,
      focus: { topic: '事業', timeframe: '今年' },
      seed: fixedSeed,
    })
    const factId = readings.find((r) => r.engine === 'iching')!.facts[0].id
    const cited = [{ engine: 'iching' as const, factIds: [factId] }]
    const card = {
      question: '壓縮版',
      headline: '會順利',
      points: [
        { text: '理由一', citations: cited },
        { text: '理由二', citations: cited },
      ],
      advice: { text: '先準備', citations: cited },
    }
    return { db, id, factId, card }
  }

  it('總整合還沒完成 → BadRequestError', async () => {
    const { db, id } = setup()
    await expect(shareDivination(makeDeps(db), { id })).rejects.toBeInstanceOf(BadRequestError)
  })

  it('產生後快取；原問題夠短時用原文；重新整合後作廢重算', async () => {
    const { db, id, factId, card } = setup()
    setDivinationIntegration(db, id, stage2(factId))
    const model = mockJsonModel([card])

    const first = await shareDivination(makeDeps(db, model), { id })
    expect(first.question).toBe(question.text)
    await shareDivination(makeDeps(db, model), { id })
    expect(model.doGenerateCalls).toHaveLength(1)

    setDivinationIntegration(db, id, stage2(factId))
    await shareDivination(makeDeps(db, model), { id })
    expect(model.doGenerateCalls).toHaveLength(2)
  })
})

describe('shareProfile', () => {
  it('整體解析沒完成 → BadRequestError；完成後產生人物卡並快取', async () => {
    const db = openDb(':memory:')
    const profile = makeProfile(db)
    await expect(shareProfile(makeDeps(db), { profileId: profile.id })).rejects.toBeInstanceOf(BadRequestError)

    const { readings } = castNatal(makeDeps(db), { profileId: profile.id })
    for (const r of readings) {
      setNatalInterpretation(db, profile.id, r.engine, r.version, {
        ...stage1([r.facts[0].id]),
        promptVersion: NATAL_PROMPT_VERSION,
      })
    }
    const cite = [{ engine: 'numerology' as const, factIds: ['numerology.lifepath.5'] }]
    const integration = {
      portrait: [{ text: '你是個閒不下來的人', citations: cite }],
      topics: [{ topic: '個性' as const, text: '喜歡新鮮事', citations: cite }],
      consensus: [],
      conflicts: [],
      advice: [{ text: '給自己留空白', citations: cite }],
    }
    await integrateNatal(makeDeps(db, mockJsonModel([integration])), { profileId: profile.id })

    const card = {
      headline: '閒不下來的人',
      traits: [
        { topic: '個性' as const, text: '喜歡新鮮事', citations: cite },
        { topic: '個性' as const, text: '點子很多', citations: cite },
      ],
      advice: { text: '給自己留空白', citations: cite },
    }
    const model = mockJsonModel([card])
    expect(await shareProfile(makeDeps(db, model), { profileId: profile.id })).toEqual(card)
    await shareProfile(makeDeps(db, model), { profileId: profile.id })
    expect(model.doGenerateCalls).toHaveLength(1)
  })
})
