/**
 * 吠陀占星（Jyotish）本命盤。
 *
 * - 回歸黃經沿用 src/core/astro 的 computeChart（astronomy-engine），換算見 ./sidereal（Lahiri）。
 * - 九曜：日月火水木金土＋羅睺（平均升交點，Meeus 第 47 章）＋計都（羅睺 +180°）。
 * - 上升（Lagna）、整宮制（whole sign）、星宿（nakshatra）與 pada、D9 navamsa、Vimshottari 大運。
 * - 時辰不詳：不算上升與宮位（同 src/engines/natal 慣例），其餘照算。
 */
import { SIGNS, SIGN_RULER, computeChart, norm360, type SignName } from '@/core/astro'
import type { BirthInput, Engine, Fact, Focus, Polarity, Topic } from '@/core/types'
import {
  BJ_SIGNS,
  DASA_TEXT,
  HOUSE_TEXT,
  MOON_SIGN_TEXT,
  NAKSHATRA_TEXT,
  signText,
  type BJPlanet,
  type BJText,
  type NakshatraId,
} from '@/data/jyotish'
import { NAKSHATRA_SPAN, nakshatraLord, vimshottari, type GrahaId, type Vimshottari } from './dasha'
import { lahiriAyanamsa, toSiderealMean, toSiderealTrue } from './sidereal'

export type { GrahaId, Vimshottari } from './dasha'

export const GRAHAS: readonly GrahaId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
]

export const GRAHA_ZH: Record<GrahaId, string> = {
  Sun: '太陽',
  Moon: '月亮',
  Mars: '火星',
  Mercury: '水星',
  Jupiter: '木星',
  Venus: '金星',
  Saturn: '土星',
  Rahu: '羅睺',
  Ketu: '計都',
}

export const RASHI = [
  'Mesha',
  'Vrishabha',
  'Mithuna',
  'Karka',
  'Simha',
  'Kanya',
  'Tula',
  'Vrischika',
  'Dhanu',
  'Makara',
  'Kumbha',
  'Meena',
] as const

export const NAKSHATRAS: readonly NakshatraId[] = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'PurvaPhalguni',
  'UttaraPhalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'PurvaAshadha',
  'UttaraAshadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'PurvaBhadrapada',
  'UttaraBhadrapada',
  'Revati',
]

/** 《宿曜經》二十七宿對照（略去牛宿）。 */
export const NAKSHATRA_ZH: Record<NakshatraId, string> = {
  Ashwini: '婁',
  Bharani: '胃',
  Krittika: '昴',
  Rohini: '畢',
  Mrigashira: '觜',
  Ardra: '參',
  Punarvasu: '井',
  Pushya: '鬼',
  Ashlesha: '柳',
  Magha: '星',
  PurvaPhalguni: '張',
  UttaraPhalguni: '翼',
  Hasta: '軫',
  Chitra: '角',
  Swati: '亢',
  Vishakha: '氐',
  Anuradha: '房',
  Jyeshtha: '心',
  Mula: '尾',
  PurvaAshadha: '箕',
  UttaraAshadha: '斗',
  Shravana: '女',
  Dhanishta: '虛',
  Shatabhisha: '危',
  PurvaBhadrapada: '室',
  UttaraBhadrapada: '壁',
  Revati: '奎',
}

type Planet7 = BJPlanet

/** BPHS 第 3 章：入旺星座與度數。落陷為對宮。 */
const EXALTATION: Record<Planet7, { sign: number; degree: number }> = {
  Sun: { sign: 0, degree: 10 },
  Moon: { sign: 1, degree: 3 },
  Mars: { sign: 9, degree: 28 },
  Mercury: { sign: 5, degree: 15 },
  Jupiter: { sign: 3, degree: 5 },
  Venus: { sign: 11, degree: 27 },
  Saturn: { sign: 6, degree: 20 },
}

/** BPHS 第 3 章：三方旺（moolatrikona）星座與度數範圍 [from, to)。 */
const MOOLATRIKONA: Record<Planet7, { sign: number; from: number; to: number }> = {
  Sun: { sign: 4, from: 0, to: 20 },
  Moon: { sign: 1, from: 3, to: 30 },
  Mars: { sign: 0, from: 0, to: 12 },
  Mercury: { sign: 5, from: 15, to: 20 },
  Jupiter: { sign: 8, from: 0, to: 10 },
  Venus: { sign: 6, from: 0, to: 15 },
  Saturn: { sign: 10, from: 0, to: 20 },
}

const OWN_SIGNS: Record<Planet7, readonly number[]> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
}

export type Dignity = 'exalted' | 'moolatrikona' | 'own' | 'debilitated'

export interface NakshatraPosition {
  /** 0–26 */
  index: number
  id: NakshatraId
  zh: string
  /** 1–4 */
  pada: number
  lord: GrahaId
}

export interface SiderealPoint {
  /** 恆星黃經 0–360 */
  longitude: number
  /** 星座序 0（白羊／Mesha）–11 */
  sign: number
  signName: SignName
  rashi: (typeof RASHI)[number]
  /** 座內度數 0–30 */
  degree: number
  nakshatra: NakshatraPosition
  /** D9 navamsa 星座序 0–11 */
  navamsa: number
  /** D1 與 D9 同座 */
  vargottama: boolean
}

export interface JyotishGraha extends SiderealPoint {
  id: GrahaId
  retrograde: boolean
  /** 整宮制宮位；時辰不詳為 null */
  house: number | null
  /** 七曜才有；羅睺計都恆為 null */
  dignity: Dignity | null
}

export interface Bhava {
  /** 1–12 */
  house: number
  sign: number
  signName: SignName
  lord: GrahaId
  occupants: GrahaId[]
}

export interface JyotishChart {
  instant: string
  latitude: number
  longitude: number
  timeKnown: boolean
  /** Lahiri 平均歲差（度） */
  ayanamsa: number
  /** 時辰不詳為 null */
  lagna: SiderealPoint | null
  grahas: Record<GrahaId, JyotishGraha>
  /** 整宮制十二宮；時辰不詳為 null */
  houses: Bhava[] | null
  dasha: Vimshottari
}

function nakshatraOf(lon: number): NakshatraPosition {
  const index = Math.floor(lon / NAKSHATRA_SPAN)
  const id = NAKSHATRAS[index]
  const pada = Math.floor((lon - index * NAKSHATRA_SPAN) / (NAKSHATRA_SPAN / 4)) + 1
  return { index, id, zh: NAKSHATRA_ZH[id], pada, lord: nakshatraLord(index) }
}

function point(longitude: number): SiderealPoint {
  const lon = norm360(longitude)
  const sign = Math.floor(lon / 30)
  const navamsa = Math.floor(lon / (30 / 9)) % 12
  return {
    longitude: lon,
    sign,
    signName: SIGNS[sign],
    rashi: RASHI[sign],
    degree: lon - sign * 30,
    nakshatra: nakshatraOf(lon),
    navamsa,
    vargottama: navamsa === sign,
  }
}

function isPlanet7(g: GrahaId): g is Planet7 {
  return g !== 'Rahu' && g !== 'Ketu'
}

function dignityOf(g: Planet7, sign: number, degree: number): Dignity | null {
  const ex = EXALTATION[g]
  const mt = MOOLATRIKONA[g]
  const inMt = sign === mt.sign && degree >= mt.from && degree < mt.to
  // 月亮、水星的入旺與三方旺同座：三方旺範圍外的前段為入旺
  if (sign === ex.sign && !(inMt || (sign === mt.sign && degree >= mt.to))) return 'exalted'
  if (inMt) return 'moolatrikona'
  if (OWN_SIGNS[g].includes(sign)) return 'own'
  if (sign === (ex.sign + 6) % 12) return 'debilitated'
  return null
}

/** 星座主星（古典七曜）。 */
function signLord(sign: number): Planet7 {
  return SIGN_RULER[SIGNS[sign]]
}

function cast(input: BirthInput, ctx: { now: Date }): JyotishChart {
  const instant = new Date(input.instant)
  const core = computeChart(instant, input.latitude, input.longitude)
  const known = input.timeKnown

  const rahuLon = toSiderealMean(core.bodies.NorthNode.longitude, instant)
  const lons: Record<GrahaId, number> = {
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
    Rahu: rahuLon,
    Ketu: norm360(rahuLon + 180),
  }
  for (const g of GRAHAS.filter(isPlanet7)) lons[g] = toSiderealTrue(core.bodies[g].longitude, instant)

  const lagna = known ? point(toSiderealTrue(core.asc.longitude, instant)) : null
  const houseOf = (sign: number) => (lagna ? ((sign - lagna.sign + 12) % 12) + 1 : null)

  const grahas = {} as Record<GrahaId, JyotishGraha>
  for (const g of GRAHAS) {
    const p = point(lons[g])
    grahas[g] = {
      ...p,
      id: g,
      retrograde: isPlanet7(g) ? core.bodies[g].retrograde : true,
      house: houseOf(p.sign),
      dignity: isPlanet7(g) ? dignityOf(g, p.sign, p.degree) : null,
    }
  }

  const houses = lagna
    ? Array.from({ length: 12 }, (_, i): Bhava => {
        const sign = (lagna.sign + i) % 12
        return {
          house: i + 1,
          sign,
          signName: SIGNS[sign],
          lord: signLord(sign),
          occupants: GRAHAS.filter((g) => grahas[g].sign === sign),
        }
      })
    : null

  return {
    instant: instant.toISOString(),
    latitude: input.latitude,
    longitude: input.longitude,
    timeKnown: known,
    ayanamsa: lahiriAyanamsa(instant),
    lagna,
    grahas,
    houses,
    dasha: vimshottari(grahas.Moon.longitude, instant, ctx.now),
  }
}

// ── annotate ───────────────────────────────────────────────

/** 問題類別 → 主管宮位（Parashara 宮義）。 */
export const TOPIC_BHAVA: Record<Topic, number> = {
  感情: 7,
  事業: 10,
  財運: 2,
  健康: 6,
  學業: 5,
  其他: 1,
}

/** 問題類別 → 主宰星（BPHS bhava karaka 首選）。 */
export const TOPIC_KARAKA: Record<Topic, Planet7> = {
  感情: 'Venus',
  事業: 'Sun',
  財運: 'Jupiter',
  健康: 'Mars',
  學業: 'Jupiter',
  其他: 'Sun',
}

const BOOK = 'Varāhamihira《Brihat Jataka》(N. Chidambaram Iyer 英譯, 1885)'

function stanza(ref: string): string {
  const [chap, st] = ref.split('.')
  return `Chap. ${chap} st. ${st}`
}

function fact(id: string, texts: readonly BJText[], topic: Topic, polarity: Polarity | null = null, note = ''): Fact {
  const refs = [...new Set(texts.map((x) => stanza(x.ref)))].join('、')
  return {
    id,
    statement: texts.map((x) => x.en).join('\n'),
    source: `${BOOK}·${refs}${note}`,
    polarity,
    topics: [topic],
  }
}

function signFact(chart: JyotishChart, g: Planet7, topic: Topic): Fact {
  const sign = chart.grahas[g].sign
  const key = BJ_SIGNS[sign]
  return fact(`jyotish.graha.${g}.sign.${key}`, [signText(g, key)], topic)
}

function houseFact(chart: JyotishChart, g: Planet7, topic: Topic): Fact {
  const house = chart.grahas[g].house!
  return fact(`jyotish.graha.${g}.house.${house}`, HOUSE_TEXT[g][house - 1], topic)
}

/** Brihat Jataka VIII.5 與其注：大運主星落入旺星座為 Poorna（吉）、落陷星座為 Rikta（凶）。 */
function dashaPolarity(chart: JyotishChart, g: Planet7): Polarity | null {
  const sign = chart.grahas[g].sign
  if (sign === EXALTATION[g].sign) return '吉'
  if (sign === (EXALTATION[g].sign + 6) % 12) return '凶'
  return null
}

/** 羅睺、計都無原文：取其所在星座主星（定主星）代行。 */
function dashaFact(chart: JyotishChart, level: 'maha' | 'antar', lord: GrahaId, topic: Topic): Fact {
  const proxy = isPlanet7(lord) ? lord : signLord(chart.grahas[lord].sign)
  const note = isPlanet7(lord) ? '' : `（${GRAHA_ZH[lord]}無原文，取其定主星${GRAHA_ZH[proxy]}之大運斷語）`
  return fact(`jyotish.dasha.${level}.${lord}`, [DASA_TEXT[proxy]], topic, dashaPolarity(chart, proxy), note)
}

function annotate(chart: JyotishChart, focus: Focus): Fact[] {
  const topic = focus.topic
  const facts = new Map<string, Fact>()
  const add = (f: Fact) => {
    if (!facts.has(f.id)) facts.set(f.id, f)
  }

  const moon = chart.grahas.Moon
  add(fact(`jyotish.nakshatra.Moon.${moon.nakshatra.id}`, [NAKSHATRA_TEXT[moon.nakshatra.id]], topic))
  add(signFact(chart, 'Moon', topic))

  if (chart.lagna && chart.houses) {
    const key = BJ_SIGNS[chart.lagna.sign]
    add(fact(`jyotish.lagna.${key}`, [MOON_SIGN_TEXT[key]], topic, null, '（依 Chap. XVIII st. 20 適用於上升）'))

    const bhava = chart.houses[TOPIC_BHAVA[topic] - 1]
    const occupants = bhava.occupants.filter(isPlanet7)
    const significators = occupants.length > 0 ? occupants : [bhava.lord as Planet7]
    for (const g of significators) {
      add(houseFact(chart, g, topic))
      add(signFact(chart, g, topic))
    }
  }

  const karaka = TOPIC_KARAKA[topic]
  add(signFact(chart, karaka, topic))
  if (chart.timeKnown) add(houseFact(chart, karaka, topic))

  const current = chart.dasha.current
  if (current) {
    add(dashaFact(chart, 'maha', current.maha.lord, topic))
    if (current.antar.lord !== current.maha.lord) add(dashaFact(chart, 'antar', current.antar.lord, topic))
  }

  return [...facts.values()]
}

export const jyotish: Engine<BirthInput, JyotishChart> = {
  id: 'jyotish',
  kind: 'natal',
  version: '1.0.0',
  school: {
    zodiac: '恆星黃道（sidereal）',
    ayanamsa:
      'Lahiri（Chitrapaksha）：1956-03-21 0h TT 平均值 23.245524743°（Calendar Reform Committee 定義，Swiss Ephemeris SE_SIDM_LAHIRI 同值），以 IAU 1976 黃經總歲差（Lieske 1977）推移；真分點黃經先扣章動',
    nodes: '平均交點（mean node，Meeus 第 47 章）；計都＝羅睺 +180°',
    houses: '整宮制（whole sign），上升所在星座為第一宮',
    dignity: 'BPHS 第 3 章入旺／三方旺／本宮／落陷；羅睺計都不論',
    dasha: 'Vimshottari，以出生月亮星宿起算；一年 365.25 日',
    divisional: 'D9 navamsa',
    topicHouse: '感情 7、事業 10、財運 2、健康 6、學業 5、其他 1（整宮制）；宮內無七曜則取宮主星',
    karaka: '感情 金星、事業 太陽、財運 木星、健康 火星、學業 木星、其他 太陽（BPHS bhava karaka）',
    dashaPolarity: 'Brihat Jataka VIII.5：大運主星落入旺星座為吉（Poorna）、落陷星座為凶（Rikta），其餘不定',
    nodeDasha: '羅睺／計都大運無原文，取其所在星座主星之大運斷語',
    text: 'Varāhamihira《Brihat Jataka》N. Chidambaram Iyer 英譯（1885，公有領域）',
  },
  cast,
  annotate,
}
