'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { cardById } from '@/data/tarot'

/** 牌背：只用主題色，深淺色皆可。 */
export function CardBack({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex size-full items-center justify-center rounded-md border border-primary bg-primary p-1',
        className,
      )}
    >
      <div className="flex size-full items-center justify-center rounded-[4px] border border-primary-foreground/40 text-primary-foreground/60">
        <span className="leading-none">✦</span>
      </div>
    </div>
  )
}

/**
 * 牌面。文字牌面永遠先畫好，圖檔疊在上面；缺圖時 onError 移除 img，
 * 兩種狀態尺寸相同，版面不會跳動。圖檔路徑 `/tarot/<cardId>.jpg`。
 */
export function CardFace({ cardId, reversed }: { cardId: string; reversed: boolean }) {
  const [broken, setBroken] = useState(false)
  const card = cardById(cardId)
  return (
    <div className="relative size-full overflow-hidden rounded-md border border-border bg-card text-card-foreground">
      <div
        className={cn(
          'flex size-full flex-col items-center justify-center gap-1 p-1 text-center',
          reversed && 'rotate-180',
        )}
      >
        <span className="text-sm leading-tight font-medium">{card.nameZh}</span>
        <span className="text-[10px] leading-tight text-muted-foreground">{card.nameEn}</span>
      </div>
      {!broken && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/tarot/${card.id}.jpg`}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className={cn('absolute inset-0 size-full bg-card object-contain', reversed && 'rotate-180')}
        />
      )}
    </div>
  )
}

export const sideLabel = (reversed: boolean) => (reversed ? '逆位' : '正位')
