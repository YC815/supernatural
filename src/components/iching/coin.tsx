import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import type { Coin } from '@/engines/iching'

/** 字＝2（陰）、背＝3（陽）。值為停下時的 rotateX 角度。 */
const END_DEG: Record<Coin, number> = { 2: 0, 3: 180 }

const hidden: CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }

/** 方孔圓錢的共同底：外圓、內緣、方孔。 */
function Blank() {
  return (
    <>
      <circle cx="50" cy="50" r="47" fill="var(--muted)" stroke="var(--primary)" strokeWidth="3" />
      <circle cx="50" cy="50" r="41" fill="none" stroke="var(--primary)" strokeOpacity="0.45" strokeWidth="1.5" />
      <rect x="37" y="37" width="26" height="26" fill="var(--background)" stroke="var(--primary)" strokeWidth="3" />
    </>
  )
}

const CHARS: { ch: string; x: number; y: number }[] = [
  { ch: '開', x: 50, y: 25 },
  { ch: '元', x: 50, y: 83 },
  { ch: '寶', x: 20, y: 54 },
  { ch: '通', x: 80, y: 54 },
]

/** 字面：方孔四周四個錢文。 */
function FaceSide() {
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" style={hidden} aria-hidden>
      <Blank />
      {CHARS.map(({ ch, x, y }) => (
        <text
          key={ch}
          x={x}
          y={y}
          textAnchor="middle"
          fontSize="19"
          fontWeight="700"
          fontFamily="serif"
          fill="var(--foreground)"
        >
          {ch}
        </text>
      ))}
    </svg>
  )
}

/** 背面：素面，左右各一彎月紋、上下各一點。 */
function BackSide() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 size-full"
      style={{ ...hidden, transform: 'rotateX(180deg)' }}
      aria-hidden
    >
      <Blank />
      <g fill="none" stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round">
        <path d="M22 40 Q14 50 22 60" />
        <path d="M78 40 Q86 50 78 60" />
      </g>
      <g fill="var(--primary)">
        <circle cx="50" cy="22" r="3" />
        <circle cx="50" cy="78" r="3" />
      </g>
    </svg>
  )
}

export function CoinFace({
  value,
  rolling,
  index,
}: {
  value: Coin | null
  rolling: boolean
  index: number
}) {
  const end = value === null ? 0 : END_DEG[value]
  const delay = `${index * 60}ms`
  const spin = {
    '--end': `${end}deg`,
    '--turns': 3 + index,
    animationDelay: delay,
    transformStyle: 'preserve-3d',
    transform: `rotateX(${end}deg)`,
  } as CSSProperties
  return (
    <div className="size-16 select-none" style={{ perspective: 600 }} aria-hidden>
      <div className={cn('size-full', rolling && 'coin-hop')} style={{ animationDelay: delay }}>
        <div
          className={cn(
            'relative size-full drop-shadow-md',
            value === null && 'opacity-30 grayscale',
            rolling && 'coin-flip',
          )}
          style={spin}
        >
          <FaceSide />
          <BackSide />
        </div>
      </div>
    </div>
  )
}
