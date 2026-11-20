const KEY = 'supernatural:last-profile'

/** 自動帶入：只有一份就選它；多份就選上次用的（還存在才算）；其餘不帶。 */
export function pickProfileId(ids: readonly string[], last: string | null): string {
  if (ids.length === 1) return ids[0]
  return last && ids.includes(last) ? last : ''
}

/** 依序切換：每份檔案 → 不帶入 → 回到第一份。 */
export function nextProfileId(ids: readonly string[], current: string): string {
  const order = [...ids, '']
  return order[(order.indexOf(current) + 1) % order.length]
}

export function loadLastProfile(): string | null {
  try {
    return window.localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function saveLastProfile(id: string): void {
  try {
    window.localStorage.setItem(KEY, id)
  } catch {
    // 無痕模式或儲存空間被停用：記不住也不影響問事
  }
}
