/** Engine 註冊表：design.md 的 9 套術數、7+2 個 engine。 */

import type { Engine, EngineId } from '@/core/types'
import { bazi } from '@/engines/bazi'
import { horary } from '@/engines/horary'
import { iching } from '@/engines/iching'
import { meihua } from '@/engines/meihua'
import { name } from '@/engines/name'
import { natal } from '@/engines/natal'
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
  asEngine(horary),
]

/** 看人 engine。 */
export const NATAL_ENGINES: Engine<unknown, unknown>[] = [
  asEngine(bazi),
  asEngine(ziwei),
  asEngine(natal),
  asEngine(numerology),
  asEngine(name),
]

const ALL_ENGINES = [...DIVINATION_ENGINES, ...NATAL_ENGINES]
const ENGINE_BY_ID = new Map(ALL_ENGINES.map((e) => [e.id, e]))

export function engineById(id: string): Engine<unknown, unknown> | undefined {
  return ENGINE_BY_ID.get(id as EngineId)
}
