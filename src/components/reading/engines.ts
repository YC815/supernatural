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
  liuyao: { name: '六爻', kind: 'divination' },
  xiaoliuren: { name: '小六壬', kind: 'divination' },
  daliuren: { name: '大六壬', kind: 'divination' },
  qimen: { name: '奇門遁甲', kind: 'divination' },
  lingqi: { name: '靈棋經', kind: 'divination' },
  lenormand: { name: '雷諾曼卡', kind: 'divination' },
  runes: { name: '盧恩符文', kind: 'divination' },
  ogham: { name: '歐甘樹文', kind: 'divination' },
  geomancy: { name: '西洋土占', kind: 'divination' },
  cezi: { name: '測字', kind: 'divination' },
  chenggu: { name: '袁天罡稱骨', kind: 'natal' },
  shengxiao: { name: '生肖流年', kind: 'natal' },
  huangli: { name: '今日黃曆', kind: 'natal' },
  jiuxing: { name: '九星氣學', kind: 'natal' },
  tzolkin: { name: '馬雅曆', kind: 'natal' },
  xiu: { name: '二十八宿', kind: 'natal' },
  celtictree: { name: '凱爾特樹曆', kind: 'natal' },
  heluo: { name: '河洛理數', kind: 'natal' },
  humandesign: { name: '人類圖', kind: 'natal' },
  jyotish: { name: '吠陀占星', kind: 'natal' },
  chaldean: { name: '迦勒底數字學', kind: 'natal' },
}

/** 顯示順序：看事五套在前，命盤在後。 */
export const ENGINE_ORDER: EngineId[] = [
  'iching',
  'meihua',
  'tarot',
  'qian',
  'horary',
  'liuyao',
  'xiaoliuren',
  'daliuren',
  'qimen',
  'lingqi',
  'lenormand',
  'runes',
  'ogham',
  'geomancy',
  'cezi',
  'bazi',
  'ziwei',
  'natal',
  'numerology',
  'name',
  'chenggu',
  'shengxiao',
  'huangli',
  'jiuxing',
  'tzolkin',
  'xiu',
  'celtictree',
  'heluo',
  'humandesign',
  'jyotish',
  'chaldean',
]

/** 查不到（舊紀錄的已移除 engine、舊 bundle）就退回 id 當名稱，當命盤處理，不擋總整合。 */
export const engineMeta = (id: string): EngineMeta =>
  (ENGINE_META as Record<string, EngineMeta | undefined>)[id] ?? { name: id, kind: 'natal' }

export const isDivinationEngine = (id: EngineId): boolean => engineMeta(id).kind === 'divination'

export const engineName = (id: string): string => engineMeta(id).name
