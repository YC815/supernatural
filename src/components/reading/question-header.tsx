import type { DivinationDetailResponse } from '@/app/api/contracts'
import { Badge } from '@/components/ui/badge'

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

export function QuestionHeader({ detail }: { detail: DivinationDetailResponse }) {
  const { question, understanding } = detail
  const flag = understanding?.safetyFlag
  const notice = flag && flag !== 'none' ? SAFETY_NOTICE[flag] : null
  return (
    <header className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-xs tracking-widest text-muted-foreground">問事</p>
        <h1 className="text-2xl leading-snug font-semibold whitespace-pre-line">{question.text}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Badge variant="outline">{question.topic}</Badge>
        <Badge variant="outline">{question.timeframe}</Badge>
        <span>提問時間 {formatTime(question.askedAt, question.timezone)}</span>
      </div>
      {notice && (
        <div role="note" className="rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm">
          <p className="font-medium">{notice.title}</p>
          <p className="mt-1 leading-7">{notice.body}</p>
        </div>
      )}
    </header>
  )
}
