import { Solar } from 'lunar-javascript'
import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { ditiansuiByGan, quyunByGeju, zipingByGeju } from '@/data/bazi'
import type { Element, Gan, Geju } from '@/data/bazi'

export type ShiShen =
  | '比肩'
  | '劫財'
  | '食神'
  | '傷官'
  | '偏財'
  | '正財'
  | '七殺'
  | '正官'
  | '偏印'
  | '正印'

export type Zhi = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥'

export interface HiddenStem {
  gan: Gan
  /** 十神，相對日主 */
  shiShen: ShiShen
  /** 地支藏干順序：本氣、中氣、餘氣 */
  role: '本氣' | '中氣' | '餘氣'
}

export interface Pillar {
  gan: Gan
  zhi: Zhi
  /** 天干十神；日柱天干就是日主，標 '日主' */
  ganShiShen: ShiShen | '日主'
  hiddenStems: HiddenStem[]
}

export interface DaYunStep {
  /** 第幾步大運，1 起 */
  index: number
  ganZhi: string
  /** 大運天干相對日主的十神 */
  ganShiShen: ShiShen
  /** 虛歲（出生為 1 歲），含起訖 */
  startAge: number
  endAge: number
  /** 西曆年，含起訖 */
  startYear: number
  endYear: number
}

export interface BaziChart {
  /** 時辰不詳：時柱為 null，大運以 12:00 計，故為近似值 */
  approximate: boolean
  timeKnown: boolean
  pillars: {
    year: Pillar
    month: Pillar
    day: Pillar
    hour: Pillar | null
  }
  dayMaster: { gan: Gan; element: Element; yang: boolean }
  /** 五行個數：天干＋各柱地支藏干本氣，各計 1 */
  elements: Record<Element, number>
  /** 月令：月支與其本氣十神（定格依據） */
  monthOrder: { zhi: Zhi; benQi: Gan; shiShen: ShiShen }
  daYun: {
    gender: BirthInput['gender']
    forward: boolean
    /** 起運距出生的年月日時（套件按分鐘精算的結果） */
    start: { years: number; months: number; days: number; hours: number }
    /** 前 8 步 */
    steps: DaYunStep[]
  }
}

const SHISHEN_TRAD: Record<string, ShiShen> = {
  比肩: '比肩',
  劫财: '劫財',
  食神: '食神',
  伤官: '傷官',
  偏财: '偏財',
  正财: '正財',
  七杀: '七殺',
  正官: '正官',
  偏印: '偏印',
  正印: '正印',
}

const GAN_ELEMENT: Record<Gan, Element> = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

const YANG_GAN: readonly string[] = ['甲', '丙', '戊', '庚', '壬']

const HIDDEN_ROLES = ['本氣', '中氣', '餘氣'] as const

/** 五行相生順序：木→火→土→金→水→木。 */
const SHENG: readonly Element[] = ['木', '火', '土', '金', '水']

/** 以「日主到他干的五行距離」與陰陽異同查十神：0 同我、1 我生、2 我剋、3 剋我、4 生我。 */
const SHISHEN_BY_STEP: readonly [same: ShiShen, diff: ShiShen][] = [
  ['比肩', '劫財'],
  ['食神', '傷官'],
  ['偏財', '正財'],
  ['七殺', '正官'],
  ['偏印', '正印'],
]

export function shiShenOf(dayMaster: Gan, other: Gan): ShiShen {
  const step = (SHENG.indexOf(GAN_ELEMENT[other]) - SHENG.indexOf(GAN_ELEMENT[dayMaster]) + 5) % 5
  const samePolarity = YANG_GAN.includes(dayMaster) === YANG_GAN.includes(other)
  return SHISHEN_BY_STEP[step][samePolarity ? 0 : 1]
}

/**
 * 本專案採用的格局簡化：只看月令本氣十神，不看透干、不論變格，
 * 十神直接對照《子平真詮》八格。劫財依日主陰陽分流（陽干月劫為陽刃格，陰干歸建祿月劫）。
 * 比肩、陰干劫財統歸〈論建祿月劫〉，陽干劫財歸〈論陽刃〉。
 */
const GEJU_BY_SHISHEN: Record<Exclude<ShiShen, '劫財'>, Geju> = {
  正官: '正官格',
  正財: '財格',
  偏財: '財格',
  正印: '印格',
  偏印: '印格',
  食神: '食神格',
  七殺: '偏官格',
  傷官: '傷官格',
  比肩: '建祿月劫',
}

/** 月令本氣為劫財時，依日主陰陽分流。 */
const GEJU_OF_JIECAI: Record<'yang' | 'yin', Geju> = { yang: '陽刃格', yin: '建祿月劫' }

function isGan(s: string): s is Gan {
  return s in GAN_ELEMENT
}

function toGan(s: string): Gan {
  if (!isGan(s)) throw new Error(`非天干：${s}`)
  return s
}

function toShiShen(s: string): ShiShen {
  const v = SHISHEN_TRAD[s]
  if (!v) throw new Error(`未知十神：${s}`)
  return v
}

function toZhi(s: string): Zhi {
  if (!'子丑寅卯辰巳午未申酉戌亥'.includes(s) || s.length !== 1) throw new Error(`非地支：${s}`)
  return s as Zhi
}

function buildPillar(
  gan: string,
  zhi: string,
  hide: string[],
  ganShiShen: string,
  zhiShiShen: string[],
): Pillar {
  return {
    gan: toGan(gan),
    zhi: toZhi(zhi),
    ganShiShen: ganShiShen === '日主' ? '日主' : toShiShen(ganShiShen),
    hiddenStems: hide.map((g, i) => ({
      gan: toGan(g),
      shiShen: toShiShen(zhiShiShen[i]),
      role: HIDDEN_ROLES[i],
    })),
  }
}

const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/** 不用 ctx：不碰 rng，也不碰 now。 */
function cast(input: BirthInput): BaziChart {
  const m = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])]
  // 時辰不詳：只取日期，以 12:00 排（日柱不受晚子時影響，大運為近似值）
  const [hour, minute] = input.timeKnown ? [Number(m[4]), Number(m[5])] : [12, 0]

  const ec = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar()
  ec.setSect(1)

  const dayMaster = toGan(ec.getDayGan())
  const year_ = buildPillar(ec.getYearGan(), ec.getYearZhi(), ec.getYearHideGan(), ec.getYearShiShenGan(), ec.getYearShiShenZhi())
  const month_ = buildPillar(ec.getMonthGan(), ec.getMonthZhi(), ec.getMonthHideGan(), ec.getMonthShiShenGan(), ec.getMonthShiShenZhi())
  const day_ = buildPillar(dayMaster, ec.getDayZhi(), ec.getDayHideGan(), '日主', ec.getDayShiShenZhi())
  const hour_ = input.timeKnown
    ? buildPillar(ec.getTimeGan(), ec.getTimeZhi(), ec.getTimeHideGan(), ec.getTimeShiShenGan(), ec.getTimeShiShenZhi())
    : null

  const pillars = [year_, month_, day_, hour_].filter((p): p is Pillar => p !== null)
  const elements: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  for (const p of pillars) {
    elements[GAN_ELEMENT[p.gan]] += 1
    elements[GAN_ELEMENT[p.hiddenStems[0].gan]] += 1
  }

  const benQi = month_.hiddenStems[0]
  const yun = ec.getYun(input.gender === 'male' ? 1 : 0, 2)
  const steps = yun
    .getDaYun(9)
    .filter((d) => d.getIndex() >= 1)
    .map<DaYunStep>((d) => ({
      index: d.getIndex(),
      ganZhi: d.getGanZhi(),
      ganShiShen: shiShenOf(dayMaster, toGan(d.getGanZhi().charAt(0))),
      startAge: d.getStartAge(),
      endAge: d.getEndAge(),
      startYear: d.getStartYear(),
      endYear: d.getEndYear(),
    }))

  return {
    approximate: !input.timeKnown,
    timeKnown: input.timeKnown,
    pillars: { year: year_, month: month_, day: day_, hour: hour_ },
    dayMaster: { gan: dayMaster, element: GAN_ELEMENT[dayMaster], yang: YANG_GAN.includes(dayMaster) },
    elements,
    monthOrder: { zhi: month_.zhi, benQi: benQi.gan, shiShen: benQi.shiShen },
    daYun: {
      gender: input.gender,
      forward: yun.isForward(),
      start: {
        years: yun.getStartYear(),
        months: yun.getStartMonth(),
        days: yun.getStartDay(),
        hours: yun.getStartHour(),
      },
      steps,
    },
  }
}

/** 月令本氣十神 → 格局（本專案簡化，見 GEJU_BY_SHISHEN 註解）。 */
export function gejuOf(chart: BaziChart): Geju {
  const shiShen = chart.monthOrder.shiShen
  if (shiShen === '劫財') {
    return GEJU_OF_JIECAI[chart.dayMaster.yang ? 'yang' : 'yin']
  }
  return GEJU_BY_SHISHEN[shiShen]
}

function annotate(chart: BaziChart, focus: Focus): Fact[] {
  const gan = chart.dayMaster.gan
  const dm = ditiansuiByGan(gan)
  const geju = gejuOf(chart)
  const zp = zipingByGeju(geju)
  const qy = quyunByGeju(geju)
  return [
    {
      id: `bazi.daymaster.${gan}`,
      statement: dm.text,
      source: `滴天髓·天干·${gan}`,
      polarity: null,
      topics: [focus.topic],
    },
    {
      id: `bazi.geju.${geju}`,
      statement: zp.text,
      source: `子平真詮·${zp.chapter}`,
      polarity: null,
      topics: [focus.topic],
    },
    {
      id: `bazi.geju.${geju}.yun`,
      statement: qy.text,
      source: `子平真詮·${qy.chapter}`,
      polarity: null,
      topics: [focus.topic],
    },
  ]
}

export const bazi: Engine<BirthInput, BaziChart> = {
  id: 'bazi',
  kind: 'natal',
  version: '1.1.0',
  school: {
    library: 'lunar-javascript',
    solarTime: '真太陽時',
    lateZi:
      'sect=1：23:00 起即入次日子時，日柱與時柱天干皆按次日（子初換日）；不採「夜子時日柱仍算當日」',
    yun:
      '套件 getYun(gender, 2)：三天折一年、一天折四個月、一時辰折十天，出生時刻到順行（下一個節）或逆行（上一個節）的間隔按分鐘精算（4320 分＝1 年、360 分＝1 月、12 分＝1 日）；陽年生男、陰年生女順行，陰年生男、陽年生女逆行，年干以立春精確時刻換年；起運年齡為虛歲（出生為 1 歲）',
    geju: '月令本氣十神定格，《子平真詮》',
    quyun: '依格局取《子平真詮》該格取運篇首段；大運天干十神另列於 chart，不判單步吉凶',
    elements: '天干（含日主）加各柱地支藏干本氣，各計 1 個；中氣、餘氣不計；時辰不詳則只計三柱',
  },
  cast,
  annotate,
}
