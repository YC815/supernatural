import { describe, expect, it } from 'vitest'
import type { Engine, EngineId, Focus } from '@/core/types'
import { iching } from '@/engines/iching'
import { engineSeed, reannotate, runAll, runEngine } from './index'

function makeOpts(focus: Focus = { topic: '感情', timeframe: '三個月' }) {
  return { seed: '固定seed', now: new Date('2026-01-01T00:00:00.000Z'), focus }
}

function makeFakeEngine(
  id: EngineId,
  options: { version?: string; fixedFactId?: string; throwOnCast?: boolean } = {},
): {
  engine: Engine<unknown, unknown>
  castCalls: { input: unknown; firstRng: number }[]
  annotateCalls: { chart: unknown; focus: Focus }[]
} {
  const castCalls: { input: unknown; firstRng: number }[] = []
  const annotateCalls: { chart: unknown; focus: Focus }[] = []
  const engine: Engine<unknown, unknown> = {
    id,
    kind: 'divination',
    version: options.version ?? '1.0.0',
    school: { method: '假 engine' },
    cast: (input, ctx) => {
      castCalls.push({ input, firstRng: ctx.rng() })
      if (options.throwOnCast) throw new Error('cast 爆炸')
      return { value: Math.floor(ctx.rng() * 100) }
    },
    annotate: (chart, focus) => {
      annotateCalls.push({ chart, focus })
      return [
        {
          id: options.fixedFactId ?? `${id}.fact`,
          statement: '假斷語',
          source: '假',
          polarity: null,
          topics: [focus.topic],
        },
      ]
    },
  }
  return { engine, castCalls, annotateCalls }
}

describe('engineSeed', () => {
  it('不同 engine 拿到不同子 seed', () => {
    expect(engineSeed('s', 'iching')).not.toBe(engineSeed('s', 'tarot'))
  })
})

describe('runEngine', () => {
  it('同 seed 重現（假 engine）', () => {
    const opts = makeOpts()
    const { engine } = makeFakeEngine('iching')
    const a = runEngine({ engine, input: '問' }, opts)
    const b = runEngine({ engine, input: '問' }, opts)
    expect(a).toEqual(b)
    expect(a.seed).toBe(engineSeed(opts.seed, 'iching'))
  })

  it('同 seed 重現（真 iching engine）', () => {
    const opts = makeOpts()
    const a = runEngine({ engine: iching, input: {} }, opts)
    const b = runEngine({ engine: iching, input: {} }, opts)
    expect(a).toEqual(b)
    expect(a.engine).toBe('iching')
    expect(a.seed).toBe(engineSeed(opts.seed, 'iching'))
  })

  it('給 chart 時不呼叫 cast', () => {
    const opts = makeOpts()
    const { engine, castCalls, annotateCalls } = makeFakeEngine('tarot')
    const chart = { value: 42 }
    const reading = runEngine({ engine, input: '問', chart }, opts)
    expect(castCalls).toHaveLength(0)
    expect(annotateCalls).toHaveLength(1)
    expect(reading.chart).toBe(chart)
  })

  it('castAt 來自 opts.now', () => {
    const opts = makeOpts()
    const { engine } = makeFakeEngine('qian')
    const reading = runEngine({ engine, input: '問' }, opts)
    expect(reading.castAt).toBe(opts.now.toISOString())
  })

  it('Reading 欄位齊全', () => {
    const opts = makeOpts()
    const { engine } = makeFakeEngine('meihua')
    const reading = runEngine({ engine, input: '問' }, opts)
    expect(reading.engine).toBe('meihua')
    expect(reading.version).toBe('1.0.0')
    expect(reading.school).toEqual({ method: '假 engine' })
    expect(reading.input).toBe('問')
    expect(reading.facts).toHaveLength(1)
    expect(reading.facts[0].topics).toEqual(['感情'])
  })
})

describe('runAll', () => {
  it('一個 engine 丟錯，其餘照常', () => {
    const opts = makeOpts()
    const good = makeFakeEngine('iching')
    const bad = makeFakeEngine('tarot', { throwOnCast: true })
    const result = runAll(
      [
        { engine: bad.engine, input: '問' },
        { engine: good.engine, input: '問' },
      ],
      opts,
    )
    expect(result.readings).toHaveLength(1)
    expect(result.readings[0].engine).toBe('iching')
    expect(result.failures).toHaveLength(1)
    expect(result.failures[0].engine).toBe('tarot')
    expect(result.failures[0].error).toBe('cast 爆炸')
  })

  it('沒有任何斷語的盤進 failures：LLM 無從引用，解讀與整合會卡住', () => {
    const empty = makeFakeEngine('chenggu')
    empty.engine.annotate = () => []
    const good = makeFakeEngine('iching')
    const result = runAll(
      [
        { engine: empty.engine, input: '問' },
        { engine: good.engine, input: '問' },
      ],
      makeOpts(),
    )
    expect(result.readings.map((r) => r.engine)).toEqual(['iching'])
    expect(result.failures).toEqual([{ engine: 'chenggu', error: '沒有可引用的斷語' }])
  })

  it('fact id 重複被擋', () => {
    const opts = makeOpts()
    const a = makeFakeEngine('iching', { fixedFactId: 'dup.fact' })
    const b = makeFakeEngine('tarot', { fixedFactId: 'dup.fact' })
    const result = runAll(
      [
        { engine: a.engine, input: '問' },
        { engine: b.engine, input: '問' },
      ],
      opts,
    )
    expect(result.readings).toHaveLength(0)
    expect(result.failures).toHaveLength(2)
    expect(result.failures.map((f) => f.engine).sort()).toEqual(['iching', 'tarot'])
    expect(result.failures[0].error).toBe('fact id 重複')
  })

  it('結果順序與 jobs 相同', () => {
    const opts = makeOpts()
    const a = makeFakeEngine('iching')
    const b = makeFakeEngine('tarot')
    const result = runAll(
      [
        { engine: a.engine, input: '問A' },
        { engine: b.engine, input: '問B' },
      ],
      opts,
    )
    expect(result.readings.map((r) => r.engine)).toEqual(['iching', 'tarot'])
  })
})

describe('reannotate', () => {
  it('換 focus 後 topics 改變而 chart 不變', () => {
    const opts = makeOpts({ topic: '感情', timeframe: '三個月' })
    const { engine } = makeFakeEngine('iching')
    const original = runEngine({ engine, input: '問' }, opts)
    const nextFocus: Focus = { topic: '事業', timeframe: '今年' }
    const updated = reannotate(engine, original, nextFocus)
    expect(updated.facts[0].topics).toEqual(['事業'])
    expect(updated.chart).toBe(original.chart)
    expect(updated.seed).toBe(original.seed)
    expect(updated.castAt).toBe(original.castAt)
  })

  it('版本不符丟錯（訊息含兩個版本號）', () => {
    const opts = makeOpts()
    const { engine: oldEngine } = makeFakeEngine('iching', { version: '1.0.0' })
    const reading = runEngine({ engine: oldEngine, input: '問' }, opts)
    const { engine: newEngine } = makeFakeEngine('iching', { version: '2.0.0' })
    expect(() => reannotate(newEngine, reading, opts.focus)).toThrow(/1\.0\.0/)
    expect(() => reannotate(newEngine, reading, opts.focus)).toThrow(/2\.0\.0/)
  })
})
