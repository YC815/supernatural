import { cn } from '@/lib/utils'
import type { Bei } from '@/engines/qian'

/** 聖筊一平一凸、笑筊兩平、陰筊兩凸。 */
const FACES: Record<Bei, [boolean, boolean]> = {
  聖筊: [true, false],
  笑筊: [true, true],
  陰筊: [false, false],
}

/** 單片筊：凸面朝上＝實心半圓，平面朝上＝扁平的空心片。 */
function BeiPiece({ flat, rolling, index }: { flat: boolean | null; rolling: boolean; index: number }) {
  return (
    <div
      className={cn('flex h-14 w-16 items-end justify-center', rolling && 'bei-toss')}
      style={{
        animationDelay: `${index * 110}ms`,
        ['--spin' as string]: index === 0 ? 2 : -2,
      }}
    >
      <div
        className={cn(
          'w-full border-2 transition-colors',
          flat === null && 'h-5 rounded-t-full border-dashed border-border',
          flat === true && 'h-3 rounded-md border-foreground/50 bg-muted',
          flat === false && 'h-9 rounded-t-full rounded-b-sm border-primary bg-primary',
        )}
      />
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

/** 一支籤：籤號直接寫在籤上。 */
export function LotStick({ lot, drop }: { lot: number; drop?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn(
        'flex h-32 w-10 flex-col items-center justify-center gap-1 rounded-md border-2 border-primary bg-card text-card-foreground',
        drop && 'lot-drop',
      )}
    >
      <span className="text-lg leading-none font-semibold">{lot}</span>
      <span className="text-xs text-muted-foreground">籤</span>
    </div>
  )
}

const STICKS = [
  { left: '18%', h: 'h-14' },
  { left: '34%', h: 'h-16' },
  { left: '50%', h: 'h-12' },
  { left: '66%', h: 'h-[3.75rem]' },
  { left: '80%', h: 'h-14' },
]

/** 籤筒：搖動時整體左右傾斜。 */
export function LotTube({ shaking }: { shaking: boolean }) {
  return (
    <div className={cn('relative h-36 w-24 origin-bottom', shaking && 'qian-shake')} aria-hidden>
      {STICKS.map((s) => (
        <span
          key={s.left}
          className={cn('absolute bottom-16 w-1.5 rounded-full bg-foreground/40', s.h)}
          style={{ left: s.left }}
        />
      ))}
      <div className="absolute inset-x-0 bottom-0 flex h-24 items-center justify-center rounded-b-2xl rounded-t-md border-2 border-primary bg-card text-2xl text-muted-foreground">
        籤
      </div>
    </div>
  )
}
