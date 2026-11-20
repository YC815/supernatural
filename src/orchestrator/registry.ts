/** Engine 註冊表。只匯入已實作的 engine，未實作的留註解標明擴充位置。 */

import type { Engine, EngineId } from '@/core/types'
import { iching } from '@/engines/iching'
import { meihua } from '@/engines/meihua'
import { numerology } from '@/engines/numerology'
import { qian } from '@/engines/qian'
import { tarot } from '@/engines/tarot'
import { ziwei } from '@/engines/ziwei'

const asEngine = <I, C>(e: Engine<I, C>) => e as Engine<unknown, unknown>

/** 看事 engine。 */
export const DIVINATION_ENGINES: Engine<unknown, unknown>[] = [
  asEngine(iching),
  asEngine(meihua),
  asEngine(tarot),
  asEngine(qian),
  // TODO: 在此加入 horary（與 natal 共用占星 engine，需等西洋占星卜卦分支合併）
]

/** 看人 engine。 */
export const NATAL_ENGINES: Engine<unknown, unknown>[] = [
  asEngine(ziwei),
  asEngine(numerology),
  // TODO: 在此加入 bazi（四柱命理，目前仍在別分支實作中）
  // TODO: 在此加入 natal（西洋占星本命盤，目前仍在別分支實作中）
]

const ALL_ENGINES = [...DIVINATION_ENGINES, ...NATAL_ENGINES]
const ENGINE_BY_ID = new Map(ALL_ENGINES.map((e) => [e.id, e]))

export function engineById(id: string): Engine<unknown, unknown> | undefined {
  return ENGINE_BY_ID.get(id as EngineId)
}
