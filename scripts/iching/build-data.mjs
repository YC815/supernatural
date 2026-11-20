#!/usr/bin/env node
/**
 * 從中文維基文庫《周易》各卦頁機械解析卦辭、爻辭，輸出 src/data/iching/hexagrams.json。
 * 用法：node scripts/iching/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一的處理是去前綴、去爻題、去 wiki 標記與空白（見 meta.processing）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/iching/hexagrams.json')
const RAW_DIR =
  process.argv[2] ??
  '/private/tmp/claude-501/-Users-yushunchen--claude-spares-spare-qgpj1W/2d393e1e-2330-4fcb-b03c-9845643817e2/scratchpad/iching-raw'
const API = 'https://zh.wikisource.org/w/api.php'
const UA = 'iching-data-fetch/1.0'

// 八卦三爻，index 0 = 下爻（與 src/data/iching/index.ts 的 TRIGRAMS 相同）
const TRIGRAMS = {
  乾: '111', 兌: '110', 離: '101', 震: '100', 巽: '011', 坎: '010', 艮: '001', 坤: '000',
}
const POS = { 初: 1, 二: 2, 三: 3, 四: 4, 五: 5, 上: 6 }

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.text()
    if (res.status !== 429 || attempt >= 6) throw new Error(`${res.status} ${url}`)
    await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)))
  }
}

async function cached(name, fn) {
  const file = path.join(RAW_DIR, name)
  if (existsSync(file)) return readFile(file, 'utf8')
  const text = await fn()
  await mkdir(RAW_DIR, { recursive: true })
  await writeFile(file, text)
  await new Promise((r) => setTimeout(r, 1500))
  return text
}

async function fetchPage(title) {
  const raw = await cached(`page-${title.replaceAll('/', '_')}.json`, () =>
    api({ action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', titles: title }),
  )
  const page = JSON.parse(raw).query.pages[0]
  const rev = page.revisions[0]
  return { revid: rev.revid, text: rev.slots.main.content }
}

// 去 wiki 標記與空白
function clean(s) {
  const out = s
    .replace(/\{\{另\|([^|{}]*)\|([^|{}]*)\}\}/g, '$1') // {{另|正文|一作}}：取頁面顯示的正文（第 1 參數）
    .replace(/<[^>]+>/g, '') // <span ...> </span>
    .replace(/-\{([^{}]*)\}-/g, '$1') // 語言轉換標記 -{无}-
    .replace(/'''/g, '')
    .replace(/[\s\u3000]/g, '')
  if (/[{}\[\]<>|]/.test(out)) throw new Error(`殘留 wiki 標記：${out}`)
  return out
}

function parseHexagram(text) {
  const number = (() => {
    // 圖檔名各頁不一，但每頁都有 alt=䷀ 之類的卦符（U+4DC0 起）
    const sym = /(?:alt|alr)=([\u4DC0-\u4DFF])/.exec(text)?.[1]
    if (!sym) throw new Error('找不到卦符')
    return sym.codePointAt(0) - 0x4dc0 + 1
  })()
  const lines = text.split('\n')
  const start = lines.findIndex((l) => l.includes("易經：'''"))
  if (start < 0) throw new Error('找不到「易經：」區塊')
  const block = []
  for (let i = start + 1; i < lines.length; i++) {
    if (!/^\*\*|^\*#/.test(lines[i])) break
    block.push(lines[i])
  }
  // 卦辭：第一行 **...；名稱為其中第一組粗體
  // 卦辭可能分成多行（** 後接 ***），到第一條爻辭（*#）為止
  const firstYao = block.findIndex((l) => l.startsWith('*#'))
  const jLines = block.slice(0, firstYao)
  if (!jLines[0]?.startsWith('**')) throw new Error('卦辭行格式不符')
  const nameRaw = /'''(.+?)'''/.exec(jLines[0])[1]
  const name = clean(/^;(.+)$/m.exec(text)[1]) // 卦名一律取各頁的標題行（;卦名）
  const boldName = clean(nameRaw)
  let judgment = jLines.map((l) => clean(l.replace(/^\*+/, ''))).join('')
  // 有「卦名：」前綴才去；否則（履虎尾…）保留完整句子
  if (boldName === name && judgment.startsWith(name + '：')) judgment = judgment.slice(name.length + 1)

  const yao = []
  let yong
  for (const l of block.slice(firstYao)) {
    const body = clean(l.replace(/^\*#/, ''))
    const m = /^(用[九六]|[初二三四五上][九六]|[九六][二三四五])[：，](.+)$/.exec(body)
    if (!m) throw new Error(`爻辭行格式不符：${body}`)
    const label = m[1]
    if (label.startsWith('用')) yong = { label, text: m[2] }
    else yao.push({ label, text: m[2] })
  }
  return { number, name, judgment, yao, yong }
}

function posOf(label) {
  // 「初九」「上六」→ 首字；「九二」「六三」→ 末字
  return POS[label[0]] ?? POS[label[1]]
}

function build(p) {
  if (p.yao.length !== 6) throw new Error(`${p.name} 爻數 ${p.yao.length}`)
  const lines = new Array(6)
  const yao = p.yao.map((y) => {
    const position = posOf(y.label)
    lines[position - 1] = y.label.includes('九') ? 1 : 0
    return { position, label: y.label, text: y.text }
  })
  if (lines.some((v) => v === undefined)) throw new Error(`${p.name} 爻位不齊`)
  const key = (a) => a.join('')
  const find = (bits) => Object.entries(TRIGRAMS).find(([, v]) => v === bits)[0]
  const out = {
    number: p.number,
    name: p.name,
    symbol: String.fromCodePoint(0x4dc0 + p.number - 1),
    lines,
    lower: find(key(lines.slice(0, 3))),
    upper: find(key(lines.slice(3))),
    judgment: p.judgment,
    yao,
  }
  if (p.yong) out.yong = p.yong
  return out
}

async function main() {
  const index = (await fetchPage('周易')).text
  const titles = [...index.matchAll(/\[\[\/([^\]|]+)\|/g)]
    .map((m) => m[1])
    .filter((t) => !['彖', '大象', '小象', '文言', '繫辭上', '繫辭下', '說卦', '序卦', '雜卦'].includes(t))
  const unique = [...new Set(titles)]
  if (unique.length !== 64) throw new Error(`索引頁卦數 ${unique.length}`)

  const hexagrams = []
  const revs = []
  for (const t of unique) {
    const { revid, text } = await fetchPage(`周易/${t}`)
    const p = parseHexagram(text)
    hexagrams.push(build(p))
    revs.push(`${p.name}=${revid}`)
  }
  hexagrams.sort((a, b) => a.number - b.number)

  const indexRev = (await fetchPage('周易')).revid
  const dataset = {
    meta: {
      title: '《周易》卦辭、爻辭（經文），中文維基文庫《周易》各卦頁「易經」區塊',
      source: 'https://zh.wikisource.org/wiki/周易',
      version: `取得日期 2026-11-20；索引頁 revision ${indexRev}；各卦頁 revision：${revs.join('、')}`,
      license:
        '經文為公有領域。來源站文字依維基文庫聲明以 CC BY-SA 4.0 授權（頁面編輯部分）；經文本身著作權已屆滿。',
      processing:
        '機械處理僅三項：(1) 去掉卦辭前的「卦名：」前綴，來源以粗體卦名直接接句者（如履「履虎尾…」）保留完整句子；卦名一律取各卦頁的標題行（;卦名；頁名「恒」而標題行為「恆」，故不用頁名），去前綴只在來源粗體字串等於卦名時才做（坎卦來源粗體為「習坎」，故卦辭保留「習坎」及其後符號原樣）；(2) 去掉爻題（初九：等），爻題另存 label；(3) 去掉 wiki 標記（span、粗體、-{字}- 語言轉換標記）與空白；{{另|甲|乙}}（頁面顯示甲、提示「一作乙」）取甲、丟棄乙。卦辭若在來源分成多行則依序直接串接。爻題後的分隔符號（：或，）一併去掉。標點、用字照來源，不改字。lines 由爻題推導，lower/upper 由 lines 對照八卦表推出。',
    },
    hexagrams,
  }
  await writeFile(OUT, JSON.stringify(dataset, null, 2) + '\n')
  console.log(`wrote ${OUT} (${hexagrams.length} hexagrams)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
