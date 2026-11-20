#!/usr/bin/env node
/**
 * 從 Internet Archive 的 OCR 全文機械擷取 L. Dow Balliett《How to Attain Success Through the Strength of Vibration》
 * 第 II 章「Numbers in Detail」各數字條目，輸出 src/data/numerology/numbers.json。
 * 用法：node scripts/numerology/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一的處理是去頁碼頁首、接回斷字、超過 1500 字元截到段落邊界（見 meta.processing）。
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
const ID = 'howtoattainsucce00ball'
const URL = `https://archive.org/download/${ID}/${ID}_djvu.txt`
const UA = 'text-data-fetch/1.0'
const MAX_CHARS = 1500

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

// 條目標題：「No. 1」（OCR 作 I）、「No. 2.」、「No. II.」（11）、「NO. 8— THE TRINITY.」
function headingNumber(l) {
  const m = /^NO\.\s*(I{1,2}|\d+)\s*[.,]?(\s*—.*)?$/i.exec(l)
  if (!m) return null
  return m[1].toUpperCase() === 'I' ? 1 : m[1].toUpperCase() === 'II' ? 11 : Number(m[1])
}

// 頁碼與頁首雜訊：「22」「(20)」「VIBRATION」「NUMBERS IN DETAIL」
const isNoise = (l) =>
  /^\(?\d+\)?$/.test(l) || /^VIBRATION$/i.test(l) || /^NUMBERS IN \S+$/i.test(l)

const WANT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22]

/** 條目行 → 段落陣列。空行只在句末才算段落結束（頁面雜訊會把句子切開）。 */
function paragraphs(rawLines) {
  const paras = []
  let cur = []
  const flush = () => {
    if (cur.length) paras.push(joinLines(cur))
    cur = []
  }
  for (const raw of rawLines) {
    const l = norm(raw)
    if (isNoise(l)) continue
    if (l === '') {
      if (cur.length && /[.?!"”’]$/.test(cur[cur.length - 1])) flush()
      continue
    }
    cur.push(l)
  }
  flush()
  return paras
}

// 行尾斷字（OCR 的「¬」）接回；其餘以單一空白連接
function joinLines(lines) {
  let text = ''
  for (const l of lines) text = text.endsWith('¬') ? text.slice(0, -1) + l : text ? `${text} ${l}` : l
  return text
}

/** 超過 MAX_CHARS 就只留到不超過的最後一個段落邊界（至少留第一段）。 */
function truncate(paras) {
  const out = []
  let len = 0
  for (const p of paras) {
    const next = len + p.length + (out.length ? 2 : 0)
    if (out.length && next > MAX_CHARS) break
    out.push(p)
    len = next
  }
  return out.join('\n\n')
}

async function main() {
  const lines = (await fetchRaw()).split('\n')
  const start = lines.findIndex((l) => norm(l) === 'NUMBERS IN DETAIE.' || norm(l) === 'NUMBERS IN DETAIL.')
  if (start < 0) throw new Error('找不到 Numbers in Detail 章')
  const end = lines.findIndex((l, i) => i > start && /^WHAT YOUR NAME MEANS/.test(norm(l)))
  if (end < 0) throw new Error('找不到章末')
  const heads = []
  for (let i = start; i < end; i++) {
    const n = headingNumber(norm(lines[i]))
    if (n !== null) heads.push({ n, i })
  }
  const prevText = (i) => {
    for (let j = i - 1; j >= start; j--) if (norm(lines[j]) !== '' && !isNoise(norm(lines[j]))) return norm(lines[j])
    return ''
  }
  const numbers = WANT.map((n) => {
    const k = heads.findIndex((h) => h.n === n)
    if (k < 0) throw new Error(`找不到條目 ${n}`)
    const to = k + 1 < heads.length ? heads[k + 1].i : end
    const paras = paragraphs(lines.slice(heads[k].i + 1, to))
    // 標題有時是句子的一部分（「…as does」／「No. 3,」／「which is…」）：
    // 條目以小寫字開頭就把標題文字補在最前面；下一個標題落在未結束的句中就補在本條目最後。
    if (/^[a-z]/.test(paras[0])) paras[0] = `${norm(lines[heads[k].i])} ${paras[0]}`
    if (k + 1 < heads.length && !/[.?!"”’:;]$/.test(prevText(heads[k + 1].i))) {
      paras[paras.length - 1] += ` ${norm(lines[heads[k + 1].i])}`
    }
    return { number: n, text: truncate(paras) }
  })
  const dataset = {
    meta: {
      title:
        'L. Dow Balliett《How to Attain Success Through the Strength of Vibration》(1905 初版；底本為 Internet Archive 館藏 1917 年版)，第 II 章 Numbers in Detail 各數字條目',
      source: URL,
      version: 'Internet Archive 識別碼 howtoattainsucce00ball（OCR 全文）；取得日期 2026-11-20',
      license: '1905 年首版、1917 年版，美國公有領域。',
      processing:
        '書中以出生年月日相加所得的 birth number（birth path）選讀本章條目，故此章條目即各數字的出生數含義。機械處理：(1) 取「Numbers in Detail」章中 No. 1–9、11、22 各自的完整條目（標題之後到下一條目標題之前）；條目超過 1500 字元時，只保留到不超過 1500 字元的最後一個段落邊界（至少保留第一段），條目超過則截掉後面的段落，段落之間以空行（\\n\\n）相隔；(2) 去掉頁碼、頁首雜訊行（VIBRATION 等）、OCR 的行尾斷字符號（¬）接回，空白折疊；(3) 條目標題有時是句子的一部分（如「as does No. 3, which is…」）：條目以小寫字開頭時把標題文字（如「No. 3,」）補在最前面，下一個標題落在未結束的句中時補在本條目最後；(4) OCR 原樣，不改字、不校正：數字 1 常被辨成大寫 I，11 常被辨成 ii 或 II，引號與標點亦為 OCR 結果。書中另有 No. 10（「同 No. 1」），不收。',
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
