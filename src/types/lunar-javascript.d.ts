/**
 * lunar-javascript 沒附型別；全專案共用這一份，只宣告用到的部分。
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
    getEightChar(): EightChar
    static fromYmdHms(year: number, month: number, day: number, hour: number, minute: number, second: number): Lunar
    /** 干支：無後綴以春節／月初一換；Exact 以立春、節交接時刻換 */
    getYearInGanZhi(): string
    getYearInGanZhiExact(): string
    getMonthInGanZhi(): string
    getMonthInGanZhiExact(): string
    getDayInGanZhi(): string
    getDayInGanZhiExact(): string
    getTimeInGanZhi(): string
    getYearGan(): string
    getMonthZhi(): string
    getDayGan(): string
    getDayZhi(): string
    getTimeGan(): string
    getTimeZhi(): string
    getYearShengXiao(): string
    getYearShengXiaoExact(): string
    /** 值日星宿，例：'角' */
    getXiu(): string
    getXiuLuck(): string
    getXiuSong(): string
    getZheng(): string
    getAnimal(): string
    getGong(): string
    getShou(): string
    getDayYi(): string[]
    getDayJi(): string[]
    /** 建除十二值星 */
    getZhiXing(): string
    getDayChong(): string
    getDayChongDesc(): string
    getDaySha(): string
    getDayXun(): string
    getDayXunKong(): string
    getTimeXunKong(): string
    getYearNineStar(): NineStar
    getMonthNineStar(): NineStar
    getDayNineStar(): NineStar
    getTimeNineStar(): NineStar
    getPrevJie(): JieQi
    getNextJie(): JieQi
    getPrevQi(): JieQi
    getNextQi(): JieQi
    getCurrentJieQi(): JieQi | null
  }

  export interface NineStar {
    /** 中文數字 '一'–'九'（不是 number） */
    getNumber(): string
    toString(): string
  }

  export interface JieQi {
    getName(): string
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
    getHour(): number
    getMinute(): number
    /** 0 = 星期日 */
    getWeek(): number
    toYmd(): string
    toYmdHms(): string
    getJulianDay(): number
    static fromJulianDay(jd: number): Solar
    isAfter(other: Solar): boolean
    isBefore(other: Solar): boolean
    /** 往後 days 天（負數往前） */
    next(days: number, onlyWorkday?: boolean): Solar
  }

  export class LunarYear {
    static fromYear(year: number): LunarYear
    getLeapMonth(): number
  }
}
