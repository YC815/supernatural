import type { CastContext, Engine, Fact, Focus, Rng } from '@/core/types'
import { hexagramByLines, hexagramByName } from '@/data/iching'
import type { YinYang } from '@/data/iching'
import { selectTexts, type TextRef } from './select'

/** 三錢法不需要輸入；點擊時間由上游混進 seed。 */
export type IchingInput = Record<string, never>

/** 字=2（陰）、背=3（陽）。 */
export type Coin = 2 | 3

/** 老陰、少陽、少陰、老陽。 */
export type LineValue = 6 | 7 | 8 | 9

export interface HexRef {
  number: number
  name: string
}

export interface IchingChart {
  /** 6 筆，index 0 = 初爻。 */
  tosses: [Coin, Coin, Coin][]
  /** 6 筆，index 0 = 初爻。 */
  lines: LineValue[]
  /** 本卦。 */
  primary: HexRef
  /** 變爻爻位 1–6，升冪。 */
  changing: number[]
  /** 之卦；無變爻為 null。 */
  relating: HexRef | null
}

function toCoin(rng: () => number): Coin {
  return rng() < 0.5 ? 2 : 3
}

function sumToss(toss: [Coin, Coin, Coin]): LineValue {
  return (toss[0] + toss[1] + toss[2]) as LineValue
}

function toYinYang(line: LineValue): YinYang {
  return line === 7 || line === 9 ? 1 : 0
}

/** 用 rng 擲一爻（三枚錢）。 */
export function tossLine(rng: Rng): [Coin, Coin, Coin] {
  return [toCoin(rng), toCoin(rng), toCoin(rng)]
}

function buildChart(tosses: readonly [Coin, Coin, Coin][]): IchingChart {
  if (tosses.length !== 6) throw new Error(`擲錢次數必須為 6，收到 ${tosses.length}`)

  const lines = tosses.map(sumToss) as [LineValue, LineValue, LineValue, LineValue, LineValue, LineValue]

  const primaryLines = lines.map(toYinYang) as [
    YinYang,
    YinYang,
    YinYang,
    YinYang,
    YinYang,
    YinYang,
  ]

  const changing = lines
    .map((line, idx) => (line === 6 || line === 9 ? idx + 1 : -1))
    .filter((pos) => pos !== -1)

  const relatingLines = primaryLines.map((yinYang, idx) => {
    const line = lines[idx]
    if (line === 6) return 1
    if (line === 9) return 0
    return yinYang
  }) as [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]

  const primary = hexagramByLines(primaryLines)
  const relating = changing.length > 0 ? hexagramByLines(relatingLines) : null

  return {
    tosses: tosses as [
      [Coin, Coin, Coin],
      [Coin, Coin, Coin],
      [Coin, Coin, Coin],
      [Coin, Coin, Coin],
      [Coin, Coin, Coin],
      [Coin, Coin, Coin],
    ],
    lines,
    primary: { number: primary.number, name: primary.name },
    changing,
    relating: relating ? { number: relating.number, name: relating.name } : null,
  }
}

/** 由已完成的六次擲錢反推本卦、變爻、之卦。 */
export function chartFromTosses(tosses: [Coin, Coin, Coin][]): IchingChart {
  return buildChart(tosses)
}

function cast(_input: IchingInput, ctx: CastContext): IchingChart {
  const tosses: [Coin, Coin, Coin][] = []
  for (let i = 0; i < 6; i++) {
    tosses.push(tossLine(ctx.rng))
  }
  return buildChart(tosses)
}

function factFromRef(ref: TextRef, topic: Focus['topic']): Fact {
  const hex = hexagramByName(ref.hexagram)

  if (ref.kind === 'judgment') {
    return {
      id: `iching.hex.${ref.hexagram}.judgment`,
      statement: hex.judgment,
      source: `周易·${ref.hexagram}卦·卦辭`,
      polarity: null,
      topics: [topic],
    }
  }

  if (ref.kind === 'yao') {
    const yao = hex.yao[ref.position - 1]
    return {
      id: `iching.hex.${ref.hexagram}.yao.${ref.position}`,
      statement: yao.text,
      source: `周易·${ref.hexagram}卦·${yao.label}`,
      polarity: null,
      topics: [topic],
    }
  }

  if (!hex.yong) {
    throw new Error(`${ref.hexagram} 無用九／用六`)
  }
  return {
    id: `iching.hex.${ref.hexagram}.yong`,
    statement: hex.yong.text,
    source: `周易·${ref.hexagram}卦·${hex.yong.label}`,
    polarity: null,
    topics: [topic],
  }
}

function annotate(chart: IchingChart, focus: Focus): Fact[] {
  return selectTexts(chart).map((ref) => factFromRef(ref, focus.topic))
}

export const iching: Engine<IchingInput, IchingChart> = {
  id: 'iching',
  kind: 'divination',
  version: '1.0.0',
  school: {
    method: '三錢法',
    coin: '背三字二',
    changing: '朱熹《易學啟蒙·考變占》',
    threeChanging: '本卦卦辭為主、之卦卦辭為輔，不分前十卦後十卦',
  },
  cast,
  annotate,
}
