/**
 * 分享圖：1080×1920（9:16）石刻星圖卡。只在瀏覽器跑（canvas＋已載入的網站字型）。
 *
 * 版面由上往下：站名列 → 主題（問事卡「問」／人物卡「名」）→ 星圖（吃剩下的高度）
 * → 結論（「答」／「命」）＋理由 →「宜」石板 → 頁尾。
 * 文字區塊先量高度，星圖最後補空位；字數上限見 SHARE_LIMITS，這裡的字級是照那組上限排的。
 */
import { engineName } from '@/components/reading/engines'
import { wrapBalanced } from './wrap'

export const CARD_WIDTH = 1080
export const CARD_HEIGHT = 1920

/**
 * 分享圖固定用石刻原版（深色），不跟系統深淺色走。數值對應 globals.css 深色 token；
 * canvas 讀不到 media query 底下的另一組變數，只好在這裡抄一份，改 token 時要一起改。
 */
const C = {
  background: '#0D1522',
  card: '#142033',
  foreground: '#E4E8EE',
  muted: '#9AA8BC',
  border: '#2A3A52',
  primary: '#D4B062',
  engrave: '#5C6F8A',
}

const FRAME = 48
const X = 96
const CONTENT_W = CARD_WIDTH - X * 2
/** 印章欄寬：「問」「答」「宜」放這欄，文字從欄右邊開始 */
const GUTTER = 76
const SEAL = 48

export type StarRole = 'answer' | 'contrast' | 'plain'

/** 一張卡要畫的全部內容；問事卡、人物卡各自組出來（見 scenes.ts）。 */
export interface CardScene {
  /** 當石紋亂數種子，同一筆每次畫出來一樣 */
  id: string
  /** 站名列右側：主題、時間範圍、日期這類 */
  meta: string
  /** byline：主題下方一行小字，例如問事卡的「陳小明 問」 */
  subject: { seal: string; text: string; size: 'question' | 'name'; byline?: string }
  headline: { seal: string; text: string }
  points: { text: string; source: string }[]
  advice: string
  /** 由外到內每圈的 engine id；答案引用的星畫金色 */
  rings: string[][]
  roles: Map<string, StarRole>
  caption: (total: number, cited: number) => string
  /** 頁尾右側 */
  footnote: string
}

interface Fonts {
  serif: string
  sans: string
}

function readFonts(): Fonts {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  const join = (...xs: string[]) => xs.filter(Boolean).join(', ')
  return {
    serif: join(v('--font-chiron-sung'), '"Songti TC"', '"Noto Serif TC"', 'serif'),
    sans: join(v('--font-geist-sans'), '"PingFang TC"', '"Noto Sans TC"', '"Microsoft JhengHei"', 'sans-serif'),
  }
}

interface TextStyle {
  family: 'serif' | 'sans'
  size: number
  lineHeight: number
  color: string
  weight: number
}

const STYLE = {
  site: { family: 'serif', size: 34, lineHeight: 1.2, color: C.muted, weight: 600 },
  meta: { family: 'sans', size: 28, lineHeight: 1.2, color: C.muted, weight: 400 },
  byline: { family: 'sans', size: 30, lineHeight: 1.3, color: C.muted, weight: 400 },
  question: { family: 'serif', size: 56, lineHeight: 1.42, color: C.foreground, weight: 600 },
  name: { family: 'serif', size: 72, lineHeight: 1.3, color: C.foreground, weight: 600 },
  headline: { family: 'serif', size: 72, lineHeight: 1.32, color: C.primary, weight: 600 },
  point: { family: 'sans', size: 40, lineHeight: 1.55, color: C.foreground, weight: 400 },
  source: { family: 'sans', size: 28, lineHeight: 1.4, color: C.muted, weight: 400 },
  advice: { family: 'sans', size: 40, lineHeight: 1.55, color: C.foreground, weight: 400 },
  seal: { family: 'serif', size: 28, lineHeight: 1, color: C.engrave, weight: 600 },
  star: { family: 'sans', size: 26, lineHeight: 1, color: C.foreground, weight: 400 },
  caption: { family: 'sans', size: 28, lineHeight: 1.4, color: C.muted, weight: 400 },
  footer: { family: 'sans', size: 26, lineHeight: 1.4, color: C.muted, weight: 400 },
} satisfies Record<string, TextStyle>

const fontOf = (s: TextStyle, fonts: Fonts) => `${s.weight} ${s.size}px ${fonts[s.family]}`
const lineOf = (s: TextStyle) => s.size * s.lineHeight

interface Block {
  lines: string[]
  style: TextStyle
  height: number
}

function block(ctx: CanvasRenderingContext2D, fonts: Fonts, text: string, style: TextStyle, width: number): Block {
  ctx.font = fontOf(style, fonts)
  const lines = wrapBalanced(text, width, (t) => ctx.measureText(t).width)
  return { lines, style, height: lines.length * lineOf(style) }
}

/** 逐行畫；y 是區塊頂端。行內文字垂直置中在行高裡。 */
function drawBlock(ctx: CanvasRenderingContext2D, fonts: Fonts, b: Block, x: number, y: number) {
  ctx.font = fontOf(b.style, fonts)
  ctx.fillStyle = b.style.color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  b.lines.forEach((line, i) => ctx.fillText(line, x, y + lineOf(b.style) * (i + 0.5)))
}

function drawText(
  ctx: CanvasRenderingContext2D,
  fonts: Fonts,
  text: string,
  style: TextStyle,
  x: number,
  y: number,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = fontOf(style, fonts)
  ctx.fillStyle = style.color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}

/** 印章：方框裡一個字。gold＝跟答案有關的那幾枚。 */
function drawSeal(ctx: CanvasRenderingContext2D, fonts: Fonts, char: string, x: number, y: number, gold: boolean) {
  const color = gold ? C.primary : C.engrave
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, SEAL - 2, SEAL - 2)
  drawText(ctx, fonts, char, { ...STYLE.seal, color }, x + SEAL / 2, y + SEAL / 2 + 1, 'center')
}

/** 可重現的小亂數（mulberry32），只用來撒石紋，不碰任何排盤。 */
function seeded(seed: string) {
  let a = 0
  for (const ch of seed) a = (Math.imul(a ^ ch.charCodeAt(0), 2654435761) + 1) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function drawStone(ctx: CanvasRenderingContext2D, id: string) {
  ctx.fillStyle = C.background
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  // 石面微微的明暗：中上方稍亮，四角收暗
  const glow = ctx.createRadialGradient(CARD_WIDTH / 2, CARD_HEIGHT * 0.38, 0, CARD_WIDTH / 2, CARD_HEIGHT * 0.38, CARD_HEIGHT * 0.7)
  glow.addColorStop(0, 'rgba(26, 40, 64, 0.55)')
  glow.addColorStop(1, 'rgba(13, 21, 34, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT)
  // 石紋顆粒
  const rand = seeded(id)
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(228, 232, 238, ${0.015 + rand() * 0.04})`
    const size = rand() < 0.85 ? 1.5 : 2.5
    ctx.fillRect(rand() * CARD_WIDTH, rand() * CARD_HEIGHT, size, size)
  }
  // 刻框
  ctx.strokeStyle = C.border
  ctx.lineWidth = 1.5
  ctx.strokeRect(FRAME, FRAME, CARD_WIDTH - FRAME * 2, CARD_HEIGHT - FRAME * 2)
}

function rule(ctx: CanvasRenderingContext2D, y: number) {
  ctx.strokeStyle = C.border
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(X, y)
  ctx.lineTo(X + CONTENT_W, y)
  ctx.stroke()
}

type Box = { x: number; y: number; w: number; h: number }
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, role: StarRole) {
  ctx.beginPath()
  if (role === 'answer') {
    ctx.arc(x, y, 10, 0, Math.PI * 2)
    ctx.fillStyle = C.primary
    ctx.fill()
  } else if (role === 'contrast') {
    ctx.arc(x, y, 9, 0, Math.PI * 2)
    ctx.fillStyle = C.background
    ctx.fill()
    ctx.strokeStyle = C.foreground
    ctx.lineWidth = 2
    ctx.stroke()
  } else {
    ctx.arc(x, y, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = C.engrave
    ctx.fill()
  }
}

/**
 * 金星標籤：先試朝外那側，再試另一側、上、下；跟已放的標籤或星點撞到就換位置，全撞就不標
 * （星圖下方的圖說仍有數字）。
 */
function placeLabels(
  ctx: CanvasRenderingContext2D,
  fonts: Fonts,
  stars: { id: string; x: number; y: number; cos: number }[],
  /** 所有星點（含沒被引用的），標籤不能壓到 */
  obstacles: { x: number; y: number }[],
) {
  ctx.font = fontOf(STYLE.star, fonts)
  const h = STYLE.star.size + 6
  const taken: Box[] = obstacles.map((s) => ({ x: s.x - 12, y: s.y - 12, w: 24, h: 24 }))
  for (const s of stars) {
    const name = engineName(s.id)
    const w = ctx.measureText(name).width
    const right: Box = { x: s.x + 20, y: s.y - h / 2, w, h }
    const left: Box = { x: s.x - 20 - w, y: s.y - h / 2, w, h }
    const above: Box = { x: s.x - w / 2, y: s.y - 18 - h, w, h }
    const below: Box = { x: s.x - w / 2, y: s.y + 18, w, h }
    const order = s.cos >= 0 ? [right, left, above, below] : [left, right, above, below]
    const spot = order.find((b) => !taken.some((t) => overlaps(b, t)))
    if (!spot) continue
    taken.push(spot)
    drawText(ctx, fonts, name, STYLE.star, spot.x, spot.y + h / 2)
  }
}

/** 星圖放不下時的退化版：一排星點，跟星圖同樣的角色樣式。 */
function drawStarStrip(ctx: CanvasRenderingContext2D, scene: CardScene, cy: number) {
  const ids = scene.rings.flat()
  const step = CONTENT_W / Math.max(ids.length, 1)
  ctx.strokeStyle = C.border
  ctx.lineWidth = 1.5
  ctx.setLineDash([3, 10])
  ctx.beginPath()
  ctx.moveTo(X, cy)
  ctx.lineTo(X + CONTENT_W, cy)
  ctx.stroke()
  ctx.setLineDash([])
  ids.forEach((id, i) => drawStar(ctx, X + step * (i + 0.5), cy, scene.roles.get(id) ?? 'plain'))
  return { total: ids.length, cited: ids.filter((id) => scene.roles.get(id) === 'answer').length }
}

/** 星圖：跟結果頁同一套規則（外圈看事、內圈命盤；金星＝被答案引用）。 */
function drawStarChart(
  ctx: CanvasRenderingContext2D,
  fonts: Fonts,
  scene: CardScene,
  cx: number,
  cy: number,
  outerR: number,
) {
  const rings = scene.rings.filter((ids) => ids.length > 0)
  const total = rings.reduce((n, ids) => n + ids.length, 0)
  const radii = rings.map((_, i) => outerR * (i === 0 ? 1 : 0.55))
  const stars = rings.flatMap((ids, ring) =>
    ids.map((id, i) => {
      const offset = ring === 0 ? 0 : Math.PI / Math.max(total, 1)
      const angle = -Math.PI / 2 + offset + (i / ids.length) * Math.PI * 2
      const r = radii[ring]
      return { id, role: scene.roles.get(id) ?? 'plain', x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle), cos: Math.cos(angle) }
    }),
  )

  ctx.strokeStyle = C.border
  ctx.lineWidth = 1.5
  radii.forEach((r, i) => {
    ctx.setLineDash(i === 0 ? [3, 10] : [])
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  })
  ctx.setLineDash([])

  const answered = stars.filter((s) => s.role === 'answer')
  ctx.strokeStyle = C.engrave
  ctx.lineWidth = 1.5
  for (const s of answered) {
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(s.x, s.y)
    ctx.stroke()
  }
  ctx.fillStyle = C.engrave
  ctx.beginPath()
  ctx.arc(cx, cy, 4, 0, Math.PI * 2)
  ctx.fill()

  for (const s of stars) drawStar(ctx, s.x, s.y, s.role)
  placeLabels(ctx, fonts, answered, stars)
  return { total, cited: answered.length }
}

/** 要先載入的字：canvas 不會自己去抓 unicode-range 切片，沒載到就會掉回系統字。 */
async function loadFonts(fonts: Fonts, scene: CardScene) {
  const serifText = ['Supernatural', scene.subject.seal, scene.subject.text, scene.headline.seal, scene.headline.text, '宜'].join('')
  const sansText = [
    scene.meta,
    scene.subject.byline ?? '',
    scene.footnote,
    scene.caption(0, 0),
    '0123456789｜中西術數整合占卜',
    ...scene.points.flatMap((p) => [p.text, p.source]),
    scene.advice,
    ...scene.rings.flat().map(engineName),
  ].join('')
  await Promise.all([
    document.fonts.load(`600 56px ${fonts.serif}`, serifText),
    document.fonts.load(`400 40px ${fonts.sans}`, sansText),
  ])
  await document.fonts.ready
}

export async function renderCard(scene: CardScene): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('瀏覽器不支援畫圖（canvas）')
  const fonts = readFonts()
  await loadFonts(fonts, scene)

  drawStone(ctx, scene.id)
  const textX = X + GUTTER
  const textW = CONTENT_W - GUTTER

  // 站名列
  drawText(ctx, fonts, 'Supernatural', STYLE.site, X, 140)
  drawText(ctx, fonts, scene.meta, STYLE.meta, X + CONTENT_W, 140, 'right')
  rule(ctx, 196)

  // 問／名
  const qTop = 256
  const subjectStyle = STYLE[scene.subject.size]
  const question = block(ctx, fonts, scene.subject.text, subjectStyle, textW)
  drawSeal(ctx, fonts, scene.subject.seal, X, qTop + (lineOf(subjectStyle) - SEAL) / 2, false)
  drawBlock(ctx, fonts, question, textX, qTop)
  const byline = scene.subject.byline
  const bylineH = byline ? 16 + lineOf(STYLE.byline) : 0
  if (byline) drawText(ctx, fonts, byline, STYLE.byline, textX, qTop + question.height + 16 + lineOf(STYLE.byline) / 2)

  // 由下往上排：頁尾 → 宜 → 理由 → 答
  const footerRule = CARD_HEIGHT - FRAME - 104
  const slabPad = 36
  const adviceW = CONTENT_W - slabPad * 2 - GUTTER
  const advice = block(ctx, fonts, scene.advice, STYLE.advice, adviceW)
  const slabH = slabPad * 2 + Math.max(advice.height, SEAL)
  const slabTop = footerRule - 56 - slabH

  const points = scene.points.map((p) => ({ text: block(ctx, fonts, p.text, STYLE.point, textW), source: p.source }))
  const pointGap = 32
  const pointH = (p: (typeof points)[number]) => p.text.height + 6 + lineOf(STYLE.source)
  const pointsH = points.reduce((sum, p) => sum + pointH(p), 0) + pointGap * (points.length - 1)
  const pointsTop = slabTop - 52 - pointsH

  const headline = block(ctx, fonts, scene.headline.text, STYLE.headline, textW)
  const headlineTop = pointsTop - 36 - headline.height

  // 星圖吃中間剩下的高度；太擠就不畫，文字優先
  const regionTop = qTop + question.height + bylineH + 48
  const regionBottom = headlineTop - 56
  const captionH = lineOf(STYLE.caption)
  const outerR = Math.min((regionBottom - regionTop - captionH - 28 - 24) / 2, 250)
  const regionH = regionBottom - regionTop
  if (outerR >= 110) {
    const used = outerR * 2 + 24 + 28 + captionH
    const top = regionTop + (regionH - used) / 2
    const cy = top + 12 + outerR
    const { total, cited } = drawStarChart(ctx, fonts, scene, CARD_WIDTH / 2, cy, outerR)
    drawText(ctx, fonts, scene.caption(total, cited), STYLE.caption, CARD_WIDTH / 2, cy + outerR + 12 + 28 + captionH / 2, 'center')
  } else if (regionH >= 20 + 24 + captionH) {
    const used = 20 + 24 + captionH
    const cy = regionTop + (regionH - used) / 2 + 10
    const { total, cited } = drawStarStrip(ctx, scene, cy)
    drawText(ctx, fonts, scene.caption(total, cited), STYLE.caption, CARD_WIDTH / 2, cy + 10 + 24 + captionH / 2, 'center')
  }

  // 答／命
  drawSeal(ctx, fonts, scene.headline.seal, X, headlineTop + (lineOf(STYLE.headline) - SEAL) / 2, true)
  drawBlock(ctx, fonts, headline, textX, headlineTop)

  let y = pointsTop
  for (const p of points) {
    const dotY = y + lineOf(STYLE.point) / 2
    ctx.fillStyle = C.primary
    ctx.beginPath()
    ctx.arc(X + SEAL / 2, dotY, 5, 0, Math.PI * 2)
    ctx.fill()
    drawBlock(ctx, fonts, p.text, textX, y)
    drawText(ctx, fonts, p.source, STYLE.source, textX, y + p.text.height + 6 + lineOf(STYLE.source) / 2)
    y += pointH(p) + pointGap
  }

  // 宜
  ctx.fillStyle = C.card
  ctx.fillRect(X, slabTop, CONTENT_W, slabH)
  ctx.strokeStyle = C.border
  ctx.lineWidth = 1.5
  ctx.strokeRect(X, slabTop, CONTENT_W, slabH)
  const adviceTop = slabTop + (slabH - advice.height) / 2
  drawSeal(ctx, fonts, '宜', X + slabPad, adviceTop + (lineOf(STYLE.advice) - SEAL) / 2, true)
  drawBlock(ctx, fonts, advice, X + slabPad + GUTTER, adviceTop)

  // 頁尾
  rule(ctx, footerRule)
  const footerY = footerRule + 52
  drawText(ctx, fonts, 'Supernatural｜中西術數整合占卜', STYLE.footer, X, footerY)
  drawText(ctx, fonts, scene.footnote, STYLE.footer, X + CONTENT_W, footerY, 'right')

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('圖片輸出失敗'))), 'image/png'),
  )
}
