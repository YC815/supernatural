/** 把 API 回來的資料組成 CardScene。純函式，不碰 DOM。 */
import type { DivinationDetailResponse, ProfileResponse } from '@/app/api/contracts'
import { classifyEngines } from '@/components/reading/star-chart'
import { ENGINE_META, ENGINE_ORDER, engineName } from '@/components/reading/engines'
import type { Cited, NatalIntegration, PersonaCard, ShareCard, Stage2 } from '@/llm/schemas'
import { DEFAULT_PROFILE_NAME } from '@/components/profile/api'
import type { CardScene, StarRole } from './render'

const NOTICE = {
  health: '占卜不取代醫療專業意見',
  legal: '占卜不取代法律專業意見',
} as const

const DEFAULT_FOOTNOTE = '排盤由程式算，解讀由 AI 整理'

export function dateLabel(iso: string, timeZone?: string): string {
  const opts = { year: 'numeric', month: '2-digit', day: '2-digit' } as const
  try {
    return new Date(iso).toLocaleDateString('zh-TW', { ...opts, timeZone })
  } catch {
    return new Date(iso).toLocaleDateString('zh-TW', opts)
  }
}

const sourceLabel = (citations: { engine: string }[]) =>
  [...new Set(citations.map((c) => c.engine))].map(engineName).join('・')

const byKind = (engines: string[], kind: 'divination' | 'natal') =>
  ENGINE_ORDER.filter((id) => engines.includes(id) && ENGINE_META[id].kind === kind)

/** 沒綁個人檔案、或檔案沒取名（預設「未命名」）就不寫。 */
export function askerLine(name: string | null): string | undefined {
  const trimmed = name?.trim()
  return trimmed && trimmed !== DEFAULT_PROFILE_NAME ? `${trimmed} 問` : undefined
}

export function divinationScene(detail: DivinationDetailResponse, card: ShareCard, stage2: Stage2): CardScene {
  const { question } = detail
  const flag = detail.understanding?.safetyFlag
  const engines = detail.readings.map((r) => r.engine)
  return {
    id: detail.id,
    meta: `${question.topic}・${question.timeframe}・${dateLabel(question.askedAt, question.timezone)}`,
    subject: { seal: '問', text: card.question, size: 'question', byline: askerLine(detail.profileName) },
    headline: { seal: '答', text: card.headline },
    points: card.points.map((p) => ({ text: p.text, source: sourceLabel(p.citations) })),
    advice: card.advice.text,
    rings: [byKind(engines, 'divination'), byKind(engines, 'natal')],
    roles: classifyEngines(stage2),
    caption: (total, cited) => `${total} 套術數裡，答案引用了 ${cited} 套`,
    footnote: flag === 'health' || flag === 'legal' ? NOTICE[flag] : DEFAULT_FOOTNOTE,
  }
}

const enginesOf = (items: Cited[]) => items.flatMap((i) => i.citations.map((c) => c.engine))

/** 看人：畫像與各面向引用的＝金星；只出現在共識或說法不一的＝空心星。 */
export function personaRoles(integration: NatalIntegration): Map<string, StarRole> {
  const roles = new Map<string, StarRole>()
  const contrast = [...enginesOf(integration.consensus), ...integration.conflicts.flatMap((c) => c.sides.map((s) => s.engine))]
  for (const id of contrast) roles.set(id, 'contrast')
  for (const id of enginesOf([...integration.portrait, ...integration.topics])) roles.set(id, 'answer')
  return roles
}

export function personaScene(
  profile: ProfileResponse,
  engines: string[],
  card: PersonaCard,
  integration: NatalIntegration,
  today: Date,
): CardScene {
  return {
    id: profile.id,
    meta: `人物卡・${dateLabel(today.toISOString())}`,
    subject: { seal: '名', text: profile.name, size: 'name' },
    headline: { seal: '命', text: card.headline },
    points: card.traits.map((t) => ({ text: t.text, source: `${t.topic}・${sourceLabel(t.citations)}` })),
    advice: card.advice.text,
    rings: [byKind(engines, 'natal')],
    roles: personaRoles(integration),
    caption: (total, cited) => `${total} 套命盤裡，解析引用了 ${cited} 套`,
    footnote: DEFAULT_FOOTNOTE,
  }
}
