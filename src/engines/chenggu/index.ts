import { Solar } from 'lunar-javascript'
import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { CHENGGU_WEIGHTS, chengguPoem, hasChengguPoem } from '@/data/chenggu'

export interface ChengguChart {
  /** false：時辰不詳，只算年月日，不輸出總骨重與歌訣 */
  timeKnown: boolean
  /** 排盤用的農曆日期（晚子時已進位到次日） */
  lunar: {
    /** 農曆年干支（正月初一換年） */
    yearGanZhi: string
    /** 農曆月 1–12（閏月取其月數） */
    month: number
    leap: boolean
    day: number
  }
  /** 實際用於查表的月（閏月下半月已進位） */
  weightMonth: number
  /** 時辰地支；時辰不詳為 null */
  hourZhi: string | null
  /** 各項骨重，單位錢；時辰不詳時 hour 為 null */
  weights: { year: number; month: number; day: number; hour: number | null }
  /** 總骨重（錢）；時辰不詳為 null */
  total: number | null
  /** 例：'三兩九錢'；時辰不詳為 null */
  label: string | null
  /** 時辰不詳時，年月日骨重加上各時辰可能的總骨重範圍（錢） */
  range: { min: number; max: number } | null
}

const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
const ZHI = '子丑寅卯辰巳午未申酉戌亥'
const CN = '零一二三四五六七八九'

/** 21 → '二兩一錢'；30 → '三兩'。 */
export function weightLabel(qian: number): string {
  const liang = Math.floor(qian / 10)
  const rest = qian % 10
  return `${CN[liang]}兩${rest ? `${CN[rest]}錢` : ''}`
}

function cast(input: BirthInput): ChengguChart {
  const m = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [year, month, day, hour] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]

  // 23:00 起算次日子時：日子進位到次日（時辰不詳時以 12:00 排，不進位）
  const lateZi = input.timeKnown && hour >= 23
  let solar = Solar.fromYmdHms(year, month, day, 12, 0, 0)
  if (lateZi) solar = solar.next(1)
  const lunar = solar.getLunar()

  const rawMonth = lunar.getMonth()
  const leap = rawMonth < 0
  const lunarDay = lunar.getDay()
  // 閏月上半月（十五日以前）算本月，下半月算下月
  let weightMonth = Math.abs(rawMonth)
  if (leap && lunarDay > 15) weightMonth = weightMonth === 12 ? 1 : weightMonth + 1

  const yearGanZhi = lunar.getYearInGanZhi()
  const w = CHENGGU_WEIGHTS
  const yearW = w.year[yearGanZhi]
  if (yearW === undefined) throw new Error(`骨重表無此年干支：${yearGanZhi}`)
  const monthW = w.month[weightMonth - 1]
  const dayW = w.day[lunarDay - 1]

  const base = yearW + monthW + dayW
  const hourIdx = input.timeKnown ? Math.floor(((hour + 1) % 24) / 2) : null
  const hourW = hourIdx === null ? null : w.hour[hourIdx]
  const total = hourW === null ? null : base + hourW

  return {
    timeKnown: input.timeKnown,
    lunar: { yearGanZhi, month: Math.abs(rawMonth), leap, day: lunarDay },
    weightMonth,
    hourZhi: hourIdx === null ? null : ZHI[hourIdx],
    weights: { year: yearW, month: monthW, day: dayW, hour: hourW },
    total,
    label: total === null ? null : weightLabel(total),
    range: input.timeKnown ? null : { min: base + Math.min(...w.hour), max: base + Math.max(...w.hour) },
  }
}

function annotate(chart: ChengguChart, focus: Focus): Fact[] {
  if (chart.total === null || !hasChengguPoem(chart.total)) return []
  const p = chengguPoem(chart.total)
  return [
    {
      id: `chenggu.weight.${p.weight}`,
      statement: p.poem,
      source: `稱骨歌（相傳袁天罡）·${p.label}`,
      polarity: null,
      topics: [focus.topic],
    },
  ]
}

export const chenggu: Engine<BirthInput, ChengguChart> = {
  id: 'chenggu',
  kind: 'natal',
  version: '1.0.0',
  school: {
    lunarYear: '農曆正月初一換年（lunar-javascript 的農曆年干支），不以立春分界',
    solarTime: '真太陽時（trueSolar）',
    lateZi: '23:00 起算次日子時，農曆日期進位到次日（子時骨重取 1 兩 6 錢）',
    leapMonth: '閏月十五日以前算本月、十六日起算下月',
    weights: '年依干支六十甲子、月依農曆月、日依農曆日、時依十二時辰；單位錢，加總後查歌',
    poem: '只用通行的四句歌訣（男女同用，不取女命別本與註解）；歌訣範圍 2.1–7.2 兩',
    timeUnknown: '時辰不詳時只算年月日骨重，chart.total 為 null，不輸出歌訣，chart.range 給可能總重範圍',
  },
  cast,
  annotate,
}
