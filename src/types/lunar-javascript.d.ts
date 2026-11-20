/** lunar-javascript 沒附型別；全專案共用這一份，只宣告用到的部分。 */
declare module 'lunar-javascript' {
  export class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar
    getYear(): number
    /** 農曆年地支（以春節換年），例：'辰' */
    getYearZhi(): string
    /** 農曆月，閏月為負數（閏二月 = -2） */
    getMonth(): number
    /** 農曆日 1–30 */
    getDay(): number
    getYearInChinese(): string
    getMonthInChinese(): string
    getDayInChinese(): string
    getSolar(): Solar
  }

  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): Solar
    getYear(): number
    getMonth(): number
    getDay(): number
    getLunar(): Lunar
  }

  export class LunarYear {
    static fromYear(year: number): LunarYear
    getLeapMonth(): number
  }
}
