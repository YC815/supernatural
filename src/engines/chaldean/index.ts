import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import {
  CHALDEAN_LETTERS,
  MAX_COMPOUND,
  NUMBER_SOURCE,
  compoundText,
  singleText,
} from '@/data/chaldean'

export interface ReducedNumber {
  /** 複合數（10–52）；總和落在 1–9 時為 null */
  compound: number | null
  /** 化簡後的單數 1–9 */
  single: number
  /** 從原始總和起的化簡鏈，例：[63, 9]；不需化簡時只有 [總和] */
  steps: number[]
}

export interface NameWord {
  word: string
  total: number
}

export interface NameNumber extends ReducedNumber {
  /** 參與計算的拉丁字母（大寫、去音標），依序 */
  letters: string
  words: NameWord[]
  /** 全部字母的迦勒底數值加總 */
  total: number
}

export interface ChaldeanChart {
  /** 'YYYY-MM-DD'，取自 localCivil */
  date: string
  /** 生日數：日的數字（Cheiro 的 birth number） */
  birthday: ReducedNumber & { day: number }
  /** false：姓名沒有任何拉丁字母（例如純中文姓名），不算姓名數 */
  nameApplicable: boolean
  fullName: string
  name: NameNumber | null
}

const digitSum = (n: number) => String(n).split('').reduce((s, c) => s + Number(c), 0)

/**
 * 化簡成書中有解說的數：
 * 1) 總和超過 52（書中複合數上限）就各位數相加，直到 ≤52；
 * 2) 10–52 為複合數；
 * 3) 再各位數相加到 1–9 為單數。不保留 11、22 主數（書中 11、22 是複合數，不是主數）。
 */
export function reduceNumber(total: number): ReducedNumber {
  if (!Number.isInteger(total) || total < 1) throw new Error(`無法化簡：${total}`)
  const steps = [total]
  let cur = total
  while (cur > MAX_COMPOUND) {
    cur = digitSum(cur)
    steps.push(cur)
  }
  const compound = cur >= 10 ? cur : null
  while (cur > 9) {
    cur = digitSum(cur)
    steps.push(cur)
  }
  return { compound, single: cur, steps }
}

function parseDate(localCivil: string): string {
  const date = localCivil.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`localCivil 日期格式不符：${localCivil}`)
  return date
}

/** 去音標、轉大寫，只留 A–Z 組成的字詞；非拉丁字元一律當分隔。 */
function latinWords(fullName: string): string[] {
  const ascii = fullName.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
  return ascii.split(/[^A-Z]+/).filter(Boolean)
}

const wordTotal = (w: string) => Array.from(w).reduce((s, ch) => s + CHALDEAN_LETTERS[ch], 0)

function cast(input: BirthInput): ChaldeanChart {
  const fullName = input.fullName?.trim()
  if (!fullName) throw new Error('沒有填姓名，無法算迦勒底姓名數')
  const date = parseDate(input.localCivil)
  const day = Number(date.slice(8, 10))
  const birthday = { day, ...reduceNumber(day) }

  const words = latinWords(fullName)
  if (words.length === 0) return { date, birthday, nameApplicable: false, fullName, name: null }
  const parts = words.map((word) => ({ word, total: wordTotal(word) }))
  const total = parts.reduce((s, p) => s + p.total, 0)
  return {
    date,
    birthday,
    nameApplicable: true,
    fullName,
    name: { letters: words.join(''), words: parts, total, ...reduceNumber(total) },
  }
}

function singleFact(id: string, n: number, label: string, topic: Focus['topic']): Fact {
  return {
    id,
    statement: singleText(n).text,
    source: `${NUMBER_SOURCE.author}《${NUMBER_SOURCE.book}》·單數·${n}（${label}）`,
    polarity: null,
    topics: [topic],
  }
}

function compoundFact(id: string, n: number, label: string, topic: Focus['topic']): Fact {
  const { entry } = compoundText(n)
  const via = entry.number === n ? '' : `；書中與 ${entry.number} 同義`
  return {
    id,
    statement: entry.text,
    source: `${NUMBER_SOURCE.author}《${NUMBER_SOURCE.book}》·複合數·${n}（${label}${via}）`,
    polarity: null,
    topics: [topic],
  }
}

/** 姓名不適用（無拉丁字母）時，生日數的斷語仍可出；姓名數的斷語不出。 */
function annotate(chart: ChaldeanChart, focus: Focus): Fact[] {
  const t = focus.topic
  const facts: Fact[] = [singleFact(`chaldean.birth.single.${chart.birthday.single}`, chart.birthday.single, '生日數', t)]
  if (chart.birthday.compound !== null) {
    facts.push(compoundFact(`chaldean.birth.compound.${chart.birthday.compound}`, chart.birthday.compound, '生日複合數', t))
  }
  if (chart.name) {
    if (chart.name.compound !== null) {
      facts.push(compoundFact(`chaldean.name.compound.${chart.name.compound}`, chart.name.compound, '姓名複合數', t))
    }
    facts.push(singleFact(`chaldean.name.single.${chart.name.single}`, chart.name.single, '姓名單數', t))
  }
  return facts
}

export const chaldean: Engine<BirthInput, ChaldeanChart> = {
  id: 'chaldean',
  kind: 'natal',
  version: '1.0.0',
  school: {
    system: 'Cheiro 的迦勒底字母數值表（A–Z 對 1–8，無 9）',
    source: `${NUMBER_SOURCE.author}《${NUMBER_SOURCE.book}》(1926)`,
    nameScope: '全名所有拉丁字母合計；Cheiro 另主張取「最常被稱呼的名字」，本引擎不替使用者選名',
    reduction: '總和 >52 先各位數相加至 ≤52；10–52 為複合數（有斷語）；再化簡成單數；不保留主數',
    birthday: '日的數字，另附日 10–31 的複合數',
    nonLatin: '姓名沒有拉丁字母（如純中文）時標記不適用，只出生日數斷語；不做拼音轉換',
  },
  cast,
  annotate,
}
