'use client'

import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { ApiError, streamFollowup } from './api'
import { LLM_UNAVAILABLE } from './state'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

const ROLE_LABEL: Record<ChatMessage['role'], string> = { user: '你', assistant: '解讀' }

function Message({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user'
  return (
    <li className={cn('flex flex-col gap-1', mine && 'items-end')}>
      <span className="text-xs text-muted-foreground">{ROLE_LABEL[message.role]}</span>
      <p
        className={cn(
          'max-w-[92%] rounded-lg px-3 py-2 text-base leading-relaxed whitespace-pre-wrap',
          mine ? 'bg-primary text-primary-foreground' : 'bg-muted',
        )}
      >
        {message.content || '…'}
      </p>
    </li>
  )
}

function errorText(err: unknown): string {
  if (err instanceof ApiError && err.status === LLM_UNAVAILABLE) {
    return '這次沒辦法追問，盤面和原典都還在。'
  }
  return err instanceof Error ? err.message : '追問失敗'
}

/** 追問：根據同一批結果繼續聊，不重新起卦。回覆以串流顯示。 */
export function FollowupChat({
  divinationId,
  initial,
  enabled,
  disabledReason,
}: {
  divinationId: string
  initial: ChatMessage[]
  enabled: boolean
  disabledReason: string
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initial)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    const text = draft.trim()
    if (!text || busy || !enabled) return
    const stamp = Date.now()
    const reply: ChatMessage = { id: `a-${stamp}`, role: 'assistant', content: '' }
    setMessages((m) => [...m, { id: `u-${stamp}`, role: 'user', content: text }, reply])
    setDraft('')
    setError(null)
    setBusy(true)
    const update = (content: string) =>
      setMessages((m) => m.map((x) => (x.id === reply.id ? { ...x, content } : x)))
    try {
      await streamFollowup(divinationId, text, update)
    } catch (err) {
      setError(errorText(err))
      setMessages((m) => m.filter((x) => x.id !== reply.id || x.content !== ''))
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send()
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      void send()
    }
  }

  return (
    <section id="followup" aria-labelledby="followup-heading" className="flex scroll-mt-6 flex-col gap-4 border-t border-border pt-8">
      <h2 id="followup-heading" tabIndex={-1} className="font-serif text-xl font-semibold outline-none">
        追問
      </h2>
      <ul
        role="log"
        aria-busy={busy}
        aria-label="追問對話"
        className="flex min-h-24 flex-col gap-4 sm:max-h-[28rem] sm:overflow-y-auto"
      >
        {messages.length === 0 && (
          <li className="text-sm text-muted-foreground">
            還想多問哪一點？直接寫在下面。我只會根據上面這批排盤回答，不會重新起卦。
          </li>
        )}
        {messages.map((m) => (
          <Message key={m.id} message={m} />
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {!enabled && <p className="text-sm text-muted-foreground">{disabledReason}</p>}
      <form onSubmit={onSubmit} className="flex flex-col gap-2">
        <Textarea
          id="followup-input"
          rows={3}
          value={draft}
          disabled={!enabled}
          aria-label="追問內容"
          placeholder="例如：如果我兩個月後再試，結果會不同嗎？"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Ctrl／⌘ + Enter 送出</span>
          <Button type="submit" disabled={!enabled || busy || draft.trim() === ''} className="h-11 min-h-11 px-6">
            {busy ? '回覆中…' : '送出'}
          </Button>
        </div>
      </form>
    </section>
  )
}
