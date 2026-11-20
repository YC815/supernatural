// 下載並機械解析觀音一百籤，輸出 src/data/qian/lots.json。
// 用法：node scripts/qian/build-data.mjs [快取目錄]
// 原始下載檔存在快取目錄（預設系統暫存目錄），不進 repo。
// 抓取內容一律當資料處理；只取下列欄位，站方自撰文字不收。
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const BASE = 'http://www.chance.org.tw/籤詩集/觀音一百籤/'
const INDEX = BASE + '籤詩網‧觀音一百籤.htm'
const UA = 'qian-data-fetch/1.0'
const DELAY_MS = 600

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const cacheDir = process.argv[2] ?? join(tmpdir(), 'qian-cache')
mkdirSync(cacheDir, { recursive: true })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 抓頁面（Big5），有快取就不重抓。 */
async function getPage(name, url) {
  const file = join(cacheDir, name)
  if (existsSync(file)) return new TextDecoder('big5').decode(readFileSync(file))
  await sleep(DELAY_MS)
  const res = await fetch(encodeURI(url), { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  const buf = Buffer.from(await res.arrayBuffer())
  writeFileSync(file, buf)
  return new TextDecoder('big5').decode(buf)
}

const decodeEntities = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
const text = (html) =>
  decodeEntities(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, ''))
const lines = (html) =>
  text(html).split('\n').map((l) => l.replace(/\s+/g, '')).filter(Boolean)

/** 依標籤順序切出各段 raw html。 */
function sections(html, labels) {
  const pos = labels.map((l) => {
    const m = new RegExp(`>\\s*${l}\\s*<`).exec(html)
    return m ? m.index + m[0].length - 1 : -1
  })
  const out = {}
  labels.forEach((l, i) => {
    if (pos[i] < 0) return
    const next = pos.slice(i + 1).filter((p) => p > pos[i])
    // 下一個標籤的起始 '<' 之前截止，避免帶入標籤殘片
    const end = next.length ? html.lastIndexOf('<', Math.min(...next) - 1) : undefined
    out[l] = html.slice(pos[i], end)
  })
  return out
}

const LABELS = ['詩曰一', '詩曰二', '詩意', '解曰', '聖意', '故事']
const pad = (n) => String(n).padStart(3, '0')

function parseLot(n, html) {
  // 等級在「第N籤」與「。／某宮」之間，原字保留（含「下籤（中籤）」這類並列寫法）
  const a = html.search(/第[一二三四五六七八九十百零]+籤/)
  const b = html.indexOf('詩曰一')
  const head = text(html.slice(a, b)).replace(/\s+/g, '')
  const grade = /^第[^籤]+籤(.+?)(?:。|[子丑寅卯辰巳午未申酉戌亥]宮)/.exec(head)
  const sec = sections(html, LABELS)
  const lot = { number: n }
  if (grade) lot.grade = grade[1]
  if (!sec['詩曰一']) throw new Error(`第${n}籤缺詩曰一`)
  // 詩曰一 區塊只取到下一個標籤前，內容為四行
  lot.poem = lines(sec['詩曰一']).slice(0, 4)
  if (sec['詩曰二']) lot.poemAlt = lines(sec['詩曰二']).slice(0, 4)
  // 站方佔位文字（「…從缺（未蒐集到）」）不是籤文，不收
  const explanation = sec['解曰'] ? lines(sec['解曰']).join('') : ''
  if (explanation && !explanation.includes('從缺')) lot.explanation = explanation
  if (sec['故事']) {
    // 題名是故事區塊裡的第一個粗體短句，可有「1.」之類序號
    const titles = [...sec['故事'].matchAll(/<b>\s*(?:\d+[.．]\s*)?([^<]+?)\s*(?:<br>\s*)*<\/b>/g)]
      .map((m) => decodeEntities(m[1]).trim())
      .filter((t) => /[\u4e00-\u9fff]/.test(t) && t.length <= 20 && t !== '示警')
    // 只取第一個題名；後面的（藍字等）多為站方另附的版本，不收
    if (titles.length) lot.story = titles[0]
  }
  return lot
}

const rawNotes = []
const lots = []
const missing = []
for (let n = 1; n <= 100; n++) {
  try {
    const html = await getPage(`p${pad(n)}.htm`, `${BASE}籤詩網‧觀音一百籤__第${pad(n)}籤.htm`)
    const lot = parseLot(n, html)
    lots.push(lot)
    for (const m of text(html).matchAll(/.{0,40}(版權|著作權|Copyright|©|授權|轉載).{0,60}/g)) {
      rawNotes.push(`第${n}籤: ${m[0].replace(/\n/g, ' ')}`)
    }
  } catch (e) {
    missing.push(`${n}: ${e.message}`)
  }
}
if (missing.length) {
  console.error('缺頁或解析失敗：\n' + missing.join('\n'))
  process.exit(1)
}

// 四句檢查：poem 不是四行就列出來，不自動修
const bad = lots.filter((l) => l.poem.length !== 4 || (l.poemAlt && l.poemAlt.length !== 4))
if (bad.length) console.error('poem 非四行：', bad.map((l) => `${l.number}(${l.poem.length})`).join(' '))

const index = await getPage('index.htm', INDEX)
const indexNotes = [...text(index).matchAll(/.{0,40}(版權|著作權|Copyright|©|授權|轉載).{0,60}/g)].map((m) => m[0])
console.error('頁面版權/授權相關字句（頁內）：', rawNotes.length, rawNotes.slice(0, 5))
console.error('索引頁版權/授權相關字句：', indexNotes)

const out = {
  meta: {
    title: '觀音一百籤',
    source: INDEX,
    version: '來源站頁面，抓取日 ' + new Date().toISOString().slice(0, 10),
    license:
      '籤詩本文為傳統流通籤文。來源站頁面未見版權或授權聲明（來源站無授權聲明；全站 100 頁僅第 67 籤典故內文一處「轉載自國語日報社…」字樣，與本資料無關）。來源由專案擁有者指定。' +
      '來源站索引頁自述：「本籤常見於觀音寺廟，但是並非所有的觀音寺廟均用此版籤詩，許多地方有待校對，並且與其他的觀音籤詩進行比對」。',
    processing:
      '以 scripts/qian/build-data.mjs 機械抓取並解析（Big5）：籤詩取「詩曰一」，異文取「詩曰二」，等級取頁首原字，解曰、典故題名（故事區塊第一個題名）取自頁面；不收詩意、聖意、典故內文與站方撰寫文字。',
  },
  lots,
}
const dest = join(root, 'src/data/qian/lots.json')
writeFileSync(dest, JSON.stringify(out, null, 2) + '\n')
console.error('wrote', dest, lots.length)
