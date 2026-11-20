import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { TREE_SOURCE, dayIndex, treeMonthOf, type TreeMonth } from '@/data/celtictree'

export interface CelticTreeChart {
  /** 'YYYY-MM-DD'，取自 localCivil */
  date: string
  /** 樹月 id；無樹日為 'yule' */
  monthId: string
  month: TreeMonth
  /** 樹月內第幾天；一般 1–28，閏年的梣樹月含 2/29 故為 1–29，無樹日為 1 */
  dayInMonth: number
}

const DAY_MS = 86_400_000

function utcDay(y: number, mmdd: string): number {
  const t = new Date(0)
  t.setUTCFullYear(y, Number(mmdd.slice(0, 2)) - 1, Number(mmdd.slice(2)))
  return Math.round(t.getTime() / DAY_MS)
}

function parseDate(localCivil: string): { y: number; mmdd: string; date: string } {
  const date = localCivil.slice(0, 10)
  const mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!mt) throw new Error(`localCivil 日期格式不符：${localCivil}`)
  const y = Number(mt[1])
  const mmdd = `${mt[2]}${mt[3]}`
  const probe = new Date(0)
  probe.setUTCFullYear(y, Number(mt[2]) - 1, Number(mt[3]))
  if (probe.getUTCMonth() !== Number(mt[2]) - 1 || probe.getUTCDate() !== Number(mt[3])) {
    throw new Error(`不存在的日期：${date}`)
  }
  return { y, mmdd, date }
}

function cast(input: BirthInput): CelticTreeChart {
  const { y, mmdd, date } = parseDate(input.localCivil)
  const month = treeMonthOf(mmdd)
  let before = 0
  let dayInMonth = 0
  for (const [a, b] of month.ranges) {
    if (mmdd >= a && mmdd <= b) {
      // 跨年的區間（12/24 起）：1 月的日期屬於前一年起算
      const startYear = a > mmdd ? y - 1 : y
      dayInMonth = before + (utcDay(y, mmdd) - utcDay(startYear, a)) + 1
      break
    }
    before += dayIndex(b) - dayIndex(a) + 1
  }
  return { date, monthId: month.id, month, dayInMonth }
}

function annotate(chart: CelticTreeChart, focus: Focus): Fact[] {
  const m = chart.month
  const head = m.tree === null ? m.zh : `${m.zh}（${m.tree}，歐甘字母 ${m.ogham}）月`
  return [
    {
      id: `celtictree.tree.${m.id}`,
      statement: `${head}：${m.meaning}`,
      source: `${TREE_SOURCE}·${m.tree ?? '無樹日'}`,
      polarity: null,
      topics: [focus.topic],
    },
  ]
}

export const celtictree: Engine<BirthInput, CelticTreeChart> = {
  id: 'celtictree',
  kind: 'natal',
  version: '1.0.0',
  school: {
    calendar: 'Robert Graves 十三月樹曆（《The White Goddess》1948）；現代構作，非歷史上證實的古凱爾特曆法',
    dates: '公曆固定日期區間，每月 28 天；12/23 為無樹日（id: yule）；2/29 歸梣樹月',
    data: '只用日期區間與歐甘字母名稱（事實資料），不收 Graves 的文字',
    interpretation: '樹的意涵為民間常見象徵，llm 白話整理，非 Graves 原文，亦非古典原典斷語',
    input: '當地民用日期，不論時辰',
  },
  cast,
  annotate,
}
