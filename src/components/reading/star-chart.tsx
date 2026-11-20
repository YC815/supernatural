'use client'

import { useId } from 'react'
import type { Cited, Stage2 } from '@/llm/schemas'
import { ENGINE_META, ENGINE_ORDER, engineName } from './engines'
import { engineDomId } from './engine-section'

type Role = 'answer' | 'contrast' | 'plain'

const CENTER = 280
const OUTER_R = 200
const INNER_R = 110

const ROLE_LABEL: Record<Role, string> = {
  answer: '被答案引用',
  contrast: '出現在對照',
  plain: '沒有被引用',
}

const enginesOf = (items: Cited[]) => items.flatMap((item) => item.citations.map((c) => c.engine))

/** answer 引用＝answer；只在 consensus／conflicts 出現＝contrast；其餘＝plain。 */
export function classifyEngines(stage2: Stage2 | null): Map<string, Role> {
  const roles = new Map<string, Role>()
  if (!stage2) return roles
  const contrast = [...enginesOf(stage2.consensus), ...stage2.conflicts.flatMap((c) => c.sides.map((s) => s.engine))]
  for (const id of contrast) roles.set(id, 'contrast')
  for (const id of enginesOf(stage2.answer)) roles.set(id, 'answer')
  return roles
}

interface Star {
  id: string
  role: Role
  x: number
  y: number
  cos: number
}

function place(ids: string[], radius: number, roles: Map<string, Role>, offset: number): Star[] {
  return ids.map((id, i) => {
    const angle = -Math.PI / 2 + offset + (i / ids.length) * Math.PI * 2
    const cos = Math.cos(angle)
    return {
      id,
      role: roles.get(id) ?? 'plain',
      x: CENTER + radius * cos,
      y: CENTER + radius * Math.sin(angle),
      cos,
    }
  })
}

function StarMark({ star, drawn, onSelect }: { star: Star; drawn: boolean; onSelect: (id: string) => void }) {
  const name = engineName(star.id)
  const showLabel = drawn && star.role !== 'plain'
  const right = star.cos >= 0
  return (
    <a
      href={`#${engineDomId(star.id)}`}
      aria-label={`${name}，${ROLE_LABEL[star.role]}`}
      onClick={(e) => {
        e.preventDefault()
        onSelect(star.id)
      }}
      className="group cursor-pointer outline-none"
    >
      <circle cx={star.x} cy={star.y} r={16} className="fill-transparent" />
      <circle cx={star.x} cy={star.y} r={12} fill="none" strokeWidth={2} className="stroke-primary opacity-0 group-focus-visible:opacity-100" />
      {star.role === 'answer' && <circle cx={star.x} cy={star.y} r={7} className="star-appear fill-primary" />}
      {star.role === 'contrast' && (
        <circle cx={star.x} cy={star.y} r={7} strokeWidth={1.5} className="star-appear fill-card stroke-foreground" />
      )}
      {star.role === 'plain' && <circle cx={star.x} cy={star.y} r={3.5} className="star-appear fill-engrave" />}
      {showLabel && (
        <text
          x={star.x + (right ? 14 : -14)}
          y={star.y}
          dominantBaseline="central"
          textAnchor={right ? 'start' : 'end'}
          fontSize={15}
          className={`max-sm:hidden ${star.role === 'answer' ? 'fill-foreground' : 'fill-muted-foreground'}`}
        >
          {name}
        </text>
      )}
    </a>
  )
}

/**
 * 星圖：外圈看事、內圈命盤。stage2 為 null（還沒整合或失敗）時只畫小點、不畫連線。
 * onSelect 由外層提供，走與點引用相同的「展開、捲動、聚焦」流程。
 */
export function StarChart({
  engines,
  stage2,
  onSelect,
}: {
  engines: string[]
  stage2: Stage2 | null
  onSelect: (engine: string) => void
}) {
  const captionId = useId()
  const roles = classifyEngines(stage2)
  const present = ENGINE_ORDER.filter((id) => engines.includes(id))
  const outer = place(
    present.filter((id) => ENGINE_META[id].kind === 'divination'),
    OUTER_R,
    roles,
    0,
  )
  const inner = place(
    present.filter((id) => ENGINE_META[id].kind === 'natal'),
    INNER_R,
    roles,
    Math.PI / Math.max(present.length, 1),
  )
  const stars = [...outer, ...inner]
  const drawn = stage2 !== null
  const answered = stars.filter((s) => s.role === 'answer')
  const caption = drawn
    ? `${stars.length} 套裡，答案引用了 ${answered.length} 套`
    : '整合解讀還沒出來'

  return (
    <figure className="flex flex-col gap-3">
      <svg
        viewBox="0 0 560 560"
        role="group"
        aria-labelledby={captionId}
        className="h-auto w-full max-w-md self-center overflow-visible"
      >
        <circle cx={CENTER} cy={CENTER} r={OUTER_R} fill="none" strokeWidth={1} strokeDasharray="2 6" className="stroke-border" />
        <circle cx={CENTER} cy={CENTER} r={INNER_R} fill="none" strokeWidth={1} className="stroke-border" />
        {drawn &&
          answered.map((s) => (
            <path
              key={s.id}
              d={`M${CENTER} ${CENTER}L${s.x.toFixed(2)} ${s.y.toFixed(2)}`}
              pathLength={1}
              strokeWidth={1}
              fill="none"
              className="star-draw stroke-engrave"
            />
          ))}
        <circle cx={CENTER} cy={CENTER} r={3} className="fill-engrave" />
        {stars.map((s) => (
          <StarMark key={s.id} star={s} drawn={drawn} onSelect={onSelect} />
        ))}
      </svg>
      <figcaption id={captionId} className="text-sm text-muted-foreground">
        {caption}
        {drawn && answered.length > 0 && (
          <span className="sm:hidden">：{answered.map((s) => engineName(s.id)).join('、')}</span>
        )}
      </figcaption>
    </figure>
  )
}
