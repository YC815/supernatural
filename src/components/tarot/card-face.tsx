import { cn } from '@/lib/utils'
import { cardById } from '@/data/tarot'
import type { TarotCard, TarotSuit } from '@/data/tarot'
import { MAJOR_ROMAN, MajorTotem } from './geo/major'
import { CourtEmblem, PipPattern, SUIT_COLOR, SuitIcon, minorHeaderText } from './geo/suits'
import type { CourtRank } from './geo/suits'

const COURTS = new Set<string>(['page', 'knight', 'queen', 'king'])

/** 牌背：純幾何對稱圖樣，只用主題色 token，深淺色皆可。 */
export function CardBack({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex size-full items-center justify-center overflow-hidden rounded-md bg-primary',
        className,
      )}
    >
      <svg viewBox="0 0 110 190" className="size-full" aria-hidden>
        <rect
          x="7"
          y="7"
          width="96"
          height="176"
          rx="10"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="3"
        />
        <rect
          x="15"
          y="15"
          width="80"
          height="160"
          rx="6"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="2"
          strokeDasharray="6 4"
        />
        {/* 四角對稱圓點 */}
        <circle cx="26" cy="28" r="4.5" fill="var(--chart-4)" />
        <circle cx="84" cy="28" r="4.5" fill="var(--chart-4)" />
        <circle cx="26" cy="162" r="4.5" fill="var(--chart-4)" />
        <circle cx="84" cy="162" r="4.5" fill="var(--chart-4)" />
        {/* 上下對稱三角 */}
        <polygon points="55,26 67,44 43,44" fill="var(--chart-2)" />
        <polygon points="55,164 67,146 43,146" fill="var(--chart-2)" />
        {/* 中央對稱幾何星徽 */}
        <circle
          cx="55"
          cy="95"
          r="30"
          fill="none"
          stroke="var(--primary-foreground)"
          strokeWidth="3"
        />
        <polygon
          points="55,67 79,95 55,123 31,95"
          fill="var(--chart-3)"
          stroke="var(--primary-foreground)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="55" cy="95" r="11" fill="var(--chart-4)" />
        <circle cx="55" cy="95" r="4.5" fill="var(--primary)" />
      </svg>
    </div>
  )
}

function MinorBody({ suit, rank }: { suit: TarotSuit; rank: string }) {
  if (COURTS.has(rank)) {
    return <CourtEmblem suit={suit} rank={rank as CourtRank} />
  }
  const count = rank === 'ace' ? 1 : Number(rank)
  return <PipPattern suit={suit} count={count} />
}

function CardArtwork({ card }: { card: TarotCard }) {
  const isMajor = card.arcana === 'major'
  const suit = card.suit ?? 'wands'
  const header = isMajor ? (MAJOR_ROMAN[card.rank] ?? card.rank) : minorHeaderText(card.rank)
  const accentColor = isMajor ? 'var(--primary)' : SUIT_COLOR[suit]

  return (
    <svg viewBox="0 0 110 190" className="size-full select-none" aria-hidden>
      {/* 外框與內框 */}
      <rect
        x="4"
        y="4"
        width="102"
        height="182"
        rx="12"
        fill="var(--card)"
        stroke="var(--primary)"
        strokeWidth="3.5"
      />
      <rect
        x="11"
        y="36"
        width="88"
        height="118"
        rx="8"
        fill="var(--muted)"
        stroke={accentColor}
        strokeWidth="2.5"
      />

      {/* 上方編號／羅馬數字標籤 */}
      {isMajor ? (
        <>
          <rect
            x="31"
            y="11"
            width="48"
            height="19"
            rx="9.5"
            fill="var(--secondary)"
            stroke="var(--primary)"
            strokeWidth="2.2"
          />
          <text
            x="55"
            y="21"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="11"
            fontWeight="700"
            fill="var(--foreground)"
          >
            {header}
          </text>
        </>
      ) : (
        <>
          <SuitIcon suit={suit} x={23} y={20} scale={0.52} />
          <text
            x="55"
            y="21"
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="12"
            fontWeight="700"
            fill="var(--foreground)"
          >
            {header}
          </text>
          <SuitIcon suit={suit} x={87} y={20} scale={0.52} />
        </>
      )}

      {/* 中央圖騰或花色版面 */}
      {isMajor ? <MajorTotem rank={card.rank} /> : <MinorBody suit={suit} rank={card.rank} />}

      {/* 下方中文牌名 */}
      <text
        x="55"
        y="170"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={card.nameZh.length >= 4 ? '12.5' : '14'}
        fontWeight="700"
        fill="var(--card-foreground)"
      >
        {card.nameZh}
      </text>
    </svg>
  )
}

/**
 * 幾何扁平 SVG 牌面，牌名與結構皆取自 `src/data/tarot`。
 * 逆位將整張牌面旋轉 180°。
 */
export function CardFace({ cardId, reversed }: { cardId: string; reversed: boolean }) {
  const card = cardById(cardId)
  return (
    <div
      role="img"
      aria-label={`${card.nameZh}（${sideLabel(reversed)}）`}
      className={cn('relative size-full overflow-hidden rounded-md', reversed && 'rotate-180')}
    >
      <CardArtwork card={card} />
    </div>
  )
}

export const sideLabel = (reversed: boolean) => (reversed ? '逆位' : '正位')
