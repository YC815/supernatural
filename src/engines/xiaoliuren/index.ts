import { Solar } from 'lunar-javascript'
import type { Engine, Fact, Focus, QuestionInput } from '@/core/types'
import { palaceAt, palaceByName } from '@/data/xiaoliuren'
import type { PalaceName } from '@/data/xiaoliuren'

export interface XiaoliurenChart {
  /** 農曆月，閏月照該月數 */
  month: number
  /** 農曆日 1–30 */
  day: number
  /** 時支序，子 1 … 亥 12（23 點起算子時） */
  hour: number
  /** 農曆日期文字，供顯示 */
  lunar: string
  /** 月宮：從大安起正月，順數至當月 */
  monthPalace: PalaceName
  /** 日宮：從月宮起初一，順數至當日 */
  dayPalace: PalaceName
  /** 時宮：從日宮起子時，順數至當時；即為結果 */
  hourPalace: PalaceName
}

/** 時（0–23）→ 時支序，子 1 … 亥 12；23 點起算子時。 */
export function hourBranchIndex(hour: number): number {
  return (Math.floor((hour + 1) / 2) % 12) + 1
}

/**
 * 月、日、時 → 三宮。「月上起日，日上起時」：
 * 大安為 0，順數；月宮 = 月−1，日宮 = 月宮 + 日−1，時宮 = 日宮 + 時−1（皆模 6）。
 */
export function chartFromNumbers(month: number, day: number, hour: number) {
  const m = (month - 1) % 6
  const d = (m + day - 1) % 6
  const h = (d + hour - 1) % 6
  return { monthPalace: palaceAt(m).name, dayPalace: palaceAt(d).name, hourPalace: palaceAt(h).name }
}

/** UTC 瞬間 → 指定時區當地的年月日時。 */
function localParts(instant: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) throw new Error(`askedAt 不是有效時間：${instant}`)
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') }
}

/** 不使用 ctx（亂數與現在時間）：結果只由 askedAt 與 timezone 決定。 */
function cast(input: QuestionInput): XiaoliurenChart {
  const local = localParts(input.askedAt, input.timezone)
  const lunar = Solar.fromYmdHms(local.year, local.month, local.day, local.hour, 0, 0).getLunar()
  const month = Math.abs(lunar.getMonth())
  const day = lunar.getDay()
  const hour = hourBranchIndex(local.hour)
  return {
    month,
    day,
    hour,
    lunar: `${lunar.getYearInChinese()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`,
    ...chartFromNumbers(month, day, hour),
  }
}

function annotate(chart: XiaoliurenChart, focus: Focus): Fact[] {
  const palace = palaceByName(chart.hourPalace)
  if (!palace) throw new Error(`查無宮位：${chart.hourPalace}`)
  return [
    {
      id: `xiaoliuren.palace.${palace.name}`,
      statement: palace.verse,
      source: `小六壬·${palace.name}口訣`,
      polarity: palace.polarity,
      topics: [focus.topic],
    },
  ]
}

export const xiaoliuren: Engine<QuestionInput, XiaoliurenChart> = {
  id: 'xiaoliuren',
  kind: 'divination',
  version: '1.0.0',
  school: {
    method: '月上起日，日上起時，順數',
    start: '正月、初一、子時皆從大安起',
    order: '大安、留連、速喜、赤口、小吉、空亡',
    calendar: '農曆，閏月照該月數',
    hour: '23 點起算子時，日期用當地曆日（不換日）',
  },
  cast,
  annotate,
}
