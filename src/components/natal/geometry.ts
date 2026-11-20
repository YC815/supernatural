/** 星盤輪的純幾何。黃經 → 畫面座標；上升點在左（9 點鐘），黃經逆時針遞增。 */

export const CENTER = 200

const RAD = Math.PI / 180

/** 黃經 → 弧度（畫面座標系，y 向下）。rotation 為落在左側的黃經。 */
export function lonToAngle(longitude: number, rotation: number): number {
  return (Math.PI + (longitude - rotation) * RAD) % (2 * Math.PI)
}

export function polar(longitude: number, rotation: number, radius: number): { x: number; y: number } {
  const a = lonToAngle(longitude, rotation)
  return { x: CENTER + radius * Math.cos(a), y: CENTER - radius * Math.sin(a) }
}

const wrap360 = (x: number) => ((x % 360) + 360) % 360

/**
 * 行星符號擠在一起時，把「顯示位置」推開到至少相隔 minGap 度；
 * 真實位置另外用刻度標示。結果只和輸入有關，沒有隨機。
 */
export function spreadLongitudes<T extends string>(
  items: readonly { id: T; longitude: number }[],
  minGap = 9,
): Record<T, number> {
  const sorted = items
    .map((i) => ({ id: i.id, lon: wrap360(i.longitude) }))
    .sort((a, b) => a.lon - b.lon)
  const n = sorted.length
  if (n * minGap < 360) {
    for (let pass = 0; pass < 200; pass++) {
      let moved = false
      // 不在鬆弛過程中取模：順序固定，最後一顆到第一顆的間距加一圈 360。
      for (let i = 0; i < n; i++) {
        const a = sorted[i]
        const b = sorted[(i + 1) % n]
        const gap = b.lon - a.lon + (i === n - 1 ? 360 : 0)
        if (gap >= minGap - 1e-6) continue
        const push = (minGap - gap) / 2
        a.lon -= push
        b.lon += push
        moved = true
      }
      if (!moved) break
    }
  }
  return Object.fromEntries(sorted.map((s) => [s.id, wrap360(s.lon)])) as Record<T, number>
}

/** 座內度數 → 「12°34′」。 */
export function formatDegree(degree: number): string {
  const whole = Math.floor(degree)
  const minutes = Math.floor((degree - whole) * 60)
  return `${whole}°${String(minutes).padStart(2, '0')}′`
}

/** 兩個黃經之間（逆時針，從 a 到 b）的中點，用來放宮位數字。 */
export function midLongitude(a: number, b: number): number {
  return wrap360(a + wrap360(b - a) / 2)
}
