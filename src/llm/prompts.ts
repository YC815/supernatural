import type { Fact, QuestionInput, Reading } from '@/core/types'
import type { Stage0, Stage1, Stage2 } from './schemas'

export type SafetyFlag = Stage0['safetyFlag']

export interface PromptPair {
  system: string
  user: string
}

const CORE_RULES = [
  '你只能根據下方提供的 facts 與盤面作答。',
  '不得自行排盤、選卦、抽牌，也不得補上 facts 之外的斷語。',
  '每個論點都必須附上 factId；factId 只能取自提供的 facts，不得自創。',
]

/** 給使用者看的文字一律像朋友聊天：白話、短句、直接。 */
const TONE_RULES = [
  '【口吻】寫給使用者看的每一句話，都要像懂這行的好朋友在跟他聊天：',
  '- 用台灣日常口語的繁體中文，用「你」稱呼對方，短句，一句講一件事。',
  '- 不要文言、不要術語堆疊；非用術語不可時，順手用一句白話解釋（例：「變爻，就是這件事正在轉變的地方」）。',
  '- 先講結論，再講為什麼；好消息、壞消息都直說，不要打官腔、不要模稜兩可的套話。',
  '- 不要說教、不要罐頭祝福語（例如「祝你一切順利」），也不要嚇人。',
  '- 口吻輕鬆，但不能為了好聽而改變 facts 的意思。',
]

const SAFETY_NOTES: Record<SafetyFlag, string | null> = {
  none: null,
  health:
    '此問題涉及健康。回答必須明確提醒：本結果不取代醫療專業意見，請諮詢合格醫師。',
  legal:
    '此問題涉及法律。回答必須明確提醒：本結果不取代律師等專業意見，請諮詢合格專業人士。',
  'self-harm':
    '此問題涉及自傷風險。回答必須先給求助資訊（請立即聯絡當地緊急服務或自殺防治專線，例如台灣 1925 安心專線、緊急電話 119），再談其他內容；並提醒本結果不取代專業協助。',
}

export function safetyNote(flag: SafetyFlag): string {
  const note = SAFETY_NOTES[flag]
  return note ? `\n\n【安全提醒】${note}` : ''
}

export function formatFacts(facts: Fact[]): string {
  return facts.map((f) => `${f.id}｜${f.source}｜${f.statement}`).join('\n')
}

function formatChart(reading: Reading): string {
  return JSON.stringify(
    { engine: reading.engine, school: reading.school, chart: reading.chart },
    null,
    2,
  )
}

function formatQuestion(q: QuestionInput): string {
  return `問題：${q.text}\n主題：${q.topic}\n時間範圍：${q.timeframe}`
}

function formatAllFacts(readings: Reading[]): string {
  return readings
    .map((r) => `### ${r.engine}\n${formatFacts(r.facts)}`)
    .join('\n\n')
}

/** 階段 0：問題理解 */
export function stage0Prompt(text: string): PromptPair {
  return {
    system: [
      '你是占卜系統的問題理解模組。',
      '任務：歸類問題主題、抽出時間範圍、整理成一句清楚的問題，並標記安全旗標。',
      '時間範圍只能是「三個月」「今年」「不限」之一；問題沒提就填「不限」。',
      'safetyFlag：涉及健康填 health、法律填 legal、自傷或自殺念頭填 self-harm，否則填 none。',
      '不得回答問題本身，也不得占卜。',
    ].join('\n'),
    user: text,
  }
}

/** 階段 1：逐套解讀（單一術數） */
export function stage1Prompt(
  question: QuestionInput,
  reading: Reading,
  safetyFlag: SafetyFlag = 'none',
): PromptPair {
  return {
    system:
      [
        `你是 ${reading.engine} 術數的解讀者，把傳統斷語翻成回答使用者問題的白話。`,
        ...CORE_RULES,
        '只解讀這一套術數，不要參考或推測其他術數的結果。',
        '輸出 verdict（一句話結論，像朋友直接告訴你答案）與 points（每點附 factIds，至少一個）。',
        ...TONE_RULES,
      ].join('\n') + safetyNote(safetyFlag),
    user: [
      formatQuestion(question),
      `## 盤面\n${formatChart(reading)}`,
      `## facts（id｜source｜statement）\n${formatFacts(reading.facts)}`,
    ].join('\n\n'),
  }
}

/** 階段 2：總整合 */
export function stage2Prompt(
  question: QuestionInput,
  readings: Reading[],
  stage1Results: Record<string, Stage1>,
  safetyFlag: SafetyFlag = 'none',
): PromptPair {
  return {
    system:
      [
        '你是多套術數的整合者，要找出共識與矛盾，給出最終回答與建議。',
        ...CORE_RULES,
        '必須先逐套列出各自結論（例如「八字說 A、塔羅說 B」），再做綜合。',
        '矛盾必須攤開寫進 conflicts，列出各方立場，不得抹平或強行調和。',
        '每個引用都要標明 engine 與 factIds，且 factId 必須屬於該 engine 的 facts。',
        '輸出 consensus、conflicts、answer、advice 四個欄位。',
        'answer 是使用者最先讀到的：開頭一句就直接回答他的問題，再補兩三句原因。',
        'advice 要具體可做（做什麼、什麼時候、注意什麼），不要空泛的心靈雞湯。',
        'conflicts 用「易經覺得…，但塔羅覺得…」這種聊天方式講，各方都講清楚，不替誰圓場。',
        ...TONE_RULES,
      ].join('\n') + safetyNote(safetyFlag),
    user: [
      formatQuestion(question),
      `## 各套盤面\n${readings.map(formatChart).join('\n')}`,
      `## 各套 facts（id｜source｜statement）\n${formatAllFacts(readings)}`,
      `## 各套逐套解讀結果\n${JSON.stringify(stage1Results, null, 2)}`,
    ].join('\n\n'),
  }
}

/** 階段 3：追問（system prompt；對話歷史走 messages） */
export function stage3System(
  question: QuestionInput,
  readings: Reading[],
  integration: Stage2,
  safetyFlag: SafetyFlag = 'none',
): string {
  return (
    [
      '你是占卜結果的追問對談者。根據同一批結果繼續回答使用者的追問。',
      ...CORE_RULES,
      '不得重新起卦或抽牌；追問若需要新的盤，請告知使用者重新提問。',
      '引用時註明 engine 與 factId；矛盾要如實呈現，不得抹平。',
      ...TONE_RULES,
      '',
      formatQuestion(question),
      `## 各套 facts（id｜source｜statement）\n${formatAllFacts(readings)}`,
      `## 先前的整合結果\n${JSON.stringify(integration, null, 2)}`,
    ].join('\n') + safetyNote(safetyFlag)
  )
}

/** 重試時回饋給模型的訊息。 */
export function retryFeedback(badIds: string[]): string {
  return `你引用了不存在或不屬於所標 engine 的 factId：${badIds.join('、')}。請重寫整份輸出，只能使用提供的 facts 內的 id。`
}
