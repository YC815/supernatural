/** 各套原典白話譯文的單一入口。譯文皆為 LLM 產生（各檔 meta 標 translator: 'llm'），原文不動。 */
import type { EngineId } from '@/core/types'
import { translateFact as astro } from './astro/translations'
import { translateFact as bazi } from './bazi/translations'
import { translateFact as iching } from './iching/translations'
import { translateFact as meihua } from './meihua/translations'
import { translateFact as numerology } from './numerology/translations'
import { translateFact as qian } from './qian/translations'
import { translateFact as tarot } from './tarot/translations'
import { translateFact as ziwei } from './ziwei/translations'

const BY_ENGINE: Record<EngineId, (id: string) => string | undefined> = {
  iching,
  meihua,
  tarot,
  qian,
  horary: astro,
  bazi,
  ziwei,
  natal: astro,
  numerology,
  /** 姓名學解說本身是白話，沒有譯文 */
  name: () => undefined,
}

/** Fact id 的第一段就是 engine id。查不到譯文回 undefined。 */
export function translateFact(id: string): string | undefined {
  const engine = id.slice(0, id.indexOf('.')) as EngineId
  return BY_ENGINE[engine]?.(id)
}
