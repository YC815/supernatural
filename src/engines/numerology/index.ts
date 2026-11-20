import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { NUMBER_SOURCE, hasNumberText, numberText } from '@/data/numerology'

export interface NumerologyChart {
  /** 'YYYY-MM-DD'，取自 localCivil 的日期部分 */
  date: string
  /** 生命靈數的化簡過程，例：1990-05-17 → [32, 5]；總和本身已是個位數則只有 [總和] */
  steps: number[]
  /** 生命靈數 */
  lifePath: number
  /** 生日數：日的數字化簡 */
  birthday: number
}

/** 資料來源有 11 與 22 兩段才保留主數；否則一路化到 1–9。 */
const KEEP_MASTER = hasNumberText(11) && hasNumberText(22)

const isMaster = (n: number) => n === 11 || n === 22

function digitSum(n: number): number {
  let sum = 0
  for (const ch of String(n)) sum += Number(ch)
  return sum
}

/** 反覆各位數相加；回傳從 n 起的整條化簡鏈，最後一項即化簡值。 */
function reduce(n: number): number[] {
  const chain = [n]
  let cur = n
  while (cur > 9 && !(KEEP_MASTER && isMaster(cur))) {
    cur = digitSum(cur)
    chain.push(cur)
  }
  return chain
}

function parseDate(localCivil: string): string {
  const date = localCivil.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`localCivil 日期格式不符：${localCivil}`)
  return date
}

function cast(input: BirthInput): NumerologyChart {
  const date = parseDate(input.localCivil)
  const steps = reduce(digitSum(Number(date.replaceAll('-', ''))))
  const birthday = reduce(Number(date.slice(8, 10))).at(-1)!
  return { date, steps, lifePath: steps.at(-1)!, birthday }
}

function fact(kind: 'lifepath' | 'birthday', n: number, topic: Focus['topic']): Fact {
  return {
    id: `numerology.${kind}.${n}`,
    statement: numberText(n).text,
    source: `${NUMBER_SOURCE.author}《${NUMBER_SOURCE.book}》·${NUMBER_SOURCE.chapter}·${n}`,
    polarity: null,
    topics: [topic],
  }
}

function annotate(chart: NumerologyChart, focus: Focus): Fact[] {
  const facts = [fact('lifepath', chart.lifePath, focus.topic)]
  if (chart.birthday !== chart.lifePath) facts.push(fact('birthday', chart.birthday, focus.topic))
  return facts
}

export const numerology: Engine<BirthInput, NumerologyChart> = {
  id: 'numerology',
  kind: 'natal',
  version: '1.0.0',
  school: {
    system: 'Pythagorean 生日數字加總',
    source: `${NUMBER_SOURCE.author}《${NUMBER_SOURCE.book}》`,
    masterNumbers: KEEP_MASTER ? '保留 11、22' : '不保留',
  },
  cast,
  annotate,
}
