/**
 * 觀音一百籤資料。
 * 出處、版本、授權見 lots.json 的 meta（來源由專案擁有者指定，來源站無授權聲明）。
 */
import data from './lots.json'
import type { QianData, QianLot, QianMeta } from './types'

const typed = data as QianData

export const QIAN_META: QianMeta = typed.meta
export const QIAN_LOTS: readonly QianLot[] = typed.lots

const BY_NUMBER = new Map(QIAN_LOTS.map((l) => [l.number, l]))

/** 依籤號取籤；號碼不在 1–100 回 undefined。 */
export function lotByNumber(n: number): QianLot | undefined {
  return BY_NUMBER.get(n)
}

export type { QianData, QianLot, QianMeta }
