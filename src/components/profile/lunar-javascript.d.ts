/** lunar-javascript 沒有型別宣告；只宣告本表單用到的部分。 */
declare module 'lunar-javascript' {
  export interface Solar {
    getYear(): number
    getMonth(): number
    getDay(): number
    getLunar(): Lunar
  }
  export interface Lunar {
    getYear(): number
    /** 閏月為負數 */
    getMonth(): number
    getDay(): number
    getSolar(): Solar
  }
  export const Lunar: { fromYmd(y: number, m: number, d: number): Lunar }
  export const Solar: { fromYmd(y: number, m: number, d: number): Solar }
  export const LunarYear: {
    fromYear(y: number): { getLeapMonth(): number }
  }
}
