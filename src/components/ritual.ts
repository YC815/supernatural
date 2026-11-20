/** 儀式互動元件的共同契約：上層給 seed，使用者做完儀式後回報盤面與點擊時間。 */
export interface RitualProps<C> {
  /** 本次占卜 seed；seed 改變時上層要用 key 重掛元件 */
  seed: string
  onComplete(result: { chart: C; ritual: { clickTimes: number[] } }): void
}
