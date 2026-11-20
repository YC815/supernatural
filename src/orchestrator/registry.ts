/** Engine 註冊表：看事、看人各一組。 */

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
import { celtictree } from '@/engines/celtictree'
import { cezi } from '@/engines/cezi'
import { chaldean } from '@/engines/chaldean'
import { chenggu } from '@/engines/chenggu'
import { daliuren } from '@/engines/daliuren'
import { geomancy } from '@/engines/geomancy'
import { heluo } from '@/engines/heluo'
import { huangli } from '@/engines/huangli'
import { humandesign } from '@/engines/humandesign'
import { jiuxing } from '@/engines/jiuxing'
import { jyotish } from '@/engines/jyotish'
import { lenormand } from '@/engines/lenormand'
import { lingqi } from '@/engines/lingqi'
import { liuyao } from '@/engines/liuyao'
import { ogham } from '@/engines/ogham'
import { qimen } from '@/engines/qimen'
import { runes } from '@/engines/runes'
import { shengxiao } from '@/engines/shengxiao'
import { tzolkin } from '@/engines/tzolkin'
import { xiaoliuren } from '@/engines/xiaoliuren'
import { xiu } from '@/engines/xiu'

const asEngine = <I, C>(e: Engine<I, C>) => e as Engine<unknown, unknown>

/** 看事 engine。 */
export const DIVINATION_ENGINES: Engine<unknown, unknown>[] = [
  asEngine(iching),
  asEngine(meihua),
  asEngine(tarot),
  asEngine(qian),
  asEngine(horary),
  asEngine(liuyao),
  asEngine(xiaoliuren),
  asEngine(daliuren),
  asEngine(qimen),
  asEngine(lingqi),
  asEngine(lenormand),
  asEngine(runes),
  asEngine(ogham),
  asEngine(geomancy),
  asEngine(cezi),
]

/** 看人 engine。 */
export const NATAL_ENGINES: Engine<unknown, unknown>[] = [
  asEngine(bazi),
  asEngine(ziwei),
  asEngine(natal),
  asEngine(numerology),
  asEngine(name),
  asEngine(chenggu),
  asEngine(shengxiao),
  asEngine(huangli),
  asEngine(jiuxing),
  asEngine(tzolkin),
  asEngine(xiu),
  asEngine(celtictree),
  asEngine(heluo),
  asEngine(humandesign),
  asEngine(jyotish),
  asEngine(chaldean),
]

const ALL_ENGINES = [...DIVINATION_ENGINES, ...NATAL_ENGINES]
const ENGINE_BY_ID = new Map(ALL_ENGINES.map((e) => [e.id, e]))

export function engineById(id: string): Engine<unknown, unknown> | undefined {
  return ENGINE_BY_ID.get(id as EngineId)
}
