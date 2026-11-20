import Link from 'next/link'
import type { ReactNode } from 'react'
import type { DivinationDetailResponse } from '@/app/api/contracts'

type SafetyFlag = NonNullable<DivinationDetailResponse['understanding']>['safetyFlag']

/** 需要額外提醒的問題類型。self-harm 附台灣求助管道。 */
const SAFETY_NOTICE: Record<Exclude<SafetyFlag, 'none'>, { title: string; body: string }> = {
  health: {
    title: '關於健康的提醒',
    body: '占卜不能取代診斷與治療。身體不適請就醫，並聽從醫師或藥師的專業意見。',
  },
  legal: {
    title: '關於法律的提醒',
    body: '占卜不能取代法律意見。涉及權利義務、訴訟或契約時，請諮詢律師，或向法律扶助基金會求助。',
  },
  'self-harm': {
    title: '你不是一個人',
    body: '如果你正有傷害自己的念頭，請現在就聯絡：安心專線 1925（24 小時、免費）、生命線 1995、張老師 1980。有立即危險請撥 119 或 110。占卜無法回答這類問題，但有人願意聽你說。',
  },
}

const formatTime = (iso: string, timeZone: string) => {
  try {
    return new Date(iso).toLocaleString('zh-TW', { timeZone, hour12: false })
  } catch {
    return new Date(iso).toLocaleString('zh-TW', { hour12: false })
  }
}

function AskedFor({ id, name }: { id: string | null; name: string | null }) {
  if (id === null || name === null) return <p className="text-sm text-muted-foreground">未帶命盤</p>
  return (
    <p className="text-sm text-muted-foreground">
      以{' '}
      <Link href={`/profiles/${id}`} className="text-foreground underline underline-offset-4">
        {name}
      </Link>{' '}
      的命盤問
    </p>
  )
}

export function QuestionHeader({ detail, action }: { detail: DivinationDetailResponse; action?: ReactNode }) {
  const { question, understanding } = detail
  const flag = understanding?.safetyFlag
  const notice = flag && flag !== 'none' ? SAFETY_NOTICE[flag] : null
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <AskedFor id={detail.profileId} name={detail.profileName} />
        <h1 className="font-serif text-4xl leading-[1.3] font-semibold whitespace-pre-line sm:text-5xl">{question.text}</h1>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="text-foreground">{question.topic}</span>
          <span>{question.timeframe}</span>
          <span className="tabular-nums">提問時間 {formatTime(question.askedAt, question.timezone)}</span>
        </div>
        {action}
      </div>
      {notice && (
        <div role="note" className="rounded-sm border border-border bg-card p-4 text-base">
          <p className="font-medium">{notice.title}</p>
          <p className="reading mt-1">{notice.body}</p>
        </div>
      )}
    </header>
  )
}
