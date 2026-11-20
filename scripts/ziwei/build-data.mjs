#!/usr/bin/env node
/**
 * 從中文維基文庫《紫微斗數全書》卷一「諸星問答論」機械擷取十四主星各自的「答曰」段，
 * 輸出 src/data/ziwei/stars.json。
 * 用法：node scripts/ziwei/build-data.mjs [原始檔快取目錄]
 * 原文不手打；唯一處理是去「答曰：」前綴、合併同段多行、去空白（見 meta.processing）。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/ziwei/stars.json')
const RAW_DIR =
  process.argv[2] ??
  '/private/tmp/claude-501/-Users-yushunchen--claude-spares-spare-qgpj1W/2d393e1e-2330-4fcb-b03c-9845643817e2/scratchpad/ziwei-raw'
const TITLE = '紫微斗數全書/卷一'
const API = 'https://zh.wikisource.org/w/api.php'
const UA = 'ziwei-data-fetch/1.0'

const STARS = ['紫微', '天機', '太陽', '武曲', '天同', '廉貞', '天府', '太陰', '貪狼', '巨門', '天相', '天梁', '七殺', '破軍']

async function fetchPage() {
  const file = path.join(RAW_DIR, 'juan1.json')
  if (!existsSync(file)) {
    const url = `${API}?${new URLSearchParams({
      action: 'query',
      prop: 'revisions',
      rvprop: 'ids|content',
      rvslots: 'main',
      titles: TITLE,
      format: 'json',
      formatversion: '2',
    })}`
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    await mkdir(RAW_DIR, { recursive: true })
    await writeFile(file, await res.text())
  }
  const rev = JSON.parse(await readFile(file, 'utf8')).query.pages[0].revisions[0]
  return { revid: rev.revid, text: rev.slots.main.content }
}

function clean(s) {
  const out = s.replace(/[\s　]/g, '')
  if (/[{}\[\]<>|=]/.test(out)) throw new Error(`殘留 wiki 標記：${out}`)
  return out
}

function extract(lines, sectionStart, name) {
  const h = lines.findIndex((l, i) => i > sectionStart && l.startsWith('====問' + name))
  if (h < 0) throw new Error(`找不到標題：問${name}`)
  let i = h + 1
  while (lines[i].trim() === '') i++
  if (!lines[i].startsWith('答曰：')) throw new Error(`${name}：標題後第一行不是「答曰：」`)
  // 「答曰」段：到空行、下一標題、或「希夷先生曰／玉蟾先生曰／歌曰」為止
  const block = []
  for (; i < lines.length; i++) {
    const l = lines[i]
    if (l.trim() === '' || l.startsWith('=') || /^(希夷先生|玉蟾先生|歌曰)/.test(l.trim())) break
    block.push(l)
  }
  const body = clean(block.join('').replace(/^答曰：/, ''))
  if (body.length < 30) throw new Error(`${name}：段落過短`)
  return { name, text: body }
}

const { revid, text } = await fetchPage()
const lines = text.split('\n')
const sectionStart = lines.findIndex((l) => l.trim() === '===諸星問答論===')
if (sectionStart < 0) throw new Error('找不到「諸星問答論」')

const stars = STARS.map((name) => extract(lines, sectionStart, name))

const out = {
  meta: {
    title: '《紫微斗數全書》卷一·諸星問答論（題陳希夷）',
    source: `https://zh.wikisource.org/wiki/${encodeURI(TITLE)}（revision ${revid}）`,
    version: `維基文庫 revision ${revid}`,
    license: '公有領域（古籍原文）；維基文庫頁面文字以 CC BY-SA 4.0 提供，本檔僅收原文',
    processing:
      '每星取「問X所主」標題下以「答曰：」開頭的第一段（至「希夷先生曰」前；原文內換行合併為一段），去「答曰：」前綴、去空白與換行；不改字。',
  },
  stars,
}
await writeFile(OUT, JSON.stringify(out, null, 2) + '\n')
console.log(`wrote ${OUT}: ${stars.length} stars, revid ${revid}`)
