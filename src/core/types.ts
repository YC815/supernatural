/** 全專案共用型別。規格見 docs/design.md「Engine 介面」。 */

export type EngineId =
  | 'iching'
  | 'meihua'
  | 'tarot'
  | 'qian'
  | 'horary'
  | 'bazi'
  | 'ziwei'
  | 'natal'
  | 'numerology'
  | 'name'
  | 'liuyao'
  | 'xiaoliuren'
  | 'daliuren'
  | 'qimen'
  | 'lingqi'
  | 'lenormand'
  | 'runes'
  | 'ogham'
  | 'geomancy'
  | 'cezi'
  | 'chenggu'
  | 'shengxiao'
  | 'huangli'
  | 'jiuxing'
  | 'tzolkin'
  | 'xiu'
  | 'celtictree'
  | 'heluo'
  | 'humandesign'
  | 'jyotish'
  | 'chaldean'

export type EngineKind = 'natal' | 'divination'

export type Topic = '感情' | '事業' | '財運' | '健康' | '學業' | '其他'

export type Timeframe = '三個月' | '今年' | '不限'

export type Polarity = '吉' | '凶' | '平'

export type Gender = 'male' | 'female'

/** 傳統斷語。LLM 只能引用這些，不得自行編造。 */
export interface Fact {
  /** 全域唯一，例：'iching.hex.乾.yao.2' */
  id: string
  /** 原典或傳統斷語原文 */
  statement: string
  /** 出處，例：'周易·乾卦·九二' */
  source: string
  polarity: Polarity | null
  topics: Topic[]
}

/** 本次占卜關注的焦點，決定 annotate 要取哪些斷語。 */
export interface Focus {
  topic: Topic
  timeframe: Timeframe
}

/** 可重現的亂數來源，回傳 [0, 1)。 */
export type Rng = () => number

export interface CastContext {
  rng: Rng
  now: Date
}

export interface Engine<I, C> {
  id: EngineId
  kind: EngineKind
  /** 引擎實作版本，排盤邏輯改動就要升版 */
  version: string
  /** 流派設定：宮制、晚子時、逆位採用與否… */
  school: Record<string, string>
  /** 純排盤：不碰網路、LLM、資料庫 */
  cast(input: I, ctx: CastContext): C
  /** 依寫死的規則查表，標上傳統斷語 */
  annotate(chart: C, focus: Focus): Fact[]
}

/** 每次排盤存一筆，憑 seed 與 version 可完整重現。 */
export interface Reading<I = unknown, C = unknown> {
  engine: EngineId
  version: string
  school: Record<string, string>
  input: I
  seed: string
  castAt: string
  chart: C
  facts: Fact[]
}

/** 看人：個人檔案的出生資料，進 engine 前已正規化。 */
export interface BirthInput {
  /** 出生瞬間（UTC ISO 字串） */
  instant: string
  /** 當地民用時間，已扣除夏令時，'YYYY-MM-DDTHH:mm' */
  localCivil: string
  /** 真太陽時，'YYYY-MM-DDTHH:mm' */
  trueSolar: string
  /** false 表示時辰不詳 */
  timeKnown: boolean
  latitude: number
  longitude: number
  timezone: string
  gender: Gender
  /** 姓名（算姓名學用）；沒填就不要出現這個 key，避免既有命盤被判定過期 */
  fullName?: string
}

/** 看事：一次提問。 */
export interface QuestionInput {
  text: string
  topic: Topic
  timeframe: Timeframe
  /** 提問瞬間（UTC ISO 字串） */
  askedAt: string
  latitude: number
  longitude: number
  timezone: string
}
