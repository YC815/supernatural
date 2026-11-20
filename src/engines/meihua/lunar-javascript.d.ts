/** lunar-javascript 沒附型別；只宣告本 engine 用到的部分。 */
declare module 'lunar-javascript' {
  export class Lunar {
    /** 農曆年地支（以春節換年），例：'辰' */
    getYearZhi(): string
    /** 農曆月，閏月為負數（閏二月 = -2） */
    getMonth(): number
    /** 農曆日 1–30 */
    getDay(): number
    getYearInChinese(): string
    getMonthInChinese(): string
    getDayInChinese(): string
  }

  export class Solar {
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number,
    ): Solar
    getLunar(): Lunar
  }
}
