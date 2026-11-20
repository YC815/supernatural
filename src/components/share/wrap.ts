/** 分享圖的斷行：中文逐字斷，英數字整段不拆，標點不放行首。量字寬由呼叫端注入（canvas measureText），方便測試。 */

export type Measure = (text: string) => number

/** 不能放在行首的標點（避頭）。 */
const NO_LINE_START = new Set(Array.from('，。、；：！？」』）〉》】…—,.;:!?)'))

/** 切成不可再分的單位：連續英數字一組，其餘一個字一組。 */
export function tokenize(text: string): string[] {
  return text.match(/[A-Za-z0-9][A-Za-z0-9.'%-]*|\s+|[^A-Za-z0-9\s]/gu) ?? []
}

export function wrap(text: string, maxWidth: number, measure: Measure): string[] {
  const lines: string[] = []
  let line = ''
  for (const token of tokenize(text.trim())) {
    const next = line + token
    if (line === '' || measure(next) <= maxWidth) {
      line = next
      continue
    }
    if (NO_LINE_START.has(token)) {
      // 標點不放行首：把上一行最後一個字一起帶下來
      const chars = Array.from(line)
      const carry = chars.pop() ?? ''
      lines.push(chars.join(''))
      line = carry + token
      continue
    }
    lines.push(line.trimEnd())
    line = token.trimStart()
  }
  if (line) lines.push(line)
  return lines.filter((l) => l !== '')
}

/**
 * 避免最後一行只剩一兩個字（孤字）：在不增加行數的前提下逐步縮窄寬度，讓各行比較平均。
 */
export function wrapBalanced(text: string, maxWidth: number, measure: Measure): string[] {
  const base = wrap(text, maxWidth, measure)
  if (base.length < 2) return base
  let best = base
  for (let width = maxWidth; width > maxWidth * 0.6; width -= maxWidth * 0.04) {
    const lines = wrap(text, width, measure)
    if (lines.length > base.length) break
    best = lines
    if (Array.from(lines.at(-1) ?? '').length > 2) break
  }
  return best
}
