#!/usr/bin/env node
/**
 * 下載姓名學資料並轉成 src/data/name/*.json。
 * 用法：node scripts/name/build-data.mjs [原始檔快取目錄]
 *  - kangxi.json：breezyreeds/kangxi-strokecount（MIT）康熙筆畫，只留 U+3400–4DBF、U+4E00–9FFF
 *  - shuli81.json、sancai125.json：shunshi-ai/naming-mcp packages/naming-core/data（MIT）
 * 解說文字是 naming-mcp 作者自寫，不是熊崎原典；source 一律標「naming-mcp 整理」。
 * 上游為簡體，用 opencc-js（cn → twp）轉成台灣繁體。
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import * as OpenCC from 'opencc-js'

/** 上游文字是簡體：轉成台灣繁體（含台灣慣用詞）。 */
const toTw = OpenCC.Converter({ from: 'cn', to: 'twp' })
const tw = (v) =>
  typeof v === 'string'
    ? toTw(v)
    : Array.isArray(v)
      ? v.map(tw)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tw(x)]))
        : v

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = path.join(ROOT, 'src/data/name')
const RAW_DIR = process.argv[2] ?? path.join(ROOT, 'node_modules/.cache/name-raw')

const KANGXI_COMMIT = '778d23d0566066ab19906557755b882818ec0a06'
const NAMING_COMMIT = '4a559edf2f5191e91d3a4a10736c3e74a413eb9e'
const KANGXI_URL = `https://raw.githubusercontent.com/breezyreeds/kangxi-strokecount/${KANGXI_COMMIT}/kangxi-strokecount.csv`
const NAMING_URL = (f) =>
  `https://raw.githubusercontent.com/shunshi-ai/naming-mcp/${NAMING_COMMIT}/packages/naming-core/data/${f}`

async function fetchRaw(url, name) {
  const file = path.join(RAW_DIR, name)
  if (existsSync(file)) return readFile(file)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  await mkdir(RAW_DIR, { recursive: true })
  await writeFile(file, buf)
  return buf
}

const inRange = (cp) => (cp >= 0x3400 && cp <= 0x4dbf) || (cp >= 0x4e00 && cp <= 0x9fff)

async function kangxi() {
  const text = (await fetchRaw(KANGXI_URL, 'kangxi.csv')).toString('utf8').replace(/^﻿/, '')
  const byStroke = {}
  for (const line of text.split(/\r?\n/)) {
    const m = /^U\+([0-9A-F]+),\d+,(.),(\d+)$/u.exec(line)
    if (!m) continue
    const cp = parseInt(m[1], 16)
    if (!inRange(cp)) continue
    ;(byStroke[Number(m[3])] ??= []).push(m[2])
  }
  const strokes = {}
  for (const k of Object.keys(byStroke).sort((a, b) => a - b)) strokes[k] = byStroke[k].join('')
  const meta = {
    title: '康熙字典筆畫（breezyreeds/kangxi-strokecount）',
    source: 'https://github.com/breezyreeds/kangxi-strokecount',
    version: `commit ${KANGXI_COMMIT}`,
    license: 'MIT License, Copyright (c) 2018 Kawai Lo',
    processing: 'CSV 去 BOM、CRLF；只留 CJK 統一漢字（U+4E00–9FFF）與擴充 A（U+3400–4DBF）；格式為 筆畫數 → 該筆畫的所有字連成的字串',
  }
  await writeFile(path.join(OUT, 'kangxi.json'), JSON.stringify({ meta, strokes }) + '\n')
}

async function gz(name) {
  return JSON.parse(gunzipSync(await fetchRaw(NAMING_URL(name), name)).toString('utf8'))
}

const NAMING_META = {
  source: 'https://github.com/shunshi-ai/naming-mcp（packages/naming-core/data）',
  version: `commit ${NAMING_COMMIT}`,
  license: 'MIT License',
  author: 'naming-mcp 整理',
}

async function shuli() {
  const raw = await gz('shuli-81.json.gz')
  const entries = {}
  for (let n = 1; n <= 81; n++) {
    const e = raw[String(n)]
    if (!e) throw new Error(`shuli 缺 ${n}`)
    entries[n] = tw({ level: e.level, poem: e.poem, text: e.text, keywords: e.keywords, ...(e.level_note ? { levelNote: e.level_note } : {}) })
  }
  const meta = {
    ...NAMING_META,
    title: '81 數理（等級、詩、解說）',
    note: '等級依熊崎系傳承；poem 與解說文字為 naming-mcp 作者自寫，不是熊崎原典。上游為簡體，以 opencc-js（cn→twp）轉為台灣繁體。',
  }
  await writeFile(path.join(OUT, 'shuli81.json'), JSON.stringify({ meta, entries }) + '\n')
}

async function sancai() {
  const raw = await gz('sancai-125.json.gz')
  if (Object.keys(raw).length !== 125) throw new Error('sancai 不是 125 筆')
  const meta = {
    ...NAMING_META,
    title: '三才配置 125 表',
    note: '等級取自公開 125 表；解說文字為 naming-mcp 作者自寫，不是古籍原文。上游為簡體，以 opencc-js（cn→twp）轉為台灣繁體。',
  }
  await writeFile(path.join(OUT, 'sancai125.json'), JSON.stringify({ meta, entries: tw(raw) }) + '\n')
}

await mkdir(OUT, { recursive: true })
await kangxi()
await shuli()
await sancai()
