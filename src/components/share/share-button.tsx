'use client'

import type { DivinationDetailResponse, ProfileResponse } from '@/app/api/contracts'
import { fetchShareCard } from '@/components/reading/api'
import { profilesApi } from '@/components/profile/api'
import type { NatalIntegration, Stage2 } from '@/llm/schemas'
import { renderCard } from './render'
import { dateLabel, divinationScene, personaScene } from './scenes'
import { ShareDialogButton } from './share-dialog'

const pngFile = (blob: Blob, name: string) => new File([blob], `${name}.png`, { type: 'image/png' })
const stamp = (iso: string, timeZone?: string) => dateLabel(iso, timeZone).replaceAll('/', '')

/** 問事結果的分享圖。自傷類問題不提供。 */
export function ShareButton({ detail, stage2 }: { detail: DivinationDetailResponse; stage2: Stage2 | null }) {
  if (detail.understanding?.safetyFlag === 'self-harm') return null
  const build = async () => {
    if (!stage2) throw new Error('總整合還沒完成')
    const card = await fetchShareCard(detail.id)
    const blob = await renderCard(divinationScene(detail, card, stage2))
    return pngFile(blob, `supernatural-${stamp(detail.question.askedAt, detail.question.timezone)}`)
  }
  return (
    <ShareDialogButton
      label="分享結果"
      title="分享圖"
      description="把問題和結論濃縮成一張直式圖，可以直接傳給朋友或發限動。"
      alt={`分享圖：${detail.question.text}`}
      shareTitle={detail.question.text}
      disabledReason={stage2 ? undefined : '總整合出來之後就能分享'}
      build={build}
    />
  )
}

/** 看人頁的人物卡。 */
export function PersonaButton({
  profile,
  engines,
  integration,
}: {
  profile: ProfileResponse
  engines: string[]
  integration: NatalIntegration | null
}) {
  const build = async () => {
    if (!integration) throw new Error('整體解析還沒完成')
    const card = await profilesApi.persona(profile.id)
    const now = new Date()
    const blob = await renderCard(personaScene(profile, engines, card, integration, now))
    return pngFile(blob, `supernatural-${profile.name}-${stamp(now.toISOString())}`)
  }
  return (
    <ShareDialogButton
      label="人物卡"
      title="人物卡"
      description="把幾張命盤合起來的你，濃縮成一張直式圖。上面只有名字，沒有出生資料。"
      alt={`${profile.name}的人物卡`}
      shareTitle={`${profile.name}的人物卡`}
      disabledReason={integration ? undefined : '整體解析出來之後就能做人物卡'}
      build={build}
    />
  )
}
