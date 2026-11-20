#!/usr/bin/env node
/**
 * 從中文維基文庫《梅花易數》卷二「體用總訣」機械擷取五種體用關係的原文，
 * 輸出 src/data/meihua/tiyong.json。
 * 用法：node scripts/meihua/build-data.mjs [原始檔快取目錄]
 * 原文不手打：每條都是從來源段落用 regex 取出的子句，取不到就整個失敗。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/meihua/tiyong.json')
const RAW_DIR = process.argv[2] ?? '/private/tmp/claude-501/meihua-raw'
const API = 'https://zh.wikisource.org/w/api.php'
const UA = 'data-fetch/1.0'
const PAGE = '梅花易數/卷二'
const SECTION = '體用總訣'

/**
 * 關係 → 擷取用的子句前綴與吉凶。
 * 子句前綴取自原文（來源用「克」，資料鍵用「剋」）。
 * polarity 只依原文字面：吉／順遂／進益之喜 → 吉；凶／耗失之患 → 凶。
 * 本段原文沒有「平」的說法，故不使用。
 */
const RELATIONS = {
  比和: { prefix: '體用比和', polarity: '吉' }, // 「則百事順遂」
  用生體: { prefix: '用生體', polarity: '吉' }, // 「有進益之喜」
  體生用: { prefix: '體生用', polarity: '凶' }, // 「有耗失之患」
  用剋體: { prefix: '用克體', polarity: '凶' }, // 「諸事凶」
  體剋用: { prefix: '體克用', polarity: '吉' }, // 「諸事吉」
}

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.text()
    if (res.status !== 429 || attempt >= 8) throw new Error(`${res.status} ${url}`)
    await new Promise((r) => setTimeout(r, 30000))
  }
}

async function cached(name, fn) {
  const file = path.join(RAW_DIR, name)
  if (existsSync(file)) return readFile(file, 'utf8')
  const text = await fn()
  await mkdir(RAW_DIR, { recursive: true })
  await writeFile(file, text)
  return text
}

async function fetchPage(title) {
  const raw = await cached(`page-${title.replaceAll('/', '_')}.json`, () =>
    api({ action: 'query', prop: 'revisions', rvprop: 'ids|content', rvslots: 'main', titles: title }),
  )
  const rev = JSON.parse(raw).query.pages[0].revisions[0]
  return { revid: rev.revid, text: rev.slots.main.content }
}

function sectionOf(text, title) {
  const lines = text.split('\n')
  const start = lines.findIndex((l) => l.trim() === `=== ${title} ===`)
  if (start < 0) throw new Error(`找不到小節：${title}`)
  const body = []
  for (let i = start + 1; i < lines.length && !/^=+[^=]/.test(lines[i]); i++) body.push(lines[i])
  return body.join('\n')
}

function clean(s) {
  const out = s.replace(/[\s　]/g, '')
  if (/[{}\[\]<>|=]/.test(out)) throw new Error(`殘留 wiki 標記：${out}`)
  return out
}

// 結論句群：「體克用，諸事吉；用克體，諸事凶。體生用，…；用生體，…。體用比和，…。」
// 同一小節別處也有「用克體固不宜」「體生用，為之洩氣」等說法，所以先錨定這三句再切子句。
function verdictClauses(body) {
  const m = /體克用，[^。]*。[^。]*。[^。]*。/.exec(body)
  if (!m) throw new Error('找不到體用結論句群')
  const clauses = m[0].split(/[；。]/).filter(Boolean)
  if (clauses.length !== 5) throw new Error(`結論子句數 ${clauses.length}：${clauses.join(' / ')}`)
  return clauses
}

function clause(clauses, prefix) {
  const hits = clauses.filter((c) => c.startsWith(`${prefix}，`))
  if (hits.length !== 1) throw new Error(`「${prefix}」子句命中 ${hits.length} 筆`)
  return hits[0]
}

async function main() {
  const { revid, text } = await fetchPage(PAGE)
  const body = clean(sectionOf(text, SECTION))
  const clauses = verdictClauses(body)
  const relations = {}
  for (const [name, { prefix, polarity }] of Object.entries(RELATIONS)) {
    relations[name] = { text: clause(clauses, prefix), polarity }
  }

  const dataset = {
    meta: {
      title: '《梅花易數》卷二「體用生克篇之一．體用總訣」體用五種關係斷語（題宋邵雍）',
      source: `https://zh.wikisource.org/wiki/${PAGE}`,
      version: `取得日期 2026-11-20；${PAGE} revision ${revid}`,
      license:
        '原書為公有領域。來源站文字依維基文庫聲明以 CC BY-SA 4.0 授權（頁面編輯部分）；原文本身著作權已屆滿。',
      processing:
        `從「${SECTION}」小節（去空白與全形縮排）以 regex 逐條擷取子句：比和＝「體用比和，則百事順遂」、用生體＝「用生體，有進益之喜」、體生用＝「體生用，有耗失之患」、用剋體＝「用克體，諸事凶」、體剋用＝「體克用，諸事吉」。` +
        '子句取到下一個「；」或「。」之前，不含結尾標點；用字照來源（來源作「克」，資料鍵作「剋」）。' +
        '該小節別處另有「體用之間，比和則吉」「用克體固不宜」等零散說法，一律取「體克用，諸事吉；用克體，諸事凶。體生用，有耗失之患；用生體，有進益之喜。體用比和，則百事順遂。」這個結論句群裡的子句。' +
        'polarity 依原文字面：順遂、進益之喜、諸事吉 → 吉；耗失之患、諸事凶 → 凶；本段無「平」。對照表在 scripts/meihua/build-data.mjs 的 RELATIONS 常數。',
    },
    relations,
  }
  await writeFile(OUT, JSON.stringify(dataset, null, 2) + '\n')
  console.log(`wrote ${OUT}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
