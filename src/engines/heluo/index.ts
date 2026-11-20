import { Solar } from 'lunar-javascript'
import type { BirthInput, Engine, Fact, Focus } from '@/core/types'
import { TRIGRAMS, hexagramByLines, hexagramByName } from '@/data/iching'
import type { TrigramName, YinYang } from '@/data/iching'
import {
  GAN_NUMBER,
  LUOSHU_TRIGRAM,
  ZHI_NUMBERS,
  wuJiTrigram,
  yuanOfYear,
} from '@/data/heluo'
import type { HeluoGan, HeluoZhi, Yuan } from '@/data/heluo'

type Lines = [YinYang, YinYang, YinYang, YinYang, YinYang, YinYang]

export interface HeluoHexagram {
  number: number
  name: string
  /** 初爻在前 */
  lines: Lines
}

export interface HeluoReading {
  /** 八字各數：天干一數、地支兩數 */
  numbers: number[]
  /** 奇數和、偶數和（化簡前） */
  heavenTotal: number
  earthTotal: number
  /** 化簡後的洛書數（5 為待寄宮） */
  heavenDigit: number
  earthDigit: number
  yuan: Yuan
  heavenTrigram: TrigramName
  earthTrigram: TrigramName
  /** 陽男陰女：天數卦在上 */
  heavenUpper: boolean
  /** 先天命卦 */
  xiantian: HeluoHexagram
  /** 元堂爻位 1–6 與所納地支 */
  yuanTang: { position: number; branch: HeluoZhi }
  /** 後天命卦：元堂爻變，再上下卦對調 */
  houtian: HeluoHexagram
}

export interface HeluoChart {
  timeKnown: boolean
  /** 四柱干支；時辰不詳時時柱為 null */
  pillars: { year: string; month: string; day: string; hour: string | null }
  /** 時辰不詳時為 null：河洛理數必須有時柱才能起卦 */
  reading: HeluoReading | null
}

const YANG_GAN: readonly string[] = ['甲', '丙', '戊', '庚', '壬']
const YANG_HOUR_ZHI: readonly string[] = ['子', '丑', '寅', '卯', '辰', '巳']
const BRANCH_ORDER: readonly HeluoZhi[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

const TRUE_SOLAR_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/**
 * 化簡：超過 limit 則減 limit（至不超過），再取個位；個位 0 視為 5。
 * 例：天 38 → 13 → 3；天 25 → 5；地 38 → 8。
 */
export function reduceNumber(total: number, limit: 25 | 30): number {
  let n = total
  while (n > limit) n -= limit
  n %= 10
  return n === 0 ? 5 : n
}

function numberOf(pillar: string): number[] {
  const gan = pillar[0] as HeluoGan
  const zhi = pillar[1] as HeluoZhi
  return [GAN_NUMBER[gan], ...ZHI_NUMBERS[zhi]]
}

function trigramLines(name: TrigramName): [YinYang, YinYang, YinYang] {
  return [...TRIGRAMS[name]] as [YinYang, YinYang, YinYang]
}

function toHexagram(lines: Lines): HeluoHexagram {
  const h = hexagramByLines(lines)
  return { number: h.number, name: h.name, lines }
}

/**
 * 起元堂：陽時（子丑寅卯辰巳）先取陽爻、自子起；陰時（午未申酉戌亥）先取陰爻、自午起。
 * 自下而上，先納本類爻，不足再納另一類爻。
 * 特例（《河洛理數》元堂爻位式）：本類爻僅一爻時，該爻納兩支（子丑／午未），
 * 其餘四支自下而上納另一類爻。
 * 回傳時辰地支所在爻位（1–6）。
 */
export function yuanTangPosition(lines: readonly YinYang[], hourZhi: HeluoZhi): number {
  const yangHour = YANG_HOUR_ZHI.includes(hourZhi)
  const first: YinYang = yangHour ? 1 : 0
  const firstPos = lines.flatMap((v, i) => (v === first ? [i + 1] : []))
  const otherPos = lines.flatMap((v, i) => (v !== first ? [i + 1] : []))
  const hourIdx = (BRANCH_ORDER.indexOf(hourZhi) - (yangHour ? 0 : 6) + 6) % 6 // 0–5：第幾支

  const slots: number[] =
    firstPos.length === 1
      ? [firstPos[0], firstPos[0], ...otherPos.slice(0, 4)]
      : [...firstPos, ...otherPos]
  return slots[hourIdx]
}

function flip(lines: Lines, position: number): Lines {
  const next = [...lines] as Lines
  next[position - 1] = next[position - 1] === 1 ? 0 : 1
  return next
}

const GAN_ORDER = '甲乙丙丁戊己庚辛壬癸'
const ZHI_ORDER = '子丑寅卯辰巳午未申酉戌亥'

/** 六十甲子序（甲子 = 0）。 */
function jiaZiIndex(ganZhi: string): number {
  const g = GAN_ORDER.indexOf(ganZhi[0])
  const z = ZHI_ORDER.indexOf(ganZhi[1])
  for (let i = 0; i < 60; i++) if (i % 10 === g && i % 12 === z) return i
  throw new Error(`非六十甲子：${ganZhi}`)
}

/** 以年柱干支與西曆年推「立春年」（用於三元）。 */
function lichunYear(solarYear: number, yearGanZhi: string): number {
  const idx = jiaZiIndex(yearGanZhi)
  for (const y of [solarYear, solarYear - 1]) {
    if ((((y - 4) % 60) + 60) % 60 === idx) return y
  }
  throw new Error(`年柱 ${yearGanZhi} 與西曆年 ${solarYear} 不符`)
}

/** 不用 ctx：不碰 rng，也不碰 now。 */
function cast(input: BirthInput): HeluoChart {
  const m = TRUE_SOLAR_RE.exec(input.trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const [hour, minute] = input.timeKnown ? [Number(m[4]), Number(m[5])] : [12, 0]

  const ec = Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar()
  ec.setSect(1)
  const yearP = ec.getYearGan() + ec.getYearZhi()
  const monthP = ec.getMonthGan() + ec.getMonthZhi()
  const dayP = ec.getDayGan() + ec.getDayZhi()
  const hourP = ec.getTimeGan() + ec.getTimeZhi()

  if (!input.timeKnown) {
    return { timeKnown: false, pillars: { year: yearP, month: monthP, day: dayP, hour: null }, reading: null }
  }

  const numbers = [yearP, monthP, dayP, hourP].flatMap(numberOf)
  const heavenTotal = numbers.filter((n) => n % 2 === 1).reduce((a, b) => a + b, 0)
  const earthTotal = numbers.filter((n) => n % 2 === 0).reduce((a, b) => a + b, 0)
  const heavenDigit = reduceNumber(heavenTotal, 25)
  const earthDigit = reduceNumber(earthTotal, 30)

  // 陽男陰女：年柱天干陰陽（立春換年）與性別同
  const heavenUpper = YANG_GAN.includes(yearP[0]) === (input.gender === 'male')
  const yuan = yuanOfYear(lichunYear(year, yearP))
  const jiWu = wuJiTrigram(yuan, input.gender, heavenUpper)
  const toTrigram = (d: number): TrigramName => (d === 5 ? jiWu : LUOSHU_TRIGRAM[d])
  const heavenTrigram = toTrigram(heavenDigit)
  const earthTrigram = toTrigram(earthDigit)

  const upper = heavenUpper ? heavenTrigram : earthTrigram
  const lower = heavenUpper ? earthTrigram : heavenTrigram
  const xLines = [...trigramLines(lower), ...trigramLines(upper)] as Lines
  const xiantian = toHexagram(xLines)

  const hourZhi = hourP[1] as HeluoZhi
  const position = yuanTangPosition(xLines, hourZhi)

  // 後天：元堂爻變，上下卦對調
  const changed = flip(xLines, position)
  const hLines = [...changed.slice(3), ...changed.slice(0, 3)] as Lines

  return {
    timeKnown: true,
    pillars: { year: yearP, month: monthP, day: dayP, hour: hourP },
    reading: {
      numbers,
      heavenTotal,
      earthTotal,
      heavenDigit,
      earthDigit,
      yuan,
      heavenTrigram,
      earthTrigram,
      heavenUpper,
      xiantian,
      yuanTang: { position, branch: hourZhi },
      houtian: toHexagram(hLines),
    },
  }
}

function annotate(chart: HeluoChart, focus: Focus): Fact[] {
  const r = chart.reading
  if (!r) return []
  const topics = [focus.topic]
  const xt = hexagramByName(r.xiantian.name)
  const ht = hexagramByName(r.houtian.name)
  const yao = xt.yao[r.yuanTang.position - 1]
  return [
    {
      id: `heluo.xiantian.${xt.name}.judgment`,
      statement: xt.judgment,
      source: `河洛理數·先天命卦·${xt.name}卦·卦辭（周易經文）`,
      polarity: null,
      topics,
    },
    {
      id: `heluo.yuantang.${xt.name}.yao.${yao.position}`,
      statement: yao.text,
      source: `河洛理數·元堂爻·${xt.name}卦·${yao.label}（周易經文）`,
      polarity: null,
      topics,
    },
    {
      id: `heluo.houtian.${ht.name}.judgment`,
      statement: ht.judgment,
      source: `河洛理數·後天命卦·${ht.name}卦·卦辭（周易經文）`,
      polarity: null,
      topics,
    },
  ]
}

export const heluo: Engine<BirthInput, HeluoChart> = {
  id: 'heluo',
  kind: 'natal',
  version: '1.0.0',
  school: {
    library: 'lunar-javascript（四柱）',
    solarTime: '真太陽時；年柱立春換年、月柱依節',
    lateZi: 'sect=1：23:00 起即入次日子時，日柱與時柱皆按次日（同 bazi）',
    numbers:
      '天干取洛書納甲數（甲壬六、乙癸二、庚三、辛四、丙八、丁七、戊一、己九）、地支取河圖生成數（一奇一偶）；奇數和為天數、偶數和為地數；天數過 25 減 25、地數過 30 減 30，餘數取個位，個位 0 視為 5',
    heavenEarth: '陽年男、陰年女：天數卦在上、地數卦在下；陰年男、陽年女：地數卦在上、天數卦在下',
    wuJi:
      '5 寄宮依三元（1864–1923 上元、1924–1983 中元、1984–2043 下元，以立春年計）：上元男艮女坤；中元陽男陰女艮、陰男陽女坤；下元男離女兌',
    yuanTang:
      '陽時（子至巳）先取陽爻自子起納，陰時（午至亥）先取陰爻自午起納，不足再取另一類爻，皆自下而上；本類爻僅一爻時該爻納兩支，其餘四支依序納另一類爻',
    houtian: '先天卦元堂爻變陰陽，再上下卦對調',
    timeUnknown: '時辰不詳：不起卦（reading 為 null），不產生斷語',
    text: '斷語取《周易》經文：先天命卦卦辭、元堂爻辭、後天命卦卦辭；未納入《河洛理數》歲運與流年斷語（資料未取得）',
  },
  cast,
  annotate,
}
