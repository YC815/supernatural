/** 傳統 4×4 盤：地支 → [列, 欄]（1 起）。中間 2×2 留給基本資料。 */
export const BRANCH_CELL: Record<string, readonly [row: number, col: number]> = {
  巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4],
  辰: [2, 1], 酉: [2, 4],
  卯: [3, 1], 戌: [3, 4],
  寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4],
}

export function cellStyle(branch: string): { gridRow: number; gridColumn: number } | undefined {
  const cell = BRANCH_CELL[branch]
  return cell && { gridRow: cell[0], gridColumn: cell[1] }
}
