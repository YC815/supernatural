'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { createRng } from '@/core/rng'
import { tossLine } from '@/engines/iching'
import type { LineValue } from '@/engines/iching'
import { CoinFace } from './coin'
import { HexagramFigure, LINE_NAME, specOf } from './line-figure'
import { isRolling, LINE_COUNT } from './state'
import type { Action, Session, Toss } from './state'

const ROLL_MS = 800
const ROLL_MS_REDUCED = 250

const sum = (t: Toss): LineValue => (t[0] + t[1] + t[2]) as LineValue
const faces = (t: Toss) => t.map((c) => (c === 3 ? '背' : '字')).join('')

function buttonLabel(session: Session): string {
  const done = session.revealed
  if (isRolling(session)) return `第 ${session.tosses.length} 爻擲錢中…`
  if (done === LINE_COUNT) return '看卦象'
  return done === 0 ? '擲第 1 爻' : `擲第 ${done + 1} 爻`
}

export function TossStep({
  session,
  dispatch,
}: {
  session: Session
  dispatch: (action: Action) => void
}) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const rolling = isRolling(session)
  const { tosses, revealed } = session
  const complete = revealed === LINE_COUNT

  // 翻轉結束後落定；減少動態時縮短等待。
  useEffect(() => {
    if (!rolling) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => dispatch({ type: 'settle' }), reduced ? ROLL_MS_REDUCED : ROLL_MS)
    return () => clearTimeout(timer)
  }, [rolling, tosses.length, dispatch])

  // 按鈕在翻轉期間 disabled 會失焦；落定後把焦點還給它，讓鍵盤可連續操作。
  useEffect(() => {
    if (!rolling && revealed > 0) buttonRef.current?.focus()
  }, [rolling, revealed])

  function press() {
    if (complete) return dispatch({ type: 'finish' })
    const now = Date.now()
    const rng = createRng(`${session.seed}:${session.clickTimes.length}:${now}`)
    dispatch({ type: 'toss', toss: tossLine(rng), at: now })
  }

  const shown = tosses[tosses.length - 1] ?? null
  const last = revealed > 0 ? tosses[revealed - 1] : null
  const lines = Array.from({ length: LINE_COUNT }, (_, i) =>
    i < revealed ? specOf(sum(tosses[i])) : null,
  )
  const caption = rolling
    ? ''
    : last
      ? `${faces(last)}　和 ${sum(last)}　${LINE_NAME[sum(last)]}`
      : '默念問題，然後擲錢'
  const announce = last
    ? `第 ${revealed} 爻：${faces(last)}，和 ${sum(last)}，${LINE_NAME[sum(last)]}${
        sum(last) === 6 || sum(last) === 9 ? '，為變爻' : ''
      }`
    : ''

  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex w-full flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">
            第 {Math.min(revealed + (rolling ? 0 : 1), LINE_COUNT)} 爻／共 {LINE_COUNT} 爻
          </span>
          <span className="text-muted-foreground">已定 {revealed}</span>
        </div>
        <Progress value={(revealed / LINE_COUNT) * 100} aria-label="起卦進度" />
      </div>

      <div className="flex h-20 items-center justify-center gap-4" aria-hidden>
        {[0, 1, 2].map((i) => (
          <CoinFace
            key={`${tosses.length}-${i}`}
            value={shown ? shown[i] : null}
            rolling={rolling}
            index={i}
          />
        ))}
      </div>

      <p className="h-6 text-center text-sm text-muted-foreground">{caption}</p>

      <HexagramFigure lines={lines} riseLast={revealed - 1} />

      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>

      <Button
        ref={buttonRef}
        type="button"
        onClick={press}
        disabled={rolling}
        className="h-11 min-h-11 w-full text-base"
      >
        {buttonLabel(session)}
      </Button>
    </div>
  )
}
