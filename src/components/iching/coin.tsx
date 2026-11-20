import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import type { Coin } from '@/engines/iching'

/** 方孔圓錢的共同底：扁平外圓、粗框與圓角方孔。 */
function Blank({ accent }: { accent?: boolean }) {
  return (
    <>
      <circle
        cx="50"
        cy="50"
        r="45"
        fill={accent ? 'var(--secondary)' : 'var(--accent)'}
        stroke="var(--primary)"
        strokeWidth="4"
      />
      <circle cx="50" cy="50" r="37" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray="6 4" />
      <rect
        x="37"
        y="37"
        width="26"
        height="26"
        rx="4"
        fill="var(--background)"
        stroke="var(--primary)"
        strokeWidth="4"
      />
    </>
  )
}

const DOTS: { x: number; y: number }[] = [
  { x: 50, y: 22 },
  { x: 50, y: 78 },
  { x: 22, y: 50 },
  { x: 78, y: 50 },
]

/** 字面（2＝陰）：方孔四周四個實心小圓點。 */
function FaceSide() {
  return (
    <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
      <Blank />
      {DOTS.map(({ x, y }, i) => (
        <circle key={i} cx={x} cy={y} r="6.5" fill="var(--primary)" />
      ))}
    </svg>
  )
}

/** 背面（3＝陽）：左右各一幾何新月弧線、上下各一小菱形。 */
function BackSide() {
  return (
    <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
      <Blank accent />
      <g fill="none" stroke="var(--primary)" strokeWidth="5" strokeLinecap="round">
        <path d="M24 36 A16 16 0 0 0 24 64" />
        <path d="M76 36 A16 16 0 0 1 76 64" />
      </g>
      <g fill="var(--chart-2)">
        <polygon points="50,16 55,22 50,28 45,22" />
        <polygon points="50,72 55,78 50,84 45,78" />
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
  const delay = `${index * 60}ms`
  const style: CSSProperties = { animationDelay: delay }
  const isBack = value === 3
  return (
    <div className="size-16 select-none" aria-hidden>
      <div className={cn('size-full', rolling && 'coin-hop')} style={style}>
        <div
          className={cn(
            'relative size-full',
            value === null && 'opacity-35',
            rolling && 'coin-flip',
          )}
          style={style}
        >
          {isBack ? <BackSide /> : <FaceSide />}
        </div>
      </div>
    </div>
  )
}
