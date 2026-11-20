import { Solar } from 'lunar-javascript'
import type { JieQi, Lunar } from 'lunar-javascript'
import type { Engine, Fact, Focus, QuestionInput, Topic } from '@/core/types'
import { qimenText } from '@/data/qimen'
import { BRANCHES, ganzhiIndex, plateFromJu } from './plate'
import type { Branch, Door, Dun, God, PalaceNo, QimenPalace, QimenPlate, Stem, Star } from './plate'

export type { Branch, Door, Dun, God, PalaceNo, QimenPalace, QimenPlate, Stem, Star } from './plate'
export { ganzhiIndex, plateFromJu, xunShouOf } from './plate'

export type Yuan = '上元' | '中元' | '下元'

export interface QimenChart extends QimenPlate {
  /** 提問地當地民用時間 'YYYY-MM-DD HH:mm' */
  local: string
  dayGanzhi: string
  /** 起局所用節氣（提問瞬間之前最近的一個節氣，含中氣） */
  jieqi: string
  /** 該節氣交節時刻（北京時間，lunar-javascript 計算） */
  jieqiAt: string
  /** 日干支的符頭（甲或己日） */
  futou: string
  yuan: Yuan
  /** 時辰旬空兩支 */
  kong: [Branch, Branch]
  kongPalaces: PalaceNo[]
  /** 時支驛馬 */
  horse: Branch
  horsePalace: PalaceNo
}

/** 節氣 → [陰陽遁, 上中下三元局數]。《奇門遁甲統宗》卷一「陰陽二遁順逆起例」。 */
const JU_TABLE: Record<string, [Dun, ...number[]]> = {
  冬至: ['陽', 1, 7, 4], 小寒: ['陽', 2, 8, 5], 大寒: ['陽', 3, 9, 6],
  立春: ['陽', 8, 5, 2], 雨水: ['陽', 9, 6, 3], 驚蟄: ['陽', 1, 7, 4],
  春分: ['陽', 3, 9, 6], 清明: ['陽', 4, 1, 7], 穀雨: ['陽', 5, 2, 8],
  立夏: ['陽', 4, 1, 7], 小滿: ['陽', 5, 2, 8], 芒種: ['陽', 6, 3, 9],
  夏至: ['陰', 9, 3, 6], 小暑: ['陰', 8, 2, 5], 大暑: ['陰', 7, 1, 4],
  立秋: ['陰', 2, 5, 8], 處暑: ['陰', 1, 4, 7], 白露: ['陰', 9, 3, 6],
  秋分: ['陰', 7, 1, 4], 寒露: ['陰', 6, 9, 3], 霜降: ['陰', 5, 8, 2],
  立冬: ['陰', 6, 9, 3], 小雪: ['陰', 5, 8, 2], 大雪: ['陰', 4, 7, 1],
}

/** lunar-javascript 輸出的簡體節氣名 */
const JIEQI_TRAD: Record<string, string> = {
  惊蛰: '驚蟄', 谷雨: '穀雨', 小满: '小滿', 芒种: '芒種', 处暑: '處暑',
  DONG_ZHI: '冬至', XIAO_HAN: '小寒', DA_HAN: '大寒', LI_CHUN: '立春', YU_SHUI: '雨水', JING_ZHE: '驚蟄', DA_XUE: '大雪',
}

const YUAN_BY_BRANCH: readonly Yuan[] = ['上元', '下元', '中元'] // 子午卯酉、辰戌丑未、寅申巳亥 依 branch % 3 對應

/** 地支 → 所在宮（子坎、丑寅艮、卯震、辰巳巽、午離、未申坤、酉兌、戌亥乾） */
const BRANCH_PALACE: readonly PalaceNo[] = [1, 8, 8, 3, 4, 4, 9, 2, 2, 7, 6, 6]

/** 驛馬：申子辰馬在寅、寅午戌馬在申、巳酉丑馬在亥、亥卯未馬在巳 */
const HORSE: readonly Branch[] = ['寅', '亥', '申', '巳']

/** UTC 瞬間 → 指定時區的年月日時分秒。 */
function zonedParts(instant: string, timeZone: string) {
  const date = new Date(instant)
  if (Number.isNaN(date.getTime())) throw new Error(`askedAt 不是有效時間：${instant}`)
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
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), mi: get('minute'), s: get('second') }
}

function lunarAt(instant: string, timeZone: string): Lunar {
  const p = zonedParts(instant, timeZone)
  return Solar.fromYmdHms(p.y, p.m, p.d, p.h, p.mi, p.s).getLunar()
}

/** 此刻之前最近的節或中氣（以交節時刻比，含當下）。 */
function prevJieQi(lunar: Lunar): JieQi {
  const jie = lunar.getPrevJie()
  const qi = lunar.getPrevQi()
  return jie.getSolar().isAfter(qi.getSolar()) ? jie : qi
}

const pad = (n: number) => String(n).padStart(2, '0')

/** 拆補法定元：日干支往前找最近的甲或己日為符頭，符頭地支子午卯酉上元、寅申巳亥中元、辰戌丑未下元。 */
export function yuanOf(dayGanzhi: string): { futou: string; yuan: Yuan } {
  const i = ganzhiIndex(dayGanzhi)
  const f = i - (i % 5)
  const futou = '甲己'[(f / 5) % 2] + BRANCHES[f % 12]
  return { futou, yuan: YUAN_BY_BRANCH[(f % 12) % 3] }
}

export function juOf(jieqi: string, yuan: Yuan): { dun: Dun; ju: number } {
  const row = JU_TABLE[jieqi]
  if (!row) throw new Error(`不認得的節氣：${jieqi}`)
  const [dun, ...jus] = row
  return { dun, ju: jus[['上元', '中元', '下元'].indexOf(yuan)] }
}

/** 不使用 ctx（亂數與現在時間）：結果只由 askedAt 與 timezone 決定。 */
function cast(input: QuestionInput): QimenChart {
  const p = zonedParts(input.askedAt, input.timezone)
  const local = lunarAt(input.askedAt, input.timezone)
  // 節氣以瞬間比較：lunar-javascript 的節氣時刻為北京時間，故用北京時間查
  const prev = prevJieQi(lunarAt(input.askedAt, 'Asia/Shanghai'))
  const jieqi = JIEQI_TRAD[prev.getName()] ?? prev.getName()

  const dayGanzhi = local.getDayInGanZhiExact()
  const hour = local.getTimeInGanZhi()
  const { futou, yuan } = yuanOf(dayGanzhi)
  const { dun, ju } = juOf(jieqi, yuan)
  const plate = plateFromJu(dun, ju, hour)

  const h = ganzhiIndex(hour)
  const xunStart = h - (h % 10)
  const kong: [Branch, Branch] = [BRANCHES[(xunStart + 10) % 12], BRANCHES[(xunStart + 11) % 12]]
  const hourBranch = BRANCHES.indexOf(hour[1] as Branch)
  const horse = HORSE[hourBranch % 4]

  return {
    ...plate,
    local: `${p.y}-${pad(p.m)}-${pad(p.d)} ${pad(p.h)}:${pad(p.mi)}`,
    dayGanzhi,
    jieqi,
    jieqiAt: prev.getSolar().toYmdHms(),
    futou,
    yuan,
    kong,
    kongPalaces: [...new Set(kong.map((b) => BRANCH_PALACE[BRANCHES.indexOf(b)]))],
    horse,
    horsePalace: BRANCH_PALACE[BRANCHES.indexOf(horse)],
  }
}

// ---------- annotate ----------

type Wuxing = '木' | '火' | '土' | '金' | '水'
const PALACE_WUXING: readonly Wuxing[] = ['水', '土', '木', '木', '土', '金', '金', '土', '火']
const DOOR_WUXING: Record<Door, Wuxing> = {
  休門: '水', 生門: '土', 傷門: '木', 杜門: '木', 景門: '火', 死門: '土', 驚門: '金', 開門: '金',
}
/** 剋：木剋土、土剋水、水剋火、火剋金、金剋木 */
const KE: Record<Wuxing, Wuxing> = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' }

/** 六儀擊刑：天盤六儀落此宮即擊刑（《煙波釣叟歌》；《奇門遁甲統宗》卷一「六儀擊刑」）。 */
const JIXING: Partial<Record<Stem, PalaceNo>> = { 戊: 3, 己: 2, 庚: 8, 辛: 9, 壬: 4, 癸: 4 }

/** 三奇入墓，依《煙波釣叟歌》：丙墓戌（乾六）、乙臨六、丁臨八。 */
const RUMU: Partial<Record<Stem, PalaceNo>> = { 乙: 6, 丙: 6, 丁: 8 }

/** 十干克應：天盤干 + 地盤干 → 格名（《煙波釣叟歌》；甲以六戊代）。 */
const STEM_PAIRS: Record<string, string> = {
  戊丙: '青龍返首', 丙戊: '飛鳥跌穴',
  癸丁: '螣蛇夭矯', 丁癸: '朱雀投江', 乙辛: '青龍逃走', 辛乙: '白虎猖狂',
  庚丙: '太白入熒', 丙庚: '熒入太白',
  庚癸: '大格', 庚己: '刑格', 庚壬: '上格',
}

/** 三遁：門 + 天盤干 + 地盤干或八神 */
const DUN_PATTERNS: { name: string; door: Door; heaven: Stem; earth?: Stem; god?: God }[] = [
  { name: '天遁', door: '生門', heaven: '丙', earth: '丁' },
  { name: '地遁', door: '開門', heaven: '乙', earth: '己' },
  { name: '人遁', door: '休門', heaven: '丁', god: '太陰' },
]

type Locator = (chart: QimenChart) => PalaceNo[]

const byDoor = (door: Door): Locator => (c) => c.palaces.filter((p) => p.door === door).map((p) => p.palace)
const byStar = (star: Star): Locator => (c) => c.palaces.filter((p) => p.stars.includes(star)).map((p) => p.palace)
const byGod = (god: God): Locator => (c) => c.palaces.filter((p) => p.god === god).map((p) => p.palace)
const byHeavenStem = (stem: Stem): Locator => (c) =>
  c.palaces.filter((p) => p.heaven.includes(stem)).map((p) => p.palace)

/** 用神：依問題類別取宮（寫死規則，見 school.yongshen）。 */
const YONGSHEN: Record<Topic, Locator[]> = {
  事業: [byDoor('開門')],
  財運: [byDoor('生門'), byHeavenStem('戊')],
  感情: [byGod('六合'), byHeavenStem('乙'), byHeavenStem('庚')],
  健康: [byStar('天芮')],
  學業: [byDoor('景門'), byStar('天輔')],
  其他: [(c) => [c.zhiFuPalace], (c) => [c.zhiShiPalace]],
}

function fact(id: string, key: string, topics: Topic[]): Fact {
  const t = qimenText(key)
  return { id, statement: t.text, source: t.source, polarity: t.polarity, topics }
}

/** 該宮成立的格局名 */
export function palacePatterns(p: QimenPalace): string[] {
  const found: string[] = []
  if (p.door && KE[DOOR_WUXING[p.door]] === PALACE_WUXING[p.palace - 1]) found.push('門迫')
  if (p.heaven.some((s) => JIXING[s] === p.palace)) found.push('擊刑')
  if (p.heaven.some((s) => RUMU[s] === p.palace)) found.push('入墓')
  for (const h of p.heaven) {
    for (const e of p.earth) {
      const name = STEM_PAIRS[h + e]
      if (name && !found.includes(name)) found.push(name)
    }
  }
  for (const d of DUN_PATTERNS) {
    const lower = d.earth ? p.earth.includes(d.earth) : p.god === d.god
    if (p.door === d.door && p.heaven.includes(d.heaven) && lower) found.push(d.name)
  }
  return found
}

const STAR_HOME: Record<Star, PalaceNo> = {
  天蓬: 1, 天芮: 2, 天沖: 3, 天輔: 4, 天禽: 2, 天心: 6, 天柱: 7, 天任: 8, 天英: 9,
}

/** 全盤伏吟（值符星在本宮）、返吟（值符星在對宮）；天禽以寄宮坤二論。 */
export function chartPatterns(c: QimenPlate): string[] {
  const home = STAR_HOME[c.zhiFu]
  if (home === c.zhiFuPalace) return ['伏吟']
  if (home + c.zhiFuPalace === 10) return ['返吟']
  return []
}

function palaceFacts(p: QimenPalace, topics: Topic[]): Fact[] {
  const tag = `p${p.palace}`
  const facts: Fact[] = []
  // 天芮宮帶天禽（中五寄坤），兩星都要出斷語。
  for (const star of p.stars) {
    facts.push(fact(`qimen.star.${star}.${tag}`, `star.${star}`, topics))
    facts.push(fact(`qimen.starclass.${star}.${tag}`, `starclass.${star}`, topics))
  }
  if (p.door) facts.push(fact(`qimen.door.${p.door}.${tag}`, `door.${p.door}`, topics))
  if (p.god) facts.push(fact(`qimen.god.${p.god}.${tag}`, `god.${p.god}`, topics))
  for (const name of palacePatterns(p)) facts.push(fact(`qimen.pattern.${name}.${tag}`, `pattern.${name}`, topics))
  return facts
}

function annotate(chart: QimenChart, focus: Focus): Fact[] {
  const topics = [focus.topic]
  const targets = [...new Set(YONGSHEN[focus.topic].flatMap((locate) => locate(chart)))]
  const facts = chartPatterns(chart).map((name) => fact(`qimen.pattern.${name}`, `pattern.${name}`, topics))
  for (const n of targets) facts.push(...palaceFacts(chart.palaces[n - 1], topics))
  return facts
}

export const qimen: Engine<QuestionInput, QimenChart> = {
  id: 'qimen',
  kind: 'divination',
  version: '1.1.0',
  school: {
    method: '時家奇門，轉盤',
    ju: '拆補法：交節時刻起換節氣；符頭（甲己日）地支子午卯酉上元、寅申巳亥中元、辰戌丑未下元',
    calendar: '提問地民用時（不校真太陽時）；23 點換日（晚子時算次日）；節氣時刻取 lunar-javascript',
    center: '中五天禽、地盤干寄坤二；天禽隨天芮；旬首在中五時值符天禽、值使死門',
    gods: '八神：值符、螣蛇、太陰、六合、白虎、玄武、九地、九天；陽遁順時針、陰遁逆時針',
    pairs: '十干克應只取《煙波釣叟歌》有名之格；甲加丙之「甲」以天盤六戊代',
    rumu: '三奇入墓依《煙波釣叟歌》：乙、丙臨乾六，丁臨艮八',
    jixing: '六儀擊刑看天盤：戊三、己二、庚八、辛九、壬四、癸四',
    yongshen: '事業開門；財運生門與天盤戊；感情六合與天盤乙、庚；健康天芮；學業景門與天輔；其他值符、值使所到之宮',
  },
  cast,
  annotate,
}
