/**
 * lunar-javascript 1.7.8 沒有型別宣告；只宣告本 engine 用到的最小子集。
 * 套件輸出的十神為簡體（如「七杀」「伤官」），干支與藏干則與繁體相同。
 */
declare module 'lunar-javascript' {
  export interface Yun {
    /** 起運距出生的年、月、日、時數 */
    getStartYear(): number
    getStartMonth(): number
    getStartDay(): number
    getStartHour(): number
    /** true = 順行 */
    isForward(): boolean
    /** 回傳 n 步，index 0 是起運前的空步（干支為空字串） */
    getDaYun(n: number): DaYun[]
  }

  export interface DaYun {
    getIndex(): number
    getGanZhi(): string
    /** 虛歲（出生為 1 歲） */
    getStartAge(): number
    getEndAge(): number
    /** 西曆年 */
    getStartYear(): number
    getEndYear(): number
  }

  export interface EightChar {
    /** 1 = 晚子時（23:00 起）日柱算次日；2 = 日柱仍算當日 */
    setSect(sect: 1 | 2): void
    getYearGan(): string
    getYearZhi(): string
    getMonthGan(): string
    getMonthZhi(): string
    getDayGan(): string
    getDayZhi(): string
    getTimeGan(): string
    getTimeZhi(): string
    getYearHideGan(): string[]
    getMonthHideGan(): string[]
    getDayHideGan(): string[]
    getTimeHideGan(): string[]
    getYearShiShenGan(): string
    getMonthShiShenGan(): string
    getTimeShiShenGan(): string
    getYearShiShenZhi(): string[]
    getMonthShiShenZhi(): string[]
    getDayShiShenZhi(): string[]
    getTimeShiShenZhi(): string[]
    /** gender：1 男、0 女；sect：1 以時辰差折算、2 以分鐘折算 */
    getYun(gender: 0 | 1, sect: 1 | 2): Yun
  }

  export interface Lunar {
    getEightChar(): EightChar
  }

  export interface Solar {
    getLunar(): Lunar
  }

  export const Solar: {
    fromYmdHms(y: number, m: number, d: number, hour: number, minute: number, second: number): Solar
  }
}
