'use client'

import { useEffect, useMemo, useReducer, useRef } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { createRng } from '@/core/rng'
import { cardById } from '@/data/tarot'
import { chartFromPicks, shuffleDeck, spreadPositions } from '@/engines/tarot'
import type { SpreadId, TarotChart } from '@/engines/tarot'
import { cn } from '@/lib/utils'
import { CardBack, CardFace, sideLabel } from './card-face'
import { DECK_SIZE, init, isComplete, isFlipping, reducer, stepFree } from './state'
import type { Pick, State } from './state'

export interface RitualProps<C> {
  /** 上層給的本次占卜 seed；seed 或 spread 改變時，上層要用 key 重掛元件 */
  seed: string
  onComplete(result: { chart: C; ritual: { clickTimes: number[] } }): void
}

const FLIP_MS = 800
const FLIP_MS_REDUCED = 250

/** 凱爾特十字在 sm 以上的格位；手機改為直式清單。 */
const CROSS_AREA: Record<string, string> = {
  crowns: 'sm:[grid-area:crowns]',
  behind: 'sm:[grid-area:behind]',
  covers: 'sm:[grid-area:covers]',
  crosses: 'sm:[grid-area:crosses]',
  before: 'sm:[grid-area:before]',
  beneath: 'sm:[grid-area:beneath]',
  self: 'sm:[grid-area:self]',
  house: 'sm:[grid-area:house]',
  'hopes-fears': 'sm:[grid-area:hopes]',
  outcome: 'sm:[grid-area:outcome]',
}

const CROSS_TEMPLATE =
  "sm:grid-cols-5 sm:[grid-template-areas:'._crowns_._._outcome'_'behind_covers_crosses_before_hopes'_'._beneath_._._house'_'._._._._self']"

const faceStyle = {
  backfaceVisibility: 'hidden',
  WebkitBackfaceVisibility: 'hidden',
} as const

function FlipCard({ pick, flipping }: { pick: Pick; flipping: boolean }) {
  return (
    <div className="size-full" style={{ perspective: 800 }}>
      <div
        className={cn('relative size-full', flipping && 'card-flip')}
        style={{ transformStyle: 'preserve-3d', transform: 'rotateY(180deg)' }}
      >
        <div className="absolute inset-0 text-lg" style={faceStyle}>
          <CardBack />
        </div>
        <div className="absolute inset-0" style={{ ...faceStyle, transform: 'rotateY(180deg)' }}>
          <CardFace key={pick.cardId} cardId={pick.cardId} reversed={pick.reversed} />
        </div>
      </div>
    </div>
  )
}

function Slot({
  index,
  label,
  pick,
  flipping,
  active,
  area,
}: {
  index: number
  label: string
  pick: Pick | undefined
  flipping: boolean
  active: boolean
  area: string
}) {
  const card = pick ? cardById(pick.cardId) : null
  return (
    <li className={cn('flex items-center gap-4 sm:flex-col sm:gap-2', area)}>
      <div className="aspect-[11/19] w-16 shrink-0 sm:w-20">
        {pick ? (
          <FlipCard pick={pick} flipping={flipping} />
        ) : (
          <div
            className={cn(
              'size-full rounded-md border border-dashed',
              active ? 'border-primary bg-muted' : 'border-border',
            )}
          />
        )}
      </div>
      <div className="flex min-h-11 flex-col gap-0.5 text-sm sm:items-center sm:text-center">
        <span className="text-xs text-muted-foreground">
          {index + 1}．{label}
        </span>
        {card && pick && !flipping ? (
          <span className="fade-seq">
            <span className="font-medium">{card.nameZh}</span>
            <span className="ml-1 text-muted-foreground">{sideLabel(pick.reversed)}</span>
            <span className="block text-xs text-muted-foreground">{card.nameEn}</span>
          </span>
        ) : null}
      </div>
    </li>
  )
}

function caption(state: State, labels: string[]): string {
  if (isComplete(state)) return '牌已選完，可以看牌義了。'
  if (isFlipping(state)) return '翻牌中…'
  const n = state.picks.length
  return `第 ${n + 1} 張：請憑直覺選一張牌，放在「${labels[n]}」。`
}

function announce(state: State, labels: string[]): string {
  const i = state.settled - 1
  const p = state.picks[i]
  if (!p || isFlipping(state)) return ''
  const card = cardById(p.cardId)
  return `第 ${i + 1} 張，${labels[i]}：${card.nameZh} ${card.nameEn}，${sideLabel(p.reversed)}`
}

function Deck({
  deck,
  taken,
  focus,
  disabled,
  refs,
  onChoose,
  onKey,
}: {
  deck: string[]
  taken: number[]
  focus: number
  disabled: boolean
  refs: RefObject<(HTMLButtonElement | null)[]>
  onChoose: (index: number) => void
  onKey: (event: KeyboardEvent, from: number) => void
}) {
  return (
    <div
      role="group"
      aria-label="牌堆：78 張背面朝下的牌，方向鍵移動，Enter 選牌"
      className="-mx-5 flex gap-1.5 overflow-x-auto px-5 py-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0"
    >
      {deck.map((cardId, i) => {
        const used = taken.includes(i)
        return (
          <button
            key={cardId}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            tabIndex={i === focus ? 0 : -1}
            disabled={disabled || used}
            aria-label={`第 ${i + 1} 張牌`}
            onClick={() => onChoose(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              'h-16 w-11 shrink-0 rounded-md text-xs outline-none transition-transform',
              'focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              'enabled:hover:-translate-y-1 disabled:cursor-default',
              used && 'invisible',
              disabled && !used && 'opacity-50',
            )}
          >
            <CardBack />
          </button>
        )
      })}
    </div>
  )
}

export function TarotRitual({
  seed,
  spread,
  onComplete,
}: RitualProps<TarotChart> & { spread: SpreadId }) {
  const positions = useMemo(() => spreadPositions(spread), [spread])
  const labels = useMemo(() => positions.map((p) => p.labelZh), [positions])
  // 牌序只由 seed 決定、沒有時間成分，所以在 render 內算是穩定的（不會有 hydration 差異）。
  const deck = useMemo(() => shuffleDeck(createRng(`${seed}:tarot`)), [seed])
  const [state, dispatch] = useReducer(reducer, positions.length, init)
  const deckRefs = useRef<(HTMLButtonElement | null)[]>([])
  const doneRef = useRef<HTMLButtonElement>(null)
  const mounted = useRef(false)

  const flipping = isFlipping(state)
  const complete = isComplete(state)
  const taken = state.picks.map((p) => p.deckIndex)

  useEffect(() => {
    if (!flipping) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => dispatch({ type: 'settle' }), reduced ? FLIP_MS_REDUCED : FLIP_MS)
    return () => clearTimeout(timer)
  }, [flipping, state.picks.length])

  // 翻牌期間按鈕 disabled 會失焦；落定後把焦點還給牌堆（或完成按鈕）。
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    if (flipping) return
    if (complete) doneRef.current?.focus()
    else deckRefs.current[state.focus]?.focus()
  }, [flipping, complete, state.focus])

  function choose(deckIndex: number) {
    const now = Date.now()
    const rng = createRng(`${seed}:tarot:${state.picks.length}:${now}`)
    dispatch({
      type: 'pick',
      pick: { deckIndex, cardId: deck[deckIndex], reversed: rng() < 0.5, at: now },
    })
  }

  function onKey(event: KeyboardEvent, from: number) {
    const targets: Record<string, number> = {
      ArrowRight: stepFree(taken, from, 1, DECK_SIZE),
      ArrowDown: stepFree(taken, from, 1, DECK_SIZE),
      ArrowLeft: stepFree(taken, from, -1, DECK_SIZE),
      ArrowUp: stepFree(taken, from, -1, DECK_SIZE),
      Home: stepFree(taken, -1, 1, DECK_SIZE),
      End: stepFree(taken, DECK_SIZE, -1, DECK_SIZE),
    }
    const index = targets[event.key]
    if (index === undefined) return
    event.preventDefault()
    dispatch({ type: 'focus', index })
    deckRefs.current[index]?.focus()
  }

  function finish() {
    const chart = chartFromPicks(
      spread,
      state.picks.map(({ cardId, reversed }) => ({ cardId, reversed })),
    )
    onComplete({ chart, ritual: { clickTimes: state.picks.map((p) => p.at) } })
  }

  const isCross = spread === 'celtic-cross'

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">
            已選 {state.settled}／共 {state.total} 張
          </span>
          <span className="text-muted-foreground">{isCross ? '凱爾特十字' : '三張牌陣'}</span>
        </div>
        <Progress value={(state.settled / state.total) * 100} aria-label="抽牌進度" />
      </div>

      <ol
        aria-label="牌陣"
        className={cn(
          'flex flex-col gap-4 sm:grid sm:justify-items-center sm:gap-x-3 sm:gap-y-5',
          isCross ? CROSS_TEMPLATE : 'sm:grid-cols-3',
        )}
      >
        {positions.map((p, i) => (
          <Slot
            key={p.key}
            index={i}
            label={p.labelZh}
            pick={state.picks[i]}
            flipping={flipping && i === state.picks.length - 1}
            active={i === state.picks.length}
            area={isCross ? CROSS_AREA[p.key] : ''}
          />
        ))}
      </ol>

      <p className="min-h-10 text-center text-sm text-muted-foreground">{caption(state, labels)}</p>

      <p role="status" aria-live="polite" className="sr-only">
        {announce(state, labels)}
      </p>

      {complete ? (
        <Button ref={doneRef} type="button" onClick={finish} className="h-11 min-h-11 w-full text-base">
          看牌義解讀
        </Button>
      ) : (
        <Deck
          deck={deck}
          taken={taken}
          focus={state.focus}
          disabled={flipping}
          refs={deckRefs}
          onChoose={choose}
          onKey={onKey}
        />
      )}
    </div>
  )
}
