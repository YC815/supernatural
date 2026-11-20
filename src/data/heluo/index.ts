/**
 * 河洛理數起卦用的配數表與五寄規則。
 * 出處：《河洛理數》（舊題陳摶著、邵雍傳；明刊本，公有領域）起八字法；
 *   本表依現代註解站轉述之通行版本整理並以兩個書例（見 heluo.test.ts）驗算：
 *   - 天干取洛書納甲數：壬甲從乾六、乙癸從坤二、庚震三、辛巽四、丙艮八、丁兌七、戊坎一、己離九
 *   - 地支取河圖生成數，一支一奇一偶：亥子一六、寅卯三八、巳午二七、申酉四九、辰戌丑未五十
 *   - 天數＝八字各數之奇數和，地數＝偶數和；天數過 25 減 25、地數過 30 減 30，餘數取個位；
 *     洛書數對卦：一坎二坤三震四巽六乾七兌八艮九離，五無卦，須寄宮
 * 版本：2026-11-20 整理，未逐字對校古刊本；五寄與三元年份、元堂「一陽五陰」特例為各家說法不一處，見 engine school。
 * 授權：數表為傳統方法，公有領域；無著作權文本。
 */
import type { TrigramName } from '@/data/iching'

export type HeluoGan = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸'
export type HeluoZhi = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥'

export const GAN_NUMBER: Readonly<Record<HeluoGan, number>> = {
  甲: 6, 乙: 2, 丙: 8, 丁: 7, 戊: 1, 己: 9, 庚: 3, 辛: 4, 壬: 6, 癸: 2,
}

/** [奇數, 偶數]，皆為河圖生成數。 */
export const ZHI_NUMBERS: Readonly<Record<HeluoZhi, readonly [number, number]>> = {
  子: [1, 6], 丑: [5, 10], 寅: [3, 8], 卯: [3, 8], 辰: [5, 10], 巳: [2, 7],
  午: [2, 7], 未: [5, 10], 申: [4, 9], 酉: [4, 9], 戌: [5, 10], 亥: [1, 6],
}

/** 洛書數 → 八卦；5 不在表內。 */
export const LUOSHU_TRIGRAM: Readonly<Record<number, TrigramName>> = {
  1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兌', 8: '艮', 9: '離',
}

export type Yuan = '上元' | '中元' | '下元'

/** 三元起訖：上元 1864–1923、中元 1924–1983、下元 1984–2043，每 180 年一循環。 */
export function yuanOfYear(lichunYear: number): Yuan {
  const k = (((lichunYear - 1864) % 180) + 180) % 180
  return k < 60 ? '上元' : k < 120 ? '中元' : '下元'
}

/**
 * 五寄：天數或地數化簡為 5 時寄入之卦。
 * 上元：男艮、女坤；中元：陽男陰女艮、陰男陽女坤；下元：男離、女兌。
 * @param sameParity 陽男或陰女（天數在上者）
 */
export function wuJiTrigram(yuan: Yuan, gender: 'male' | 'female', sameParity: boolean): TrigramName {
  if (yuan === '上元') return gender === 'male' ? '艮' : '坤'
  if (yuan === '中元') return sameParity ? '艮' : '坤'
  return gender === 'male' ? '離' : '兌'
}
