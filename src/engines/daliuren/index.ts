import { Solar } from 'lunar-javascript'
import type { Engine, Fact, Focus, QuestionInput, Topic } from '@/core/types'
import {
  AUSPICIOUS_GENERALS, FANYIN_TEXT, GENERAL_TEXT, GE_TEXT, KE_TI_TEXT, LEISHEN, SEQ_TEXT,
} from '@/data/daliuren'
import type { DaliurenText, GeName, SeqName } from '@/data/daliuren'
import { ZHI, buildCore, wuxingKe, wuxingOf, yima, zhiAt } from './chart'
import type { DaliurenCore, Gan, General, Zhi } from './chart'

export * from './chart'

export interface DaliurenChart extends DaliurenCore {
  /** 占問地的當地時間 'YYYY-MM-DD HH:mm' */
  localTime: string
  /** 日干支（23 點換日） */
  dayGanZhi: string
  /** 定月將所依的上一個中氣（簡體，同 lunar-javascript） */
  zhongqi: string
}

/** 中氣 → 月將：雨水亥 春分戌 … 大寒子（太陽過宮） */
const YUE_JIANG: Record<string, Zhi> = {
  雨水: '亥', 春分: '戌', 谷雨: '酉', 小满: '申', 夏至: '未', 大暑: '午',
  处暑: '巳', 秋分: '辰', 霜降: '卯', 小雪: '寅', 冬至: '丑', 大寒: '子',
  YU_SHUI: '亥', DONG_ZHI: '丑', DA_HAN: '子',
}

interface WallClock {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

/** UTC 瞬間 → 指定時區的牆上時間 */
function wallClock(date: Date, timeZone: string): WallClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return {
    year: get('year'), month: get('month'), day: get('day'),
    hour: get('hour'), minute: get('minute'), second: get('second'),
  }
}

const lunarAt = (w: WallClock) => Solar.fromYmdHms(w.year, w.month, w.day, w.hour, w.minute, w.second).getLunar()
const pad = (n: number) => String(n).padStart(2, '0')

/** 時（0–23）→ 時支；23 點起算子時 */
export function hourZhi(hour: number): Zhi {
  return zhiAt(Math.floor((hour + 1) / 2))
}

/** 月將：lunar-javascript 的節氣時刻為北京時間，故以該瞬間的北京牆上時間查上一個中氣。 */
export function yueJiangAt(date: Date): { zhongqi: string; yueJiang: Zhi } {
  const zhongqi = lunarAt(wallClock(date, 'Asia/Shanghai')).getPrevQi().getName()
  const yueJiang = YUE_JIANG[zhongqi]
  if (!yueJiang) throw new Error(`不認得的中氣：${zhongqi}`)
  return { zhongqi, yueJiang }
}

/** 不使用 ctx（亂數與現在時間）：結果只由 askedAt 與 timezone 決定。 */
function cast(input: QuestionInput): DaliurenChart {
  const date = new Date(input.askedAt)
  if (Number.isNaN(date.getTime())) throw new Error(`askedAt 不是有效時間：${input.askedAt}`)
  const local = wallClock(date, input.timezone)
  const dayGanZhi = lunarAt(local).getDayInGanZhiExact()
  const { zhongqi, yueJiang } = yueJiangAt(date)
  const core = buildCore({
    dayGan: dayGanZhi[0] as Gan,
    dayZhi: dayGanZhi[1] as Zhi,
    hourZhi: hourZhi(local.hour),
    yueJiang,
  })
  const localTime = `${local.year}-${pad(local.month)}-${pad(local.day)} ${pad(local.hour)}:${pad(local.minute)}`
  return { ...core, localTime, dayGanZhi, zhongqi }
}

const sameSet = (zhis: Zhi[], set: string) => zhis.every((z) => set.includes(z))

/** 課格（依《六壬指南》卷一心印賦原注的定義） */
function geNames(chart: DaliurenChart): GeName[] {
  const zhis = chart.chuan.map((c) => c.zhi)
  const [chu] = chart.chuan
  const rules: [GeName, boolean][] = [
    ['曲直', sameSet(zhis, '亥卯未')],
    ['從革', sameSet(zhis, '巳酉丑')],
    ['炎上', sameSet(zhis, '寅午戌')],
    ['潤下', sameSet(zhis, '申子辰')],
    ['稼穡', sameSet(zhis, '辰戌丑未')],
    ['三交', sameSet(zhis, '子午卯酉')],
    ['玄胎', sameSet(zhis, '寅申巳亥')],
    ['高蓋乘軒', zhis.join('') === '午卯子'],
    ['斫輪', chu.zhi === '卯' && chu.on === '申'],
    ['鑄印', chu.zhi === '戌' && chu.on === '巳'],
    ['官爵', chu.zhi === yima(chart.dayZhi)],
    ['富貴', chu.general === '貴人'],
    ['無祿', chart.ke.every((k) => k.relation === '上剋下')],
    ['絕嗣', chart.ke.every((k) => k.relation === '下賊上')],
  ]
  return rules.filter(([, hit]) => hit).map(([name]) => name)
}

/** 三傳天將吉凶次序、貴人順逆、日辰生剋 */
function seqNames(chart: DaliurenChart): SeqName[] {
  const good = chart.chuan.map((c) => AUSPICIOUS_GENERALS.has(c.general))
  const [first, , last] = good
  const out: SeqName[] = []
  if (good.every((g) => !g)) out.push('上下皆凶')
  else if (good.every(Boolean)) out.push('始終俱吉')
  else if (!first && last) out.push('先凶後吉')
  else if (first && !last) out.push('始吉終凶')
  out.push(chart.guirenDirection === '順' ? '貴順' : '貴逆')
  const gan = wuxingOf(chart.dayGan)
  const zhi = wuxingOf(chart.dayZhi)
  if (wuxingKe(zhi, gan)) out.push('辰剋日')
  if (wuxingKe(gan, zhi)) out.push('日剋辰')
  return out
}

/** 某天將所臨的地盤支 */
function generalOn(chart: DaliurenChart, g: General): Zhi {
  const upper = ZHI.find((z) => chart.generals[z] === g) as Zhi
  return ZHI[chart.tianpan.indexOf(upper)]
}

function fact(id: string, entry: DaliurenText, topics: Topic[]): Fact {
  return { id, statement: entry.text, source: entry.source, polarity: entry.polarity, topics }
}

function annotate(chart: DaliurenChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const out: Fact[] = []
  const push = (id: string, entry: DaliurenText | null | undefined) => {
    if (entry) out.push(fact(`daliuren.${id}`, entry, topics))
  }

  KE_TI_TEXT[chart.keTi].forEach((entry, i) => push(`ke.${chart.keTi}.${i}`, entry))
  // 返吟有剋：課體依賊剋法，另加返吟總斷（無依本身即返吟總斷）
  if (chart.method === '返吟' && chart.keTi !== '無依') push('ke.返吟', FANYIN_TEXT)
  for (const name of geNames(chart)) push(`ge.${name}`, GE_TEXT[name])
  for (const name of seqNames(chart)) push(`seq.${name}`, SEQ_TEXT[name])

  const [chu] = chart.chuan
  push(`jiang.${chu.general}`, GENERAL_TEXT[chu.general].general)
  push(`jiang.${chu.general}.${chu.on}`, GENERAL_TEXT[chu.general].on[chu.on])

  const leishen = LEISHEN[focus.topic]
  const leishenOn = generalOn(chart, leishen)
  push(`leishen.${focus.topic}.${leishen}.${leishenOn}`, GENERAL_TEXT[leishen].on[leishenOn])
  return out
}

export const daliuren: Engine<QuestionInput, DaliurenChart> = {
  id: 'daliuren',
  kind: 'divination',
  version: '1.0.0',
  school: {
    calendar: '日干支以占問地當地時間計，23 點換日；占時依當地時間，23 點起子時',
    yueJiang: '月將逢中氣換將（雨水亥將…大寒子將），以北京時間的中氣時刻比對',
    guiren: '貴人俗例：甲戊庚牛羊、乙己鼠猴鄉、丙丁豬雞位、壬癸蛇兔藏、六辛逢馬虎（前晝後夜）',
    dayNight: '占時卯至申用晝貴，酉至寅用夜貴',
    direction: '貴人臨地盤亥至辰順行，臨巳至戌逆行',
    sanchuan: '九宗門：伏吟、返吟、賊剋（重審、元首）、比用（知一）、涉害、八專、遙剋、別責、昴星，依此序判定',
    shehai: '涉害深淺：自所臨地盤前行至本家，兩端不計，地盤支與寄干併計；下賊上數剋此神者，上剋下數此神所剋者；深淺同取孟（見機）、仲（察微），再同則剛日干上、柔日支上（綴瑕）',
    maoxing: '昴星：剛日取天盤酉下地盤之上神（虎視轉蓬），柔日取天盤酉所臨之地盤（冬蛇掩目）',
    bieze: '別責：剛日取干合之寄宮上神，柔日取支三合前一位，中末傳皆干上',
    bazhuan: '八專：陽日干上順數三位，陰日第四課上神逆數三位，中末傳皆干上',
    fuyin: '伏吟：有剋取剋，無剋剛日干上、柔日支上；中傳取初傳所刑，自刑則改取支上或干上；末傳取中傳所刑，自刑或刑回初傳則取中傳之冲',
    fanyin: '返吟：有剋依賊剋法；無剋（無依）初傳日支驛馬、中傳支上、末傳干上',
    leishen: '類神：感情六合、事業貴人、財運青龍、健康白虎、學業朱雀、其他貴人',
    ge: '課格依《六壬指南》心印賦原注：三合局、三交、玄胎、高蓋乘軒、斫輪、鑄印、驛馬發用為官爵、貴人發用為富貴、四上剋下無祿、四下賊上絕嗣',
  },
  cast,
  annotate,
}
