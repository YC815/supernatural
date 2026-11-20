import { cn } from '@/lib/utils'
import type { Coin } from '@/engines/iching'

/** 字＝2（陰）、背＝3（陽）。 */
const FACE: Record<Coin, string> = { 2: '字', 3: '背' }

export function CoinFace({
  value,
  rolling,
  index,
}: {
  value: Coin | null
  rolling: boolean
  index: number
}) {
  const yang = value === 3
  return (
    <div
      className={cn(
        'flex size-16 items-center justify-center rounded-full border-2 text-lg font-medium select-none',
        value === null && 'border-dashed border-border text-transparent',
        value !== null && yang && 'border-primary bg-primary text-primary-foreground',
        value !== null && !yang && 'border-foreground/40 bg-muted text-foreground',
        rolling && 'coin-spin',
      )}
      style={{ animationDelay: `${index * 90}ms` }}
    >
      <span className={cn(rolling && 'coin-label')} style={{ animationDelay: `${index * 90}ms` }}>
        {value === null ? '·' : FACE[value]}
      </span>
    </div>
  )
}
