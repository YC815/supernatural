/**
 * jyotish engine 的原典資料入口。
 * 原文出處、版本、授權見 ./brihat-jataka.ts 檔頭：Varāhamihira《Brihat Jataka》，
 * N. Chidambaram Iyer 英譯（Madras, 1885），公有領域。白話譯文 translator: 'llm'。
 */
import {
  BJ_SIGNS,
  DASA_TEXT,
  HOUSE_TEXT,
  MOON_SIGN_TEXT,
  NAKSHATRA_TEXT,
  PLANET_SIGN_TEXT,
  type BJPlanet,
  type BJSign,
  type BJText,
  type NakshatraId,
} from './brihat-jataka'

export * from './brihat-jataka'

/** 星座下的原文（月亮查 Chap. XVII，其餘查 Chap. XVIII）。 */
export function signText(planet: BJPlanet, sign: BJSign): BJText {
  return planet === 'Moon' ? MOON_SIGN_TEXT[sign] : PLANET_SIGN_TEXT[planet][sign]
}

const PLANET = '(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn)'
const SIGN = `(${BJ_SIGNS.join('|')})`
const GRAHA = `(${PLANET.slice(1, -1)}|Rahu|Ketu)`

const SIGN_FACT = new RegExp(`^jyotish\\.graha\\.${PLANET}\\.sign\\.${SIGN}$`)
const HOUSE_FACT = new RegExp(`^jyotish\\.graha\\.${PLANET}\\.house\\.(\\d{1,2})$`)
const LAGNA_FACT = new RegExp(`^jyotish\\.lagna\\.${SIGN}$`)
const NAKSHATRA_FACT = /^jyotish\.nakshatra\.Moon\.([A-Za-z]+)$/
const DASHA_FACT = new RegExp(`^jyotish\\.dasha\\.(?:maha|antar)\\.${GRAHA}$`)

function join(texts: readonly BJText[]): string {
  return texts.map((x) => x.zh).join('\n')
}

/**
 * jyotish Fact id → 白話譯文（translator: 'llm'）。
 * 羅睺／計都的大運斷語取定主星，無法只憑 id 判斷，回傳 undefined。
 */
export function translateJyotishFact(id: string): string | undefined {
  let m = SIGN_FACT.exec(id)
  if (m) return signText(m[1] as BJPlanet, m[2] as BJSign).zh
  m = HOUSE_FACT.exec(id)
  if (m) {
    const texts = HOUSE_TEXT[m[1] as BJPlanet][Number(m[2]) - 1]
    return texts ? join(texts) : undefined
  }
  m = LAGNA_FACT.exec(id)
  if (m) return MOON_SIGN_TEXT[m[1] as BJSign].zh
  m = NAKSHATRA_FACT.exec(id)
  if (m && Object.hasOwn(NAKSHATRA_TEXT, m[1])) return NAKSHATRA_TEXT[m[1] as NakshatraId].zh
  m = DASHA_FACT.exec(id)
  if (m && m[1] in DASA_TEXT) return DASA_TEXT[m[1] as BJPlanet].zh
  return undefined
}
