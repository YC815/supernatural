import type { EngineId } from '@/core/types'

export interface EngineMeta {
  name: string
  kind: 'divination' | 'natal'
}

/** 前端顯示用的 engine 資料（不 import orchestrator，避免把 engine 實作打進 client bundle）。 */
export const ENGINE_META: Record<EngineId, EngineMeta> = {
  iching: { name: '易經', kind: 'divination' },
  meihua: { name: '梅花易數', kind: 'divination' },
  tarot: { name: '塔羅', kind: 'divination' },
  qian: { name: '觀音籤詩', kind: 'divination' },
  horary: { name: '卜卦占星', kind: 'divination' },
  bazi: { name: '八字', kind: 'natal' },
  ziwei: { name: '紫微斗數', kind: 'natal' },
  natal: { name: '西洋占星本命盤', kind: 'natal' },
  numerology: { name: '生命靈數', kind: 'natal' },
  name: { name: '姓名學', kind: 'natal' },
}

/** 顯示順序：看事五套在前，命盤在後。 */
export const ENGINE_ORDER: EngineId[] = [
  'iching',
  'meihua',
  'tarot',
  'qian',
  'horary',
  'bazi',
  'ziwei',
  'natal',
  'numerology',
  'name',
]

export const isDivinationEngine = (id: EngineId): boolean => ENGINE_META[id].kind === 'divination'

export const engineName = (id: string): string =>
  (ENGINE_META as Record<string, EngineMeta | undefined>)[id]?.name ?? id
