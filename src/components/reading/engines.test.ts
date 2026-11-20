import { describe, expect, it } from 'vitest'
import type { EngineId } from '@/core/types'
import { engineMeta, isDivinationEngine } from './engines'

/** 舊紀錄可能存著已移除的 engine（如 qizheng），或瀏覽器載到舊 bundle：都不能讓整頁掛掉。 */
describe('未知 engine id', () => {
  const unknown = 'qizheng' as EngineId

  it('不算看事盤', () => {
    expect(isDivinationEngine(unknown)).toBe(false)
  })

  it('名稱退回 id', () => {
    expect(engineMeta(unknown)).toEqual({ name: 'qizheng', kind: 'natal' })
  })
})
