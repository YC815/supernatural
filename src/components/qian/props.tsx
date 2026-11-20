import { cn } from '@/lib/utils'
import type { Bei } from '@/engines/qian'

/** 聖筊一平一凸、笑筊兩平、陰筊兩凸。 */
const FACES: Record<Bei, [boolean, boolean]> = {
  聖筊: [true, false],
  笑筊: [true, true],
  陰筊: [false, false],
}

/** 單片筊：SVG 半月形（凸面朝上＝實心色塊，平面朝上＝淺底描邊，未擲＝虛線描邊）。 */
function BeiPiece({ flat, rolling, index }: { flat: boolean | null; rolling: boolean; index: number }) {
  const crescent = 'M 6 38 A 28 28 0 0 1 62 38 Q 34 26 6 38 Z'
  return (
    <div
      className={cn('flex h-14 w-16 items-end justify-center', rolling && 'bei-toss')}
      style={{
        animationDelay: `${index * 110}ms`,
        ['--spin' as string]: index === 0 ? 2 : -2,
      }}
    >
      <svg viewBox="0 0 68 48" className="size-full overflow-visible" aria-hidden>
        {flat === null && (
          <path
            d={crescent}
            fill="none"
            stroke="var(--border)"
            strokeWidth="3"
            strokeDasharray="5 4"
            strokeLinejoin="round"
          />
        )}
        {flat === true && (
          <>
            <path
              d={crescent}
              fill="var(--muted)"
              stroke="var(--foreground)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <line
              x1="18"
              y1="30"
              x2="50"
              y2="30"
              stroke="var(--foreground)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </>
        )}
        {flat === false && (
          <>
            <path
              d={crescent}
              fill="var(--foreground)"
              stroke="var(--engrave)"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="34" cy="21" r="3" fill="var(--background)" />
          </>
        )}
      </svg>
    </div>
  )
}

export function BeiPair({ value, rolling }: { value: Bei | null; rolling: boolean }) {
  return (
    <div className="flex items-end justify-center gap-5" aria-hidden>
      {[0, 1].map((i) => (
        <BeiPiece key={i} flat={value ? FACES[value][i] : null} rolling={rolling} index={i} />
      ))}
    </div>
  )
}

/** 一支籤：SVG 幾何圓角長籤，頂端塗色塊，籤號標於中央。 */
export function LotStick({ lot, drop }: { lot: number; drop?: boolean }) {
  return (
    <div aria-hidden className={cn('h-32 w-10 select-none', drop && 'lot-drop')}>
      <svg viewBox="0 0 40 128" className="size-full" aria-hidden>
        <rect
          x="3"
          y="3"
          width="34"
          height="122"
          rx="10"
          fill="var(--card)"
          stroke="var(--engrave)"
          strokeWidth="3"
        />
        <path
          d="M 3 13 A 10 10 0 0 1 13 3 L 27 3 A 10 10 0 0 1 37 13 L 37 26 L 3 26 Z"
          fill="var(--primary)"
          stroke="var(--engrave)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="14.5" r="3.5" fill="var(--background)" />
        <text
          x="20"
          y="64"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="16"
          fontWeight="700"
          fill="var(--card-foreground)"
        >
          {lot}
        </text>
        <polygon points="20,92 25,99 20,106 15,99" fill="var(--primary)" />
      </svg>
    </div>
  )
}

const STICKS = [
  { x: 20, y: 12, color: 'var(--engrave)' },
  { x: 32, y: 6, color: 'var(--engrave)' },
  { x: 44, y: 16, color: 'var(--primary)' },
  { x: 56, y: 8, color: 'var(--engrave)' },
  { x: 68, y: 14, color: 'var(--engrave)' },
]

/** 籤筒：SVG 幾何筒身與幾何籤枝，搖動時整體左右傾斜。 */
export function LotTube({ shaking }: { shaking: boolean }) {
  return (
    <div className={cn('relative h-36 w-24 origin-bottom select-none', shaking && 'qian-shake')} aria-hidden>
      <svg viewBox="0 0 96 144" className="size-full" aria-hidden>
        {STICKS.map((s) => (
          <g key={s.x}>
            <rect
              x={s.x}
              y={s.y}
              width="8"
              height="52"
              rx="4"
              fill="var(--card)"
              stroke="var(--engrave)"
              strokeWidth="2.5"
            />
            <circle cx={s.x + 4} cy={s.y + 6} r="2.5" fill={s.color} />
          </g>
        ))}
        <rect
          x="10"
          y="48"
          width="76"
          height="90"
          rx="16"
          fill="var(--muted)"
          stroke="var(--engrave)"
          strokeWidth="3.5"
        />
        <rect
          x="6"
          y="44"
          width="84"
          height="12"
          rx="6"
          fill="var(--muted)"
          stroke="var(--engrave)"
          strokeWidth="3"
        />
        <circle cx="48" cy="96" r="18" fill="var(--card)" stroke="var(--engrave)" strokeWidth="3" />
        <polygon points="48,84 58,96 48,108 38,96" fill="var(--primary)" />
        <circle cx="48" cy="96" r="4" fill="var(--card)" />
      </svg>
    </div>
  )
}
