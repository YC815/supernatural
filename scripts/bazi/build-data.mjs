#!/usr/bin/env node
/**
 * 機械擷取八字原典，輸出：
 *   src/data/bazi/ditiansui.json      《滴天髓》〈天干論〉十天干各一段（中文維基文庫）
 *   src/data/bazi/zipingzhenquan.json 《子平真詮》八格各篇第一段（八字古文 ncc.com.tw 轉錄本）
 * 用法：node scripts/bazi/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一的處理是去 wiki／HTML 標記與首尾空白（見各檔 meta.processing）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT_DIR = path.join(ROOT, 'src/data/bazi')
const RAW_DIR =
  process.argv[2] ??
  '/private/tmp/claude-501/-Users-yushunchen--claude-spares-spare-qgpj1W/2d393e1e-2330-4fcb-b03c-9845643817e2/scratchpad/bazi-raw'
const UA = 'data-fetch/1.0'
const FETCHED = new Date().toISOString().slice(0, 10)

async function cached(name, fn) {
  const file = path.join(RAW_DIR, name)
  if (existsSync(file)) return readFile(file, 'utf8')
  const text = await fn()
  await mkdir(RAW_DIR, { recursive: true })
  await writeFile(file, text)
  await new Promise((r) => setTimeout(r, 1500))
  return text
}

async function get(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.text()
    if (res.status !== 429 || attempt >= 6) throw new Error(`${res.status} ${url}`)
    await new Promise((r) => setTimeout(r, 15000 * (attempt + 1)))
  }
}

// ───────────────────────── 《滴天髓》〈天干論〉 ─────────────────────────

const DTS_TITLE = '滴天髓/02'
const DTS_PAGE = 'https://zh.wikisource.org/wiki/滴天髓/02'
const GAN_ELEMENT = {
  甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水',
}

async function buildDitiansui() {
  const raw = await cached('dts-02.json', () =>
    get(
      `https://zh.wikisource.org/w/api.php?${new URLSearchParams({
        format: 'json', formatversion: '2', action: 'query', prop: 'revisions',
        rvprop: 'ids|content', rvslots: 'main', titles: DTS_TITLE,
      })}`,
    ),
  )
  const rev = JSON.parse(raw).query.pages[0].revisions[0]
  const wikitext = rev.slots.main.content

  const entries = []
  // 每節：===甲木=== 之後第一個 {{+|正文}}；其後以「:」開頭的段落是注文，不收。
  const re = /^===([甲乙丙丁戊己庚辛壬癸])[木火土金水]===\s*\n+\{\{color\|red\|\{\{\+\|([^{}]+)\}\}\}\}/gm
  for (const m of wikitext.matchAll(re)) {
    const gan = m[1]
    const text = m[2].trim()
    if (/[{}|[\]<>]/.test(text)) throw new Error(`${gan} 含未處理的 wiki 標記：${text}`)
    entries.push({ gan, element: GAN_ELEMENT[gan], title: `${gan}${GAN_ELEMENT[gan]}`, text })
  }
  if (entries.length !== 10) throw new Error(`滴天髓應有 10 段，實得 ${entries.length}`)

  return {
    meta: {
      title: '滴天髓·天干論（輯要本）',
      source: DTS_PAGE,
      version: `zh.wikisource revid ${rev.revid}，擷取於 ${FETCHED}`,
      license: '公有領域（明清古籍；維基文庫文本採 CC BY-SA 4.0 授權，此處僅取其中的古籍正文）',
      processing:
        '取 wikitext 中每干「{{+|…}}」粗體正文一段，去掉模板標記與首尾空白；其後以「:」起首的注文一概不收（不含任鐵樵《闡微》等人的註）。未改字、未轉換繁簡；文字為維基文庫該版本所載。',
    },
    entries,
  }
}

// ───────────────────────── 《子平真詮》八格 ─────────────────────────

const ZP_BASE = 'https://www.ncc.com.tw/fate/paleo/bg'
// 篇名、篇序（原書第 N 篇）、所在頁、對應的格。
const ZP_CHAPTERS = [
  { geju: '正官格', chapter: '論正官', no: 31, page: 'bg_034.htm' },
  { geju: '財格', chapter: '論財', no: 33, page: 'bg_034.htm' },
  { geju: '印格', chapter: '論印綬', no: 35, page: 'bg_034.htm' },
  { geju: '食神格', chapter: '論食神', no: 37, page: 'bg_035.htm' },
  { geju: '偏官格', chapter: '論偏官', no: 39, page: 'bg_035.htm' },
  { geju: '傷官格', chapter: '論傷官', no: 41, page: 'bg_035.htm' },
  { geju: '陽刃格', chapter: '論陽刃', no: 43, page: 'bg_035.htm' },
  { geju: '建祿月劫', chapter: '論建祿月劫', no: 45, page: 'bg_035.htm' },
]

function stripHtml(s) {
  return s
    .replace(/<[^>]+>/g, '')
    .replaceAll('&nbsp;', ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s　]+|[\s　]+$/g, '')
}

async function buildZiping() {
  const pages = {}
  for (const p of new Set(ZP_CHAPTERS.map((c) => c.page))) {
    pages[p] = await cached(`ncc-${p}`, () => get(`${ZP_BASE}/${p}`))
  }

  const entries = ZP_CHAPTERS.map(({ geju, chapter, no, page }) => {
    const html = pages[page]
    const marker = `<a name="${no}"></a>`
    const start = html.indexOf(marker)
    if (start < 0) throw new Error(`找不到錨點 ${no}（${chapter}）`)
    const titleCell = html.slice(start, html.indexOf('</td>', start))
    if (!titleCell.includes(chapter)) throw new Error(`第 ${no} 篇標題不符：${stripHtml(titleCell)}`)
    // 該篇範圍到下一個錨點為止；第一個非空 <p> 即原文第一段（其後段落為徐樂吾評註）。
    const next = html.indexOf('<a name="', start + marker.length)
    const section = html.slice(start, next < 0 ? undefined : next)
    const paragraphs = [...section.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => stripHtml(m[1])).filter(Boolean)
    if (paragraphs.length === 0) throw new Error(`${chapter} 沒有段落`)
    return { geju, chapter, chapterNo: no, text: paragraphs[0] }
  })

  return {
    meta: {
      title: '子平真詮（沈孝瞻）八格各篇第一段',
      source: `${ZP_BASE}/bg_034.htm、${ZP_BASE}/bg_035.htm（「子平真詮評註」轉錄，清·沈孝瞻原著、民國·徐樂吾評注）`,
      version: `擷取於 ${FETCHED}`,
      license: '公有領域（沈孝瞻為清代人，原文已過著作權期限）；只取原文段落，不收徐樂吾評註',
      processing:
        '該轉錄本在每篇篇名後先列原文、再接徐樂吾評註；各篇取篇名後第一個非空段落（原文第一段），去 HTML 標記與首尾空白。未改字、未轉換繁簡。此轉錄本沿襲坊間電子版的錄入錯誤，未予更正（見 knownIssues）。',
      knownIssues: [
        '論偏官第一段「百大貴之格」：他本作「而大貴之格」或「然大貴之格」，「百」為錄入錯誤。',
        '論陽刃第一段「故為旭刃」：應為「故為陽刃」，「旭」為錄入錯誤。',
      ],
    },
    entries,
  }
}

await mkdir(OUT_DIR, { recursive: true })
for (const [file, data] of [
  ['ditiansui.json', await buildDitiansui()],
  ['zipingzhenquan.json', await buildZiping()],
]) {
  await writeFile(path.join(OUT_DIR, file), JSON.stringify(data, null, 2) + '\n')
  console.log(`寫入 ${file}：${data.entries.length} 筆`)
}
