'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { CoinFace } from '@/components/iching/coin'
import { BeiPair } from '@/components/qian/props'
import { CardBack, CardFace } from '@/components/tarot/card-face'
import { TAROT_CARDS } from '@/data/tarot'
import type { Bei } from '@/engines/qian'
import { cn } from '@/lib/utils'

const LOOP_MS = 1800
const BEI_CYCLE: Bei[] = ['聖筊', '笑筊', '陰筊']
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY)
  mq.addEventListener('change', onChange)
  return () => mq.removeEventListener('change', onChange)
}

export const reducedNow = () => window.matchMedia(REDUCED_QUERY).matches

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReduced, reducedNow, () => true)
}

/** 依等待秒數分段的說明文字。 */
const STAGES: { from: number; text: string }[] = [
  { from: 0, text: '收到你的問題了' },
  { from: 3, text: '起卦、抽牌中' },
  { from: 8, text: '翻原典對照' },
  { from: 15, text: '把各家說法合起來' },
  { from: 40, text: '這次比較久，還在寫，快好了' },
]

export const stageText = (secs: number): string =>
  STAGES.reduce((acc, s) => (secs >= s.from ? s.text : acc), STAGES[0].text)

/**
 * active 期間每秒更新，回傳目前階段文字。以 key 區分每次等待，
 * 換 key 時秒數自動視為 0，不必在 effect 裡同步 setState。
 */
export function useWaitingText(active: boolean, key: number): string {
  const [rec, setRec] = useState({ key: -1, secs: 0 })
  useEffect(() => {
    if (!active) return
    const start = Date.now()
    const timer = setInterval(
      () => setRec({ key, secs: Math.floor((Date.now() - start) / 1000) }),
      1000,
    )
    return () => clearInterval(timer)
  }, [active, key])
  return stageText(rec.key === key ? rec.secs : 0)
}

/** 每隔一段時間加一；減少動態時固定為 0，圖像靜止（文字仍照時間更新）。 */
function useLoopTick(): number {
  const reduced = useReducedMotion()
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (reduced) return
    const timer = setInterval(() => setTick((t) => t + 1), LOOP_MS)
    return () => clearInterval(timer)
  }, [reduced])
  return reduced ? 0 : tick
}

/** 2D 翻牌：每一拍壓扁再展開成下一張牌；第 0 拍（含減少動態）只顯示牌背。 */
function FlipCard({ tick }: { tick: number }) {
  const card = TAROT_CARDS[(tick * 7) % TAROT_CARDS.length]
  return (
    <div key={tick} className={cn('aspect-[11/19] w-14 text-lg', tick > 0 && 'card-flip')} aria-hidden>
      {tick > 0 ? <CardFace cardId={card.id} reversed={tick % 3 === 2} /> : <CardBack />}
    </div>
  )
}

/** 排盤等待畫面：回顯問題、顯示進度文字；銅錢、塔羅牌、筊杯各自循環一個動作。 */
export function Waiting({
  question,
  message,
  done,
  onCancel,
}: {
  question: string
  message: string
  done: boolean
  onCancel: () => void
}) {
  const tick = useLoopTick()
  const moving = tick > 0
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.focus(), [])
  return (
    <div
      ref={box}
      tabIndex={-1}
      className="flex min-h-80 flex-col items-center justify-center gap-8 text-center outline-none"
    >
      <div className="flex items-end justify-center gap-10" aria-hidden>
        <CoinFace key={`coin-${tick}`} value={tick % 2 === 0 ? 2 : 3} rolling={moving} index={0} />
        <FlipCard tick={tick} />
        <BeiPair key={`bei-${tick}`} value={BEI_CYCLE[tick % BEI_CYCLE.length]} rolling={moving} />
      </div>
      <div className="flex max-w-full flex-col gap-3">
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">{done ? '好了' : '在幫你排盤'}</h1>
        <p className="text-lg">{done ? '帶你去看結果' : message}</p>
        <p className="truncate text-sm text-muted-foreground">你問：{question}</p>
      </div>
      {!done && (
        <Button type="button" variant="outline" onClick={onCancel}>
          取消
        </Button>
      )}
    </div>
  )
}
