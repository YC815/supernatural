#!/usr/bin/env node
/**
 * 從英文維基文庫 William Lilly《Christian Astrology》(1659) 的頁面轉錄（Page: 命名空間，原始 wikitext）
 * 機械擷取十二宮含義與七星性質，輸出 src/data/astro/lilly.json。
 * 用法：node scripts/astro/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一的處理見 meta.processing（去 wiki 標記、頁首頁碼、折疊空白）。
 * 不改字：OCR 殘留的錯字（頁面品質 level 1，未校對）原樣保留。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/astro/lilly.json')
const RAW_DIR =
  process.argv[2] ??
  '/private/tmp/claude-501/-Users-yushunchen--claude-spares-spare-qgpj1W/2d393e1e-2330-4fcb-b03c-9845643817e2/scratchpad/astro-raw/pages'
const BASE = 'https://en.wikisource.org/w/index.php'
const INDEX = 'Christian_Astrology_(Lilly,_1659).djvu'
const UA = 'astro-data-fetch/1.0'
// 十二宮：djvu 頁 74–81；七星：82–108
const FIRST_PAGE = 74
const LAST_PAGE = 108

async function fetchRaw(n) {
  const file = path.join(RAW_DIR, `${n}.txt`)
  if (existsSync(file)) return readFile(file, 'utf8')
  const url = `${BASE}?${new URLSearchParams({ title: `Page:${INDEX}/${n}`, action: 'raw' })}`
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) {
      const text = await res.text()
      await mkdir(RAW_DIR, { recursive: true })
      await writeFile(file, text)
      await new Promise((r) => setTimeout(r, 1500))
      return text
    }
    if (res.status !== 429 || attempt >= 6) throw new Error(`${res.status} ${url}`)
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)))
  }
}

function strip(raw) {
  return raw
    .replace(/<noinclude>[\s\S]*?<\/noinclude>/g, '') // 頁面品質標記、頁首、註腳
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/''+/g, '')
    .replace(/An Introduction to Astrologie\./g, ' ') // 跨頁頁首
    .replace(/^\s*\d{2,3}\s*$/gm, ' ') // 獨立一行的頁碼
}

const flat = (s) => s.replace(/\s+/g, ' ').trim()

const pages = []
for (let n = FIRST_PAGE; n <= LAST_PAGE; n++) pages.push(strip(await fetchRaw(n)))
const text = pages.join('\n')

function between(startRe, endRe, from = 0) {
  const rest = text.slice(from)
  const s = startRe.exec(rest)
  if (!s) throw new Error(`找不到起點 ${startRe}`)
  const begin = from + s.index + s[0].length
  const tail = text.slice(begin)
  const e = endRe.exec(tail)
  if (!e) throw new Error(`找不到終點 ${endRe}`)
  return { body: tail.slice(0, e.index), start: begin, end: begin + e.index }
}

// ---------- 十二宮 ----------
const HOUSE_MARKERS = [
  /Of the first House and its Signification\./,
  /Questions concerning the Second House\./,
  /The Third House\./,
  /The Fourth House\./,
  /The Fifth House\./,
  /The Sixth House\./,
  /The Seventh House\./,
  /The Eighth House\./,
  /The Ninth House\./,
  /The Tenth House\./,
  /The Eleventh House\./,
  /The Twelfth House\./,
]
const HOUSE_END = /This is the true Character of the severall Houses/

const chapterStart = text.search(/Of the twelve Houses, their Nature and Signification/)
if (chapterStart < 0) throw new Error('找不到十二宮章節')

const houseStarts = []
let cursor = chapterStart
for (const re of HOUSE_MARKERS) {
  const m = re.exec(text.slice(cursor))
  if (!m) throw new Error(`找不到 ${re}`)
  houseStarts.push({ from: cursor + m.index, to: cursor + m.index + m[0].length })
  cursor = cursor + m.index + m[0].length
}
const endM = HOUSE_END.exec(text.slice(cursor))
if (!endM) throw new Error('找不到十二宮結尾')
const houseEnd = cursor + endM.index

const houses = houseStarts.map((h, i) => {
  const stop = i + 1 < houseStarts.length ? houseStarts[i + 1].from : houseEnd
  return {
    number: i + 1,
    statement: flat(text.slice(h.to, stop)),
  }
})

// ---------- 七星 ----------
const PLANET_CHAPTERS = [
  ['Saturn', 'VIII', 'IX'],
  ['Jupiter', 'IX', 'X'],
  ['Mars', 'X', 'XI'],
  ['Sun', 'XI', 'XII'],
  ['Venus', 'XII', 'XIII'],
  ['Mercury', 'XIII', 'XIIII'],
  ['Moon', 'XIIII', 'XV'],
]
// 下一個 [小標]；Jupiter 那個的收尾括號被 OCR 成 ")"
const NEXT_LABEL = /\s\[[A-Za-z][A-Za-z ,.&']*\.?\s*[\])]/

const planets = PLANET_CHAPTERS.map(([id, from, to]) => {
  const chapter = between(new RegExp(`CHAP\\. ${from}\\.`), new RegExp(`CHAP\\. ${to}\\.`)).body
  const label = /\[(?:ELEMENT, )?NATURE\.?\s*\]/i.exec(chapter)
  if (!label) throw new Error(`${id} 找不到 [NATURE]`)
  const after = chapter.slice(label.index + label[0].length)
  const next = NEXT_LABEL.exec(after)
  return { id, chapter: from, statement: flat(next ? after.slice(0, next.index) : after) }
})

const out = {
  meta: {
    title: 'William Lilly《Christian Astrology》(1659)：十二宮（Book I Chap. VII）與七星性質（Book I Chap. VIII–XIIII 各星 [NATURE] 段）',
    source: `https://en.wikisource.org/wiki/Christian_Astrology（頁面轉錄 Page:${INDEX}/${FIRST_PAGE}–${LAST_PAGE}）`,
    version:
      '取得日期 2026-11-20；Wikisource「Christian Astrology」頁 revision 15666418；各 Page: 頁面品質 level 1（Phe-bot 機器 OCR，未校對）；底本為 1659 年版，與 1647 初版同書',
    license: '公有領域（William Lilly 1602–1681；1659 年出版）',
    processing:
      '機械處理：去 wiki 標記與 <noinclude> 區塊、去跨頁頁首「An Introduction to Astrologie.」與獨立一行的頁碼、折疊連續空白為單一空格。十二宮取各宮標題之後、下一宮標題之前的整段；七星取各星章節中 [NATURE] 標籤之後、下一個 [標籤] 之前的整段。不改字，OCR 與原書拼法（如 Moyst、Flegmatique）原樣保留。未收 Lilly 的「Considerations before Judgment」：英文維基文庫只轉錄到 Book I，archive.org OCR 為長 s 與星體符號亂碼而不可用。',
  },
  houses,
  planets,
  considerations: [],
}

await mkdir(path.dirname(OUT), { recursive: true })
await writeFile(OUT, `${JSON.stringify(out, null, 2)}\n`)
console.log(`wrote ${OUT}: ${houses.length} houses, ${planets.length} planets`)
