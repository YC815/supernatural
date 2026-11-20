import { Solar } from 'lunar-javascript'
import type { BirthInput, CastContext, Engine, Fact, Focus } from '@/core/types'
import { jiuxingStar, palaceText } from '@/data/jiuxing'
import type { JiuxingStar, PalaceName } from '@/data/jiuxing'

export interface StarInfo {
  number: number
  name: string
  element: string
}

/** 飛星盤：九宮各落哪一顆星。 */
export type Board = Record<PalaceName, number>

export interface FlyingPeriod {
  /** 該年／該月的干支（立春、節氣精確時刻分界） */
  ganZhi: string
  /** 中宮星 */
  center: StarInfo
  board: Board
  /** 本命星飛入的宮 */
  benMingPalace: PalaceName
  /** 月命星飛入的宮 */
  yueMingPalace: PalaceName
}

export interface JiuxingChart {
  birth: {
    /** 以立春精確時刻定的出生年（立春前算前一年） */
    yearForStar: number
    benMing: StarInfo
    yueMing: StarInfo
    /** 時辰不詳且生日當天剛好立春或交節：年或月可能不同 */
    boundaryAmbiguous: boolean
  }
  /** ctx.now（北京時間）所在年、月的飛星盤 */
  now: { year: FlyingPeriod; month: FlyingPeriod }
}

const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/
const BEIJING_OFFSET_MS = 8 * 3600_000
const GAN = '甲乙丙丁戊己庚辛壬癸'
const ZHI = '子丑寅卯辰巳午未申酉戌亥'

/** 九星順飛的宮序：中、乾、兌、艮、離、坎、坤、震、巽。 */
const FLY_ORDER: readonly PalaceName[] = ['中', '乾', '兌', '艮', '離', '坎', '坤', '震', '巽']

const mod9 = (n: number) => ((((n - 1) % 9) + 9) % 9) + 1

const info = (n: number): StarInfo => {
  const s: JiuxingStar = jiuxingStar(n)
  return { number: s.number, name: s.name, element: s.element }
}

/** 年星（男命本命星）：(11 − 年數 mod 9) 化到 1–9。 */
export function yearStar(year: number): number {
  return mod9(11 - (year % 9))
}

/** 女命本命星：與男命互補，和為 15（mod 9）。 */
export function womanStar(year: number): number {
  return mod9(6 - yearStar(year))
}

/** 月星：寅月起，子午卯酉年八白、辰戌丑未年五黃、寅申巳亥年二黑，逐月逆減 1。 */
export function monthStar(yearZhi: string, monthZhi: string): number {
  const yi = ZHI.indexOf(yearZhi)
  const mi = ZHI.indexOf(monthZhi)
  if (yi < 0 || mi < 0) throw new Error(`非地支：${yearZhi}、${monthZhi}`)
  // 子午卯酉（yi%3=0）八白；辰戌丑未（1）五黃；寅申巳亥（2）二黑
  const start = [8, 5, 2][yi % 3]
  const idx = (mi - 2 + 12) % 12
  return mod9(start - idx)
}

export function flyBoard(center: number): Board {
  const board = {} as Board
  FLY_ORDER.forEach((p, k) => {
    board[p] = mod9(center + k)
  })
  return board
}

function palaceOf(board: Board, star: number): PalaceName {
  const p = FLY_ORDER.find((x) => board[x] === star)
  if (!p) throw new Error(`飛星盤沒有 ${star}`)
  return p
}

function ganZhiOfYear(y: number): string {
  return GAN[(((y - 4) % 10) + 10) % 10] + ZHI[(((y - 4) % 12) + 12) % 12]
}

/** 年份依立春精確換算：立春前算前一年。 */
function starYear(solarYear: number, exactGanZhi: string): number {
  return exactGanZhi === ganZhiOfYear(solarYear) ? solarYear : solarYear - 1
}

function period(centerStar: number, ganZhi: string, ben: number, yue: number): FlyingPeriod {
  const board = flyBoard(centerStar)
  return {
    ganZhi,
    center: info(centerStar),
    board,
    benMingPalace: palaceOf(board, ben),
    yueMingPalace: palaceOf(board, yue),
  }
}

function lunarAt(y: number, m: number, d: number, h: number, mi: number) {
  return Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar()
}

function cast(input: BirthInput, ctx: CastContext): JiuxingChart {
  const bm = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!bm) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [y, mo, d] = [Number(bm[1]), Number(bm[2]), Number(bm[3])]
  const [h, mi] = input.timeKnown ? [Number(bm[4]), Number(bm[5])] : [12, 0]

  const bl = lunarAt(y, mo, d, h, mi)
  const bYear = starYear(y, bl.getYearInGanZhiExact())
  const bYearZhi = bl.getYearInGanZhiExact()[1]
  const bMonthZhi = bl.getMonthInGanZhiExact()[1]
  const ben = input.gender === 'male' ? yearStar(bYear) : womanStar(bYear)
  const yue = monthStar(bYearZhi, bMonthZhi)

  const early = lunarAt(y, mo, d, 0, 0)
  const late = lunarAt(y, mo, d, 23, 59)
  const boundaryAmbiguous =
    !input.timeKnown &&
    (early.getYearInGanZhiExact() !== late.getYearInGanZhiExact() ||
      early.getMonthInGanZhiExact() !== late.getMonthInGanZhiExact())

  // ctx.now 是 UTC 瞬間；換成北京時間牆上時間才能對上節氣表
  const bj = new Date(ctx.now.getTime() + BEIJING_OFFSET_MS)
  const nl = lunarAt(
    bj.getUTCFullYear(),
    bj.getUTCMonth() + 1,
    bj.getUTCDate(),
    bj.getUTCHours(),
    bj.getUTCMinutes(),
  )
  const nowYearGz = nl.getYearInGanZhiExact()
  const nowMonthGz = nl.getMonthInGanZhiExact()
  const nowYear = starYear(bj.getUTCFullYear(), nowYearGz)
  const yearCenter = yearStar(nowYear)
  const monthCenter = monthStar(nowYearGz[1], nowMonthGz[1])

  return {
    birth: { yearForStar: bYear, benMing: info(ben), yueMing: info(yue), boundaryAmbiguous },
    now: {
      year: period(yearCenter, nowYearGz, ben, yue),
      month: period(monthCenter, nowMonthGz, ben, yue),
    },
  }
}

function annotate(chart: JiuxingChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const fact = (id: string, lead: string, palace: PalaceName): Fact => {
    const t = palaceText(palace)
    return { id, statement: `${lead}${t.text}`, source: t.source, polarity: null, topics }
  }
  const { birth, now } = chart
  const bm = jiuxingStar(birth.benMing.number)
  const ym = jiuxingStar(birth.yueMing.number)
  return [
    fact(`jiuxing.benming.${bm.number}`, `本命星${bm.name}，原位${bm.palace}宮（${bm.direction}）。`, bm.palace),
    fact(`jiuxing.yueming.${ym.number}`, `月命星${ym.name}，原位${ym.palace}宮（${ym.direction}）。`, ym.palace),
    fact(
      `jiuxing.year.${now.year.benMingPalace}`,
      `${now.year.ganZhi}年中宮${now.year.center.name}，本命星${bm.name}飛入${now.year.benMingPalace}宮。`,
      now.year.benMingPalace,
    ),
    fact(
      `jiuxing.month.${now.month.benMingPalace}`,
      `${now.month.ganZhi}月中宮${now.month.center.name}，本命星${bm.name}飛入${now.month.benMingPalace}宮。`,
      now.month.benMingPalace,
    ),
  ]
}

export const jiuxing: Engine<BirthInput, JiuxingChart> = {
  id: 'jiuxing',
  kind: 'natal',
  version: '1.0.0',
  school: {
    library: 'lunar-javascript（只用其立春、節氣精確時刻換年換月；九星本身由本引擎計算）',
    birthStar: '本命星以立春精確時刻換年；男命 11 − 年數 mod 9，女命與男命互補（和 15 mod 9）；五黃不代換',
    monthStar: '月命星以節（立春、驚蟄…）精確時刻換月；子午卯酉年寅月八白、辰戌丑未年五黃、寅申巳亥年二黑，逐月逆減',
    flying: '洛書順飛，宮序中、乾、兌、艮、離、坎、坤、震、巽；年盤以當年年星入中，月盤以當月月星入中',
    solarTime: '出生時間取真太陽時（trueSolar），與八字一致；ctx.now 換算為北京時間對節氣表',
    timeUnknown: '時辰不詳以 12:00 計；生日當天立春或交節則 chart.birth.boundaryAmbiguous 為 true',
    texts: '各宮斷語取《周易·說卦傳》方位句與洛書口訣；九星氣學的吉凶論斷無古籍出處，不收',
  },
  cast,
  annotate,
}
