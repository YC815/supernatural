'use client'

import type { ReactNode, RefObject } from 'react'
import { IchingRitual } from '@/components/iching/iching-ritual'
import { QianRitual } from '@/components/qian/qian-ritual'
import { TarotRitual } from '@/components/tarot/tarot-ritual'
import { Button } from '@/components/ui/button'
import type { SpreadId } from '@/engines/tarot'
import { RITUAL_STEPS, tarotSkipEntry } from './state'
import type { RitualEngine, RitualEntry } from './state'

export const STEP_TITLE: Record<RitualEngine, string> = {
  iching: '易經・三錢起卦',
  tarot: '塔羅・逐張抽牌',
  qian: '觀音籤詩・擲筊抽籤',
}

const STEP_HINT: Record<RitualEngine, string> = {
  iching: '默念問題，擲六次銅錢。擲滿後按「看卦象」進入下一步。',
  tarot: '憑直覺選牌，你點哪一張就是哪一張。',
  qian: '先擲筊請示，得聖筊後再抽籤。',
}

interface RitualResult {
  chart: unknown
  ritual: { clickTimes: number[] }
}

/** 每套儀式回報的內容轉成要送給後端的 ritual。 */
const toEntry: Record<RitualEngine, (r: RitualResult, spread: SpreadId) => RitualEntry> = {
  iching: (r) => ({ chart: r.chart, clickTimes: r.ritual.clickTimes }),
  tarot: (r, spread) => ({ input: { spread }, chart: r.chart, clickTimes: r.ritual.clickTimes }),
  qian: (r) => ({ chart: r.chart, clickTimes: r.ritual.clickTimes }),
}

function StepBody({
  engine,
  seed,
  spread,
  onDone,
}: {
  engine: RitualEngine
  seed: string
  spread: SpreadId
  onDone: (entry: RitualEntry) => void
}) {
  const complete = (r: RitualResult) => onDone(toEntry[engine](r, spread))
  const bodies: Record<RitualEngine, ReactNode> = {
    iching: <IchingRitual seed={seed} onComplete={complete} />,
    tarot: <TarotRitual seed={seed} spread={spread} onComplete={complete} />,
    qian: <QianRitual seed={seed} onComplete={complete} />,
  }
  return <>{bodies[engine]}</>
}

/** 單一步驟：上方步驟指示、可跳過、下方是儀式本體。 */
export function RitualStep({
  step,
  seed,
  spread,
  headingRef,
  onDone,
}: {
  step: number
  seed: string
  spread: SpreadId
  headingRef: RefObject<HTMLHeadingElement | null>
  onDone: (engine: RitualEngine, entry: RitualEntry | null) => void
}) {
  const engine = RITUAL_STEPS[step]
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <ol className="flex gap-1.5" aria-label="儀式步驟">
          {RITUAL_STEPS.map((id, i) => (
            <li
              key={id}
              aria-current={i === step ? 'step' : undefined}
              className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-muted'}`}
            />
          ))}
        </ol>
        <p className="text-xs tracking-widest text-muted-foreground">
          第 {step + 1} 步／共 {RITUAL_STEPS.length} 步
        </p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none focus-visible:underline"
        >
          {STEP_TITLE[engine]}
        </h2>
        <p className="min-h-10 text-sm text-muted-foreground">{STEP_HINT[engine]}</p>
      </header>

      <StepBody
        key={`${seed}:${engine}`}
        engine={engine}
        seed={seed}
        spread={spread}
        onDone={(entry) => onDone(engine, entry)}
      />

      <div className="flex flex-col gap-1 border-t border-border pt-4">
        <Button
          type="button"
          variant="ghost"
          className="h-11 min-h-11 text-sm"
          onClick={() => onDone(engine, engine === 'tarot' ? tarotSkipEntry(spread) : null)}
        >
          跳過，由程式代擲
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          跳過後這一套由程式用本次的 seed 代擲，結果一樣可重現。
        </p>
      </div>
    </div>
  )
}
