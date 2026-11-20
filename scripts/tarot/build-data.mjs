// 從 Wikisource 下載 Waite《The Pictorial Key to the Tarot》Part III，機械解析成 src/data/tarot/cards.json。
// 用法：node scripts/tarot/build-data.mjs
// 原始 JSON 存在系統暫存目錄，不進 repo。原文一字不改，只做：移除分頁標記、軟連字號、零寬字元、HTML 標籤，空白折成單一空格。
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const API =
  'https://en.wikisource.org/w/api.php?action=parse&page=The+Pictorial+Key+to+the+Tarot/Part+3&prop=text&format=json&formatversion=2'
const SOURCE_URL = 'https://en.wikisource.org/wiki/The_Pictorial_Key_to_the_Tarot/Part_3'
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../src/data/tarot/cards.json')

// ---- 通行中譯（非原典，是慣用譯名） ----
const MAJOR_ZH = {
  0: '愚者', 1: '魔術師', 2: '女祭司', 3: '皇后', 4: '皇帝', 5: '教皇', 6: '戀人', 7: '戰車',
  8: '力量', 9: '隱者', 10: '命運之輪', 11: '正義', 12: '倒吊人', 13: '死神', 14: '節制',
  15: '惡魔', 16: '高塔', 17: '星星', 18: '月亮', 19: '太陽', 20: '審判', 21: '世界',
}
const SUIT_ZH = { wands: '權杖', cups: '聖杯', swords: '寶劍', pentacles: '錢幣' }
const RANK_ZH = {
  ace: '王牌', 2: '二', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十',
  page: '侍者', knight: '騎士', queen: '王后', king: '國王',
}
const RANK_WORDS = {
  King: 'king', Queen: 'queen', Knight: 'knight', Page: 'page', Ten: 10, Nine: 9, Eight: 8,
  Seven: 7, Six: 6, Five: 5, Four: 4, Three: 3, Two: 2, Ace: 'ace',
}
const NUM_EN = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const CELTIC = [
  ['covers', '覆蓋', 'What covers him.'],
  ['crosses', '交叉', 'What crosses him.'],
  ['crowns', '冠冕', 'What crowns him.'],
  ['beneath', '基礎', 'What is beneath him.'],
  ['behind', '過去', 'What is behind him.'],
  ['before', '未來', 'What is before him.'],
  ['self', '自身', 'Himself.'],
  ['house', '環境', 'His house.'],
  ['hopes-fears', '希望與恐懼', 'His hopes or fears.'],
  ['outcome', '結果', 'What will come.'],
]
const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth']

/** HTML 片段轉純文字（原文不改）。 */
function toText(html) {
  return html
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/[­​]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function fail(msg) {
  throw new Error(`解析失敗：${msg}`)
}

/** 取出 <p> 後到 </p> 為止的內容。 */
function paraBody(p) {
  return p.replace(/<\/p>[\s\S]*$/, '')
}

/**
 * 拆 "<前文> <i>Reversed:</i> <逆位>"。
 * 來源有一處（Four of Pentacles）把標記誤植為未斜體的 "Reversed;"，一併視為標記。
 */
function splitReversed(body) {
  const parts = body.split(/(?:<i>\s*)?Reversed[:;](?:\s*<\/i>)?/)
  if (parts.length > 2) fail('一段內出現多個 Reversed')
  return { head: parts[0], reversed: parts[1] === undefined ? null : toText(parts[1]) }
}

function parseMajor(html) {
  const start = html.indexOf('THE GREATER ARCANA AND THEIR DIVINATORY MEANINGS')
  const end = html.indexOf('SOME ADDITIONAL MEANINGS OF THE LESSER ARCANA')
  if (start < 0 || end < 0) fail('找不到大牌區段')
  const cards = []
  for (const p of html.slice(start, end).split('<p>').slice(1)) {
    const body = paraBody(p)
    const m = body.match(/^(?:<span[^>]*>)?(\d+|Zero)\.\s*(?:<span[^>]*>)?[^<]*?(?:<\/span>)?\.—/)
    if (!m) continue
    const num = m[1] === 'Zero' ? 0 : Number(m[1])
    const { head, reversed } = splitReversed(body)
    const nameEn = toText(head.slice(0, head.indexOf('.—'))).replace(/^(\d+|Zero)\.\s*/, '')
    if (!nameEn) fail(`大牌 ${m[1]} 沒有牌名`)
    cards.push({ num, nameEn, upright: toText(head.slice(head.indexOf('.—') + 2)), reversed })
  }
  return cards
}

function parseMinor(html) {
  const start = html.indexOf('<b>THE SUIT OF WANDS')
  const end = html.indexOf('THE GREATER ARCANA AND THEIR DIVINATORY MEANINGS')
  if (start < 0 || end < 0) fail('找不到小牌區段')
  const region = html.slice(start, end)
  const re =
    /<b>(?:THE SUIT OF )?(WANDS|CUPS|SWORDS|PENTACLES)<br\s*\/>(King|Queen|Knight|Page|Ten|Nine|Eight|Seven|Six|Five|Four|Three|Two|Ace)<\/b>/g
  const heads = [...region.matchAll(re)]
  const marker = '<i>Divinatory Meanings:</i>'
  return heads.map((h, i) => {
    const block = region.slice(h.index + h[0].length, heads[i + 1]?.index ?? region.length)
    const paras = block.split('<p>').filter((p) => p.includes('Divinatory Meanings:'))
    if (paras.length !== 1) fail(`${h[1]} ${h[2]} 找到 ${paras.length} 段 Divinatory Meanings`)
    const { head, reversed } = splitReversed(paraBody(paras[0]))
    const upright = toText(head.slice(head.indexOf(marker) + marker.length))
    return { suit: h[1].toLowerCase(), rank: RANK_WORDS[h[2]], upright, reversed }
  })
}

function parseCeltic(html) {
  const start = html.indexOf('An Ancient Celtic Method of Divination')
  const end = html.indexOf('An Alternative Method of Reading the Tarot Cards')
  if (start < 0 || end < 0) fail('找不到凱爾特十字區段')
  const paras = html.slice(start, end).split('<p>').slice(1).map((p) => toText(paraBody(p)))
  return ORDINALS.map((n) => {
    const re =
      n === 'Tenth' ? /^The Tenth is what will come/
      : n === 'Seventh' ? /^The first of these, or the Seventh Card/
      : new RegExp(`^(Turn up the (top or )?${n} Card|The ${n} Card)`)
    const hit = paras.filter((t) => re.test(t))
    if (hit.length !== 1) fail(`${n} Card 說明命中 ${hit.length} 段`)
    return hit[0]
  })
}

function buildCards(major, minor) {
  const cards = []
  for (const c of [...major].sort((a, b) => a.num - b.num)) {
    const slug = c.nameEn.replace(/^The /, '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')
    cards.push({
      id: `major-${String(c.num).padStart(2, '0')}-${slug}`,
      arcana: 'major',
      rank: String(c.num),
      nameEn: c.nameEn,
      nameZh: MAJOR_ZH[c.num],
      upright: c.upright,
      reversed: c.reversed,
    })
  }
  const suits = Object.keys(SUIT_ZH)
  const ranks = ['ace', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'page', 'knight', 'queen', 'king']
  const sorted = [...minor].sort(
    (a, b) => suits.indexOf(a.suit) - suits.indexOf(b.suit) || ranks.indexOf(a.rank) - ranks.indexOf(b.rank),
  )
  for (const c of sorted) {
    const n = c.rank === 'ace' ? 1 : c.rank
    const isPip = typeof n === 'number'
    const rankEn = isPip ? NUM_EN[n] : c.rank[0].toUpperCase() + c.rank.slice(1)
    cards.push({
      id: isPip ? `${c.suit}-${String(n).padStart(2, '0')}` : `${c.suit}-${c.rank}`,
      arcana: 'minor',
      suit: c.suit,
      rank: String(c.rank),
      nameEn: `${rankEn} of ${c.suit[0].toUpperCase()}${c.suit.slice(1)}`,
      nameZh: `${SUIT_ZH[c.suit]}${RANK_ZH[c.rank]}`,
      upright: c.upright,
      reversed: c.reversed,
    })
  }
  return cards
}

async function main() {
  const res = await fetch(API, { headers: { 'User-Agent': 'tarot-data-fetch/1.0' } })
  if (!res.ok) fail(`HTTP ${res.status}`)
  const json = await res.json()
  const rawDir = join(tmpdir(), 'tarot-data-fetch')
  await mkdir(rawDir, { recursive: true })
  await writeFile(join(rawDir, 'part3.json'), JSON.stringify(json))

  const html = json.parse.text
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<span><span class="pagenum[^"]*"[^>]*><span[^>]*>[^<]*<\/span><\/span><\/span>/g, '')

  const major = parseMajor(html)
  const minor = parseMinor(html)
  if (major.length !== 22) fail(`大牌 ${major.length} 張`)
  if (minor.length !== 56) fail(`小牌 ${minor.length} 張`)
  const cards = buildCards(major, minor)
  const celticCross = parseCeltic(html).map((text, i) => ({
    key: CELTIC[i][0],
    order: i + 1,
    labelEn: CELTIC[i][2],
    labelZh: CELTIC[i][1],
    text,
  }))

  const data = {
    meta: {
      title: 'The Pictorial Key to the Tarot',
      source: `${SOURCE_URL}（Wikisource 轉錄）；作者 Arthur Edward Waite，繪圖 Pamela Colman Smith`,
      version:
        'Part III：§2 Lesser Arcana、§3 Greater Arcana 的 Divinatory Meanings 與 Reversed；§7 An Ancient Celtic Method of Divination。原書 1911（Rider 版）',
      license: '公有領域（1911 年出版，作者 Waite 卒於 1942）；Wikisource 轉錄文字無額外限制',
      processing:
        'scripts/tarot/build-data.mjs 機械解析：移除分頁標記、軟連字號、零寬字元，空白折成單一空格；upright、reversed、celticCross.text 為來源原文，未改寫。nameEn 取自來源；nameZh、celticCross.labelZh 是通行中譯慣用名，非原典。reversed 為 null 表示來源該牌沒有 Reversed 條文。',
    },
    cards,
    celticCross,
  }
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n')
  const noRev = cards.filter((c) => c.reversed === null).map((c) => c.id)
  console.log(`寫入 ${cards.length} 張牌、${celticCross.length} 個位置；無 Reversed：${noRev.join(', ') || '無'}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
