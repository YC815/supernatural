'use client'

import { createContext, useContext } from 'react'
import type { Fact } from '@/core/types'
import { engineName } from './engines'

export interface CiteContextValue {
  /** fact id → 原典，用來把引用顯示成出處 */
  facts: ReadonlyMap<string, Fact>
  /** 捲到並高亮對應的原典 */
  cite: (factId: string) => void
}

const CiteContext = createContext<CiteContextValue>({ facts: new Map(), cite: () => {} })

export const CiteProvider = CiteContext.Provider

/** 引用按鈕：顯示原典出處，點了捲到該段原典。 */
export function CiteButtons({ factIds }: { factIds: readonly string[] }) {
  const { facts, cite } = useContext(CiteContext)
  if (factIds.length === 0) return null
  return (
    <span className="inline-flex flex-wrap gap-1.5 align-middle">
      {factIds.map((id) => {
        const fact = facts.get(id)
        const label = fact?.source ?? id
        return (
          <button
            key={id}
            type="button"
            disabled={!fact}
            onClick={() => cite(id)}
            aria-label={`跳到原典：${label}`}
            className="max-w-full cursor-pointer truncate rounded-md border border-border bg-muted/50 px-1.5 py-0.5 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {label}
          </button>
        )
      })}
    </span>
  )
}

export function EngineTag({ engine }: { engine: string }) {
  return (
    <span className="rounded-md bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground">
      {engineName(engine)}
    </span>
  )
}
