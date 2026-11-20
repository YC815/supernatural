import { Solar } from 'lunar-javascript'
import type { BirthInput, Engine, Fact, Focus, Polarity } from '@/core/types'
import { xiuByName } from '@/data/xiu'
import type { XiuName } from '@/data/xiu'

export interface XiuStar {
  name: XiuName
  /** 七曜 */
  element: string
  /** 禽星 */
  animal: string
  luck: '吉' | '兇'
}

/** 宿曜經（日本宿曜道）二十七宿，依經文序：昴起、不含牛宿。 */
const SUKUYO_27: readonly XiuName[] = [
  '昴', '畢', '觜', '參', '井', '鬼', '柳', '星', '張', '翼', '軫', '角', '亢', '氐', '房',
  '心', '尾', '箕', '斗', '女', '虛', '危', '室', '壁', '奎', '婁', '胃',
]

/** 宿曜經「月宿表」：農曆各月一日所當之宿（正月室、二月奎…十二月虛）。 */
const SUKUYO_MONTH_START: readonly XiuName[] = [
  '室', '奎', '胃', '畢', '參', '鬼', '張', '角', '氐', '心', '斗', '虛',
]

export interface XiuChart {
  /** 出生日（西曆，取真太陽時的日期），'YYYY-MM-DD' */
  date: string
  /** 本命宿：出生日的值日星宿 */
  primary: XiuStar
  /** 宿曜經法（農曆月日起宿）的對照結果；僅供參考，不用於斷語 */
  sukuyo: {
    lunarMonth: number
    lunarDay: number
    leapMonth: boolean
    /** 宿曜經二十七宿之一 */
    name: XiuName
  }
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}$/

/** lunar-javascript 回傳簡體宿名。 */
const SIMPLIFIED: Record<string, string> = { 毕: '畢', 参: '參', 张: '張', 轸: '軫', 娄: '婁', 虚: '虛' }

function star(name: string): XiuStar {
  const x = xiuByName(SIMPLIFIED[name] ?? name)
  return { name: x.name, element: x.element, animal: x.animal, luck: x.luck }
}

/** 宿曜經：農曆 m 月 d 日 → 二十七宿。閏月與本月同算。 */
export function sukuyoMansion(lunarMonth: number, lunarDay: number): XiuName {
  const start = SUKUYO_27.indexOf(SUKUYO_MONTH_START[lunarMonth - 1])
  return SUKUYO_27[(start + lunarDay - 1) % 27]
}

/** 只看日期，不看時辰；不用 ctx。 */
function cast(input: BirthInput): XiuChart {
  const m = DATE_RE.exec(input.trueSolar)
  if (!m) throw new Error(`trueSolar 格式錯誤：${input.trueSolar}`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  // lunar-javascript 型別宣告缺 getXiu
  const lunar = Solar.fromYmd(y, mo, d).getLunar() as ReturnType<Solar['getLunar']> & { getXiu(): string }
  const lm = lunar.getMonth()
  return {
    date: `${m[1]}-${m[2]}-${m[3]}`,
    primary: star(lunar.getXiu()),
    sukuyo: {
      lunarMonth: Math.abs(lm),
      lunarDay: lunar.getDay(),
      leapMonth: lm < 0,
      name: sukuyoMansion(Math.abs(lm), lunar.getDay()),
    },
  }
}

const POLARITY: Record<XiuStar['luck'], Polarity> = { 吉: '吉', 兇: '凶' }

function annotate(chart: XiuChart, focus: Focus): Fact[] {
  const p = chart.primary
  const entry = xiuByName(p.name)
  return [
    {
      id: `xiu.zhiri.${p.name}`,
      statement: entry.song,
      source: `二十八宿吉凶歌·${p.name}${p.element}${p.animal}`,
      polarity: POLARITY[p.luck],
      topics: [focus.topic],
    },
  ]
}

export const xiu: Engine<BirthInput, XiuChart> = {
  id: 'xiu',
  kind: 'natal',
  version: '1.0.0',
  school: {
    primary: '以出生日的值日星宿為本命宿（中式七曜禽星，二十八宿含牛宿，與星期七曜相配）',
    library: 'lunar-javascript getXiu',
    dayBoundary: '西曆日 00:00 換日（以真太陽時的日期為準）；時辰不影響結果，時辰不詳亦同',
    sukuyo:
      '宿曜經法（日本宿曜道，二十七宿）：農曆月一日起宿（正月室、二月奎、三月胃、四月畢、五月參、六月鬼、七月張、八月角、九月氐、十月心、十一月斗、十二月虛），逐日順數；閏月同本月。僅列於 chart.sukuyo，不用於斷語',
    text: '二十八宿吉凶歌（通書），依值日星宿取歌',
  },
  cast,
  annotate,
}
