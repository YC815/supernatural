'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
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

const reducedNow = () => window.matchMedia(REDUCED_QUERY).matches

/** 每隔一段時間加一；減少動態時固定為 0，畫面不動。 */
function useLoopTick(): number {
  const reduced = useSyncExternalStore(subscribeReduced, reducedNow, () => true)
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

/** 排盤等待畫面：銅錢、塔羅牌、筊杯各自循環一個動作。 */
export function Waiting({ message }: { message: string }) {
  const tick = useLoopTick()
  const moving = tick > 0
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-10 text-center">
      <div className="flex items-end justify-center gap-10" aria-hidden>
        <CoinFace key={`coin-${tick}`} value={tick % 2 === 0 ? 2 : 3} rolling={moving} index={0} />
        <FlipCard tick={tick} />
        <BeiPair key={`bei-${tick}`} value={BEI_CYCLE[tick % BEI_CYCLE.length]} rolling={moving} />
      </div>
      <p role="status" aria-live="polite" className="font-medium">
        {message}
      </p>
    </div>
  )
}
