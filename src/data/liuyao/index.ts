/**
 * 六爻（京房納甲法）排盤用表與《黃金策》斷語。
 *
 * 出處：
 * - 八宮歸屬、渾天甲子（納甲）、起六神訣、安世應：中文維基文庫《增刪卜易》（清·野鶴老人著、李文輝增刪）
 *   · 篇首「納甲歌」「起六神訣」「安世應要領」「八純卦納甲圖」：https://zh.wikisource.org/wiki/增刪卜易 （revid 2572918）
 *   · 八宮圖第三「八卦各宮全圖」：https://zh.wikisource.org/wiki/增刪卜易/3/八卦各宮全圖 （revid 2100341）
 *   擷取於 2026-11-20。卦名改用 src/data/iching 的寫法（遁→遯）。
 * - 斷語原文：huangjince.json（《黃金策》卜筮正宗本，出處見其 meta）。
 * 授權：上述皆為公有領域古籍；維基文庫頁面編輯部分為 CC BY-SA 4.0。本檔的表格為術數通行規則的整理，非原文抄錄。
 */
import type { Polarity } from '@/core/types'
import type { TrigramName } from '@/data/iching'
import dataset from './huangjince.json'

export type Gan = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸'
export type Zhi = '子' | '丑' | '寅' | '卯' | '辰' | '巳' | '午' | '未' | '申' | '酉' | '戌' | '亥'
export type Wuxing = '木' | '火' | '土' | '金' | '水'
export type LiuQin = '兄弟' | '子孫' | '妻財' | '官鬼' | '父母'
export type LiuShen = '青龍' | '朱雀' | '勾陳' | '螣蛇' | '白虎' | '玄武'
export type Generation = '本宮' | '一世' | '二世' | '三世' | '四世' | '五世' | '遊魂' | '歸魂'

export const GAN: readonly Gan[] = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
export const ZHI: readonly Zhi[] = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

export const ZHI_WUXING: Record<Zhi, Wuxing> = {
  子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火',
  午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水',
}

/** 五行相生環：往後 1 步為我生，2 步為我剋，3 步為剋我，4 步為生我。 */
export const SHENG_CYCLE: readonly Wuxing[] = ['木', '火', '土', '金', '水']

/** 以「他五行在相生環上距我幾步」查六親：同我兄弟、我生子孫、我剋妻財、剋我官鬼、生我父母。 */
export const LIUQIN_BY_STEP: readonly LiuQin[] = ['兄弟', '子孫', '妻財', '官鬼', '父母']

/** 八純卦納甲：內卦三爻（初→三）、外卦三爻（四→上）的天干與地支。《增刪卜易》八純卦納甲圖。 */
export const NAJIA: Record<TrigramName, { inner: { gan: Gan; zhi: readonly [Zhi, Zhi, Zhi] }; outer: { gan: Gan; zhi: readonly [Zhi, Zhi, Zhi] } }> = {
  乾: { inner: { gan: '甲', zhi: ['子', '寅', '辰'] }, outer: { gan: '壬', zhi: ['午', '申', '戌'] } },
  震: { inner: { gan: '庚', zhi: ['子', '寅', '辰'] }, outer: { gan: '庚', zhi: ['午', '申', '戌'] } },
  坎: { inner: { gan: '戊', zhi: ['寅', '辰', '午'] }, outer: { gan: '戊', zhi: ['申', '戌', '子'] } },
  艮: { inner: { gan: '丙', zhi: ['辰', '午', '申'] }, outer: { gan: '丙', zhi: ['戌', '子', '寅'] } },
  坤: { inner: { gan: '乙', zhi: ['未', '巳', '卯'] }, outer: { gan: '癸', zhi: ['丑', '亥', '酉'] } },
  巽: { inner: { gan: '辛', zhi: ['丑', '亥', '酉'] }, outer: { gan: '辛', zhi: ['未', '巳', '卯'] } },
  離: { inner: { gan: '己', zhi: ['卯', '丑', '亥'] }, outer: { gan: '己', zhi: ['酉', '未', '巳'] } },
  兌: { inner: { gan: '丁', zhi: ['巳', '卯', '丑'] }, outer: { gan: '丁', zhi: ['亥', '酉', '未'] } },
}

/** 八宮五行。 */
export const PALACE_WUXING: Record<TrigramName, Wuxing> = {
  乾: '金', 兌: '金', 離: '火', 震: '木', 巽: '木', 坎: '水', 艮: '土', 坤: '土',
}

/** 每宮八卦的世代序；index 對應 PALACES 各宮的 members。 */
export const GENERATIONS: readonly Generation[] = ['本宮', '一世', '二世', '三世', '四世', '五世', '遊魂', '歸魂']

/** 世爻爻位（1 = 初爻），index 對應 GENERATIONS。應爻 = 世爻隔二爻。 */
export const SHI_POSITION: readonly number[] = [6, 1, 2, 3, 4, 5, 4, 3]

/** 八宮卦序（《增刪卜易》八卦各宮全圖），卦名用 src/data/iching 的寫法。 */
export const PALACES: Record<TrigramName, readonly string[]> = {
  乾: ['乾', '姤', '遯', '否', '觀', '剝', '晉', '大有'],
  坎: ['坎', '節', '屯', '既濟', '革', '豐', '明夷', '師'],
  艮: ['艮', '賁', '大畜', '損', '睽', '履', '中孚', '漸'],
  震: ['震', '豫', '解', '恆', '升', '井', '大過', '隨'],
  巽: ['巽', '小畜', '家人', '益', '无妄', '噬嗑', '頤', '蠱'],
  離: ['離', '旅', '鼎', '未濟', '蒙', '渙', '訟', '同人'],
  坤: ['坤', '復', '臨', '泰', '大壯', '夬', '需', '比'],
  兌: ['兌', '困', '萃', '咸', '蹇', '謙', '小過', '歸妹'],
}

/** 六神自初爻往上的排列順序。 */
export const LIUSHEN_ORDER: readonly LiuShen[] = ['青龍', '朱雀', '勾陳', '螣蛇', '白虎', '玄武']

/** 起六神訣：日干 → 初爻六神。原文「壬癸起元武」，元武即玄武（避諱字）。 */
export const LIUSHEN_START: Record<Gan, LiuShen> = {
  甲: '青龍', 乙: '青龍', 丙: '朱雀', 丁: '朱雀', 戊: '勾陳',
  己: '螣蛇', 庚: '白虎', 辛: '白虎', 壬: '玄武', 癸: '玄武',
}

/** 化進神：本爻地支 → 化出的進神（同五行順行一位，土以丑辰未戌輪轉）。化退神為其反向。 */
export const ADVANCE: Partial<Record<Zhi, Zhi>> = {
  亥: '子', 寅: '卯', 巳: '午', 申: '酉', 丑: '辰', 辰: '未', 未: '戌', 戌: '丑',
}

// ── 《黃金策》斷語 ──

export interface HuangjinceParagraph {
  /** 章名，例：'總斷千金賦'、'求財' */
  section: string
  /** 原文整段 */
  text: string
}

export interface HuangjinceRule {
  /** 對應 paragraphs 的 key（章名.段序） */
  paragraph: string
  polarity: Polarity | null
}

export interface HuangjinceDataset {
  meta: { title: string; source: string; version: string; license: string; processing: string }
  paragraphs: Record<string, HuangjinceParagraph>
  /** 規則 key（engine 寫死的條件）→ 段落與吉凶 */
  rules: Record<string, HuangjinceRule>
}

const data = dataset as unknown as HuangjinceDataset

export const HUANGJINCE_META = data.meta
export const HUANGJINCE_PARAGRAPHS = data.paragraphs
export const HUANGJINCE_RULES = data.rules

export interface RuleText {
  paragraph: string
  section: string
  text: string
  polarity: Polarity | null
}

/** 規則 key → 原文段落。查無即拋錯（規則寫死，缺了是程式錯）。 */
export function ruleText(key: string): RuleText {
  if (!Object.hasOwn(data.rules, key)) throw new Error(`黃金策規則不存在：${key}`)
  const rule = data.rules[key]
  const para = data.paragraphs[rule.paragraph]
  return { paragraph: rule.paragraph, section: para.section, text: para.text, polarity: rule.polarity }
}
