import type { ReactNode } from 'react'
import type { TarotSuit } from '@/data/tarot'

export const SUIT_COLOR: Record<TarotSuit, string> = {
  wands: 'var(--foreground)',
  cups: 'var(--foreground)',
  swords: 'var(--foreground)',
  pentacles: 'var(--foreground)',
}

const STAR_PTS = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 === 0 ? 11 : 4.5
  const a = (-90 + i * 36) * (Math.PI / 180)
  return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`
}).join(' ')

/**
 * 四花色幾何符號（座標以 (0,0) 為中心，半徑約 16，再用 translate/scale 定位）。
 * - 聖杯（cups）：半圓杯＋三角腳
 * - 權杖（wands）：直線帶節點與圓芽
 * - 寶劍（swords）：細長菱形＋橫護手
 * - 錢幣（pentacles）：圓內五角星
 */
export function SuitIcon({
  suit,
  x,
  y,
  scale = 1,
}: {
  suit: TarotSuit
  x: number
  y: number
  scale?: number
}) {
  const color = SUIT_COLOR[suit]
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {suit === 'cups' && (
        <>
          <path
            d="M -12 -11 L 12 -11 A 12 12 0 0 1 -12 -11 Z"
            fill={color}
            stroke="var(--foreground)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line x1="0" y1="1" x2="0" y2="8" stroke="var(--foreground)" strokeWidth="2.8" />
          <polygon
            points="-9,13 9,13 0,6"
            fill="var(--engrave)"
            stroke="var(--foreground)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      )}
      {suit === 'wands' && (
        <>
          <rect
            x="-2.5"
            y="-14"
            width="5"
            height="28"
            rx="2.5"
            fill={color}
            stroke="var(--foreground)"
            strokeWidth="2.2"
          />
          <circle cx="-5.5" cy="-5" r="3" fill="var(--muted)" stroke="var(--foreground)" strokeWidth="1.8" />
          <circle cx="5.5" cy="3" r="3" fill="var(--muted)" stroke="var(--foreground)" strokeWidth="1.8" />
          <polygon points="0,-17 4,-12 -4,-12" fill="var(--engrave)" stroke="var(--foreground)" strokeWidth="1.6" />
        </>
      )}
      {suit === 'swords' && (
        <>
          <polygon
            points="0,-16 5,0 0,10 -5,0"
            fill={color}
            stroke="var(--foreground)"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect
            x="-9"
            y="3"
            width="18"
            height="3.8"
            rx="1.9"
            fill="var(--engrave)"
            stroke="var(--foreground)"
            strokeWidth="2"
          />
          <circle cx="0" cy="13" r="2.8" fill="var(--foreground)" stroke="var(--foreground)" strokeWidth="1.8" />
        </>
      )}
      {suit === 'pentacles' && (
        <>
          <circle cx="0" cy="0" r="13.5" fill="var(--engrave)" stroke="var(--foreground)" strokeWidth="2.5" />
          <polygon
            points={STAR_PTS}
            fill={color}
            stroke="var(--foreground)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </>
      )}
    </g>
  )
}

/** 1–10 點陣 pip 座標（置於牌面中央 x ∈ [28,82], y ∈ [44,146]）。 */
const PIP_COORDS: Record<number, [number, number][]> = {
  1: [[55, 95]],
  2: [
    [55, 65],
    [55, 125],
  ],
  3: [
    [55, 56],
    [55, 95],
    [55, 134],
  ],
  4: [
    [35, 66],
    [75, 66],
    [35, 124],
    [75, 124],
  ],
  5: [
    [35, 62],
    [75, 62],
    [55, 95],
    [35, 128],
    [75, 128],
  ],
  6: [
    [35, 58],
    [75, 58],
    [35, 95],
    [75, 95],
    [35, 132],
    [75, 132],
  ],
  7: [
    [35, 56],
    [75, 56],
    [55, 76],
    [35, 98],
    [75, 98],
    [35, 132],
    [75, 132],
  ],
  8: [
    [35, 52],
    [75, 52],
    [35, 81],
    [75, 81],
    [35, 109],
    [75, 109],
    [35, 138],
    [75, 138],
  ],
  9: [
    [35, 50],
    [75, 50],
    [35, 77],
    [75, 77],
    [55, 95],
    [35, 113],
    [75, 113],
    [35, 140],
    [75, 140],
  ],
  10: [
    [35, 48],
    [75, 48],
    [55, 64],
    [35, 80],
    [75, 80],
    [35, 110],
    [75, 110],
    [55, 126],
    [35, 142],
    [75, 142],
  ],
}

export function PipPattern({ suit, count }: { suit: TarotSuit; count: number }) {
  const coords = PIP_COORDS[count] ?? PIP_COORDS[1]
  const scale = count === 1 ? 1.75 : count <= 3 ? 0.95 : count <= 6 ? 0.78 : 0.65
  return (
    <g>
      {count === 1 && (
        <circle
          cx="55"
          cy="95"
          r="34"
          fill="var(--muted)"
          stroke={SUIT_COLOR[suit]}
          strokeWidth="2.5"
          strokeDasharray="5 4"
        />
      )}
      {coords.map(([x, y], i) => (
        <SuitIcon key={i} suit={suit} x={x} y={y} scale={scale} />
      ))}
    </g>
  )
}

export type CourtRank = 'page' | 'knight' | 'queen' | 'king'

const COURT_LABEL: Record<CourtRank, string> = {
  page: 'P',
  knight: 'N',
  queen: 'Q',
  king: 'K',
}

/**
 * 宮廷牌幾何徽章＋花色符號：
 * - 侍者（page）：雙層圓形徽章
 * - 騎士（knight）：上升大三角盾徽
 * - 王后（queen）：圓拱門冠徽
 * - 國王（king）：方形城垛皇冠徽
 */
export function CourtEmblem({ suit, rank }: { suit: TarotSuit; rank: CourtRank }) {
  const color = SUIT_COLOR[suit]
  let frame: ReactNode = null
  if (rank === 'page') {
    frame = (
      <>
        <circle cx="55" cy="98" r="32" fill="var(--muted)" stroke="var(--foreground)" strokeWidth="3" />
        <circle cx="55" cy="98" r="24" fill="var(--card)" stroke={color} strokeWidth="2.5" />
        <circle cx="55" cy="58" r="5" fill="var(--engrave)" stroke="var(--foreground)" strokeWidth="2" />
      </>
    )
  } else if (rank === 'knight') {
    frame = (
      <>
        <polygon
          points="55,54 90,126 20,126"
          fill="var(--muted)"
          stroke="var(--foreground)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polygon
          points="55,67 78,118 32,118"
          fill="var(--card)"
          stroke={color}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </>
    )
  } else if (rank === 'queen') {
    frame = (
      <>
        <path
          d="M 25 126 L 25 90 A 30 30 0 0 1 85 90 L 85 126 Z"
          fill="var(--muted)"
          stroke="var(--foreground)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <polygon
          points="33,62 44,50 55,60 66,50 77,62"
          fill="var(--engrave)"
          stroke="var(--foreground)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="55" cy="96" r="20" fill="var(--card)" stroke={color} strokeWidth="2.2" />
      </>
    )
  } else {
    frame = (
      <>
        <rect
          x="23"
          y="68"
          width="64"
          height="58"
          rx="10"
          fill="var(--muted)"
          stroke="var(--foreground)"
          strokeWidth="3"
        />
        <polygon
          points="25,68 33,50 45,62 55,46 65,62 77,50 85,68"
          fill="var(--engrave)"
          stroke="var(--foreground)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect
          x="33"
          y="76"
          width="44"
          height="42"
          rx="6"
          fill="var(--card)"
          stroke={color}
          strokeWidth="2.2"
        />
      </>
    )
  }

  return (
    <g>
      {frame}
      <SuitIcon suit={suit} x={55} y={rank === 'knight' ? 101 : 97} scale={1.15} />
    </g>
  )
}

export function minorHeaderText(rank: string): string {
  if (rank === 'ace') return 'A'
  if (rank in COURT_LABEL) return COURT_LABEL[rank as CourtRank]
  return rank
}
