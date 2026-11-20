#!/usr/bin/env node
/**
 * 從 Internet Archive 的 OCR 全文機械擷取 L. Dow Balliett《The Philosophy of Numbers》(1908)
 * 第 X–XII 章「Reading Individual Name Vibrations」各數字的第一段，輸出 src/data/numerology/numbers.json。
 * 用法：node scripts/numerology/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一的處理是去頁首頁碼、行尾斷字接合、折疊空白（見 meta.processing）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/numerology/numbers.json')
const RAW_DIR =
  process.argv[2] ??
  '/private/tmp/claude-501/-Users-yushunchen--claude-spares-spare-qgpj1W/2d393e1e-2330-4fcb-b03c-9845643817e2/scratchpad/num-raw'
const ID = 'philosophyofnumb00ball'
const URL = `https://archive.org/download/${ID}/${ID}_djvu.txt`
const UA = 'text-data-fetch/1.0'

async function fetchRaw() {
  const file = path.join(RAW_DIR, `${ID}.txt`)
  if (existsSync(file)) return readFile(file, 'utf8')
  const res = await fetch(URL, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`${res.status} ${URL}`)
  const text = await res.text()
  await mkdir(RAW_DIR, { recursive: true })
  await writeFile(file, text)
  return text
}

const norm = (l) => l.replace(/\s+/g, ' ').trim()

// 頁首／頁碼雜訊（OCR 出來的 running header 與 (49) 式頁碼）
const NOISE = [
  /^\(\d+\)$/,
  /^\d+ .{0,8}PHILOSOPHY .{0,8}OF .{0,8}NUMBERS$/i,
  /^[A-Z( )—-]+ \d+$/,
]
const isNoise = (l) => NOISE.some((re) => re.test(l))

// 各數字第一段的起點：章內第一行，或「No. N.」標題之後
const ANCHORS = [
  { n: 1, chapter: 'X', re: /^IF your name digit is I,/, headingLine: false },
  { n: 2, chapter: 'X', re: /^No\. 2\.$/, headingLine: true },
  { n: 3, chapter: 'X', re: /^No\. 3\.$/, headingLine: true },
  { n: 4, chapter: 'XI', re: /^IF your name digit is 4,/, headingLine: false },
  { n: 5, chapter: 'XI', re: /^No\. 5\.$/, headingLine: true },
  { n: 6, chapter: 'XI', re: /^No\. 6\.$/, headingLine: true },
  { n: 7, chapter: 'XI', re: /^No\. 7\.$/, headingLine: true },
  { n: 8, chapter: 'XII', re: /^No\. 8\.$/, headingLine: true },
  { n: 9, chapter: 'XII', re: /^No\. 9\.$/, headingLine: true },
  { n: 22, chapter: 'XII', re: /^No\. 22\.$/, headingLine: true },
]

function chapterRange(lines, roman) {
  const start = lines.findIndex((l) => norm(l) === `CHAPTER ${roman}`)
  if (start < 0) throw new Error(`找不到 CHAPTER ${roman}`)
  const next = lines.findIndex((l, i) => i > start && /^CHAPTER [IVXL]+$/.test(norm(l)))
  return [start, next < 0 ? lines.length : next]
}

function firstParagraph(lines, from) {
  const out = []
  let started = false
  for (let i = from; i < lines.length; i++) {
    const l = norm(lines[i])
    if (isNoise(l)) continue
    if (l === '') {
      if (!started) continue
      // 句末才算段落結束；頁面雜訊切在句中時繼續接
      if (/[.?!"”]$/.test(out[out.length - 1])) break
      continue
    }
    started = true
    out.push(l)
  }
  // 行尾斷字（vibra- / tion）接回；其餘以單一空白連接
  let text = ''
  for (const l of out) {
    if (/[a-z]-$/.test(text)) text = text.slice(0, -1) + l
    else text = text ? `${text} ${l}` : l
  }
  return text
}

async function main() {
  const lines = (await fetchRaw()).split('\n')
  const numbers = ANCHORS.map((a) => {
    const [s, e] = chapterRange(lines, a.chapter)
    const idx = lines.findIndex((l, i) => i > s && i < e && a.re.test(norm(l)))
    if (idx < 0) throw new Error(`找不到 ${a.n} 的起點`)
    return { number: a.n, text: firstParagraph(lines, a.headingLine ? idx + 1 : idx) }
  })
  const dataset = {
    meta: {
      title:
        'L. Dow Balliett《The Philosophy of Numbers: Their Tone and Colors》(1908)，第 X–XII 章 Reading Individual Name Vibrations 各數字第一段',
      source: URL,
      version: 'Internet Archive 識別碼 philosophyofnumb00ball（1908 初版 OCR 全文）；取得日期 2026-11-20',
      license: '1908 年出版，美國公有領域。',
      processing:
        '機械處理僅三項：(1) 每個數字取其章節中的第一段（1、4 為章首「IF your name digit is …」，其餘為「No. N.」標題之後）；(2) 去掉頁碼與頁首雜訊行、行尾斷字（vibra-／tion）接回、折疊空白；(3) 其餘 OCR 原樣保留，不改字、不校正（例如 OCR 中的大寫 I 即阿拉伯數字 1）。書中第 X–XII 章只有 22 有獨立段落，11 沒有，故 numbers 收 1–9 與 22。',
    },
    numbers,
  }
  await writeFile(OUT, JSON.stringify(dataset, null, 2) + '\n')
  console.log(`wrote ${OUT} (${numbers.length} numbers)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
