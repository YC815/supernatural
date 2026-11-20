/** 結果頁各卡片的展開狀態：Set 裡有 key 就是展開。卡片本身用 engine id，原典層用 `<engine>:canon`。 */
export type Expanded = ReadonlySet<string>

export const canonKey = (engine: string) => `${engine}:canon`

export function withOpen(set: Expanded, key: string, open: boolean): Expanded {
  const next = new Set(set)
  if (open) next.add(key)
  else next.delete(key)
  return next
}

/** 點引用時：卡片與原典層都要打開。 */
export function expandForCite(set: Expanded, engine: string): Expanded {
  return withOpen(withOpen(set, engine, true), canonKey(engine), true)
}

export function engineOfFact(
  readings: readonly { engine: string; facts: readonly { id: string }[] }[],
  factId: string,
): string | null {
  return readings.find((r) => r.facts.some((f) => f.id === factId))?.engine ?? null
}
