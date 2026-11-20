'use client'

import { createContext, useContext, useMemo } from 'react'
import type { Reading } from '@/core/types'
import { engineName } from './engines'

export interface FactRef {
  engine: string
  /** 該術數第幾條斷語，從 1 起 */
  n: number
  source: string
  statement: string
}

export type FactIndex = Map<string, FactRef>

export function buildFactIndex(readings: Reading[]): FactIndex {
  const index: FactIndex = new Map()
  for (const r of readings) {
    r.facts.forEach((f, i) => index.set(f.id, { engine: r.engine, n: i + 1, source: f.source, statement: f.statement }))
  }
  return index
}

interface CiteValue {
  index: FactIndex
  onCite: (factId: string) => void
}

const CiteContext = createContext<CiteValue>({ index: new Map(), onCite: () => {} })

export const CiteProvider = CiteContext.Provider

export function useCiteValue(index: FactIndex, onCite: (factId: string) => void): CiteValue {
  return useMemo(() => ({ index, onCite }), [index, onCite])
}

const summary = (text: string) => (text.length > 40 ? `${text.slice(0, 40)}…` : text)

/** 論點後的引用標記：點了展開該術數並捲到原典。找不到的 id 不顯示。 */
export function CiteMarks({ factIds }: { factIds: string[] }) {
  const { index, onCite } = useContext(CiteContext)
  const refs = [...new Set(factIds)].flatMap((id) => {
    const ref = index.get(id)
    return ref ? [{ id, ref }] : []
  })
  if (refs.length === 0) return null
  return (
    <span className="inline-flex flex-wrap">
      {refs.map(({ id, ref }) => (
        <button
          key={id}
          type="button"
          onClick={() => onCite(id)}
          aria-label={`看原典：${engineName(ref.engine)}　${ref.source}，${summary(ref.statement)}`}
          className="ml-1.5 inline-flex cursor-pointer items-center rounded-full border border-primary/45 px-2.5 align-[0.15em] text-sm text-primary hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {engineName(ref.engine)}
        </button>
      ))}
    </span>
  )
}
