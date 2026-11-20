import { describe, expect, it } from 'vitest'
import { ichingReading, question, tarotReading } from './fixtures.test-util'
import { natalIntegrationPrompt, natalStage1Prompt, stage0Prompt, stage1Prompt, stage2Prompt, stage3System } from './prompts'

const readings = [ichingReading, tarotReading]
const allIds = readings.flatMap((r) => r.facts.map((f) => f.id))
const stage2Out = { consensus: [], conflicts: [], answer: [], advice: [] }

describe('prompts', () => {
  it('階段 1：約束字句、全部 fact id 與「id｜source｜statement」格式', () => {
    const { system, user } = stage1Prompt(question, ichingReading)
    expect(system).toContain('只能根據下方提供的 facts')
    expect(system).toContain('不得自行排盤、選卦、抽牌')
    expect(system).toContain('factId')
    for (const f of ichingReading.facts) {
      expect(user).toContain(`${f.id}｜${f.source}｜${f.statement}`)
    }
  })
  it('階段 2：先逐套列出結論、矛盾攤開，所有 fact id 都出現', () => {
    const { system, user } = stage2Prompt(question, readings, {})
    expect(system).toContain('逐套列出各自結論')
    expect(system).toContain('不得抹平')
    for (const id of allIds) expect(user).toContain(id)
  })
  it('階段 3：帶入約束與所有 fact id', () => {
    const system = stage3System(question, readings, stage2Out)
    expect(system).toContain('不得重新起卦')
    for (const id of allIds) expect(system).toContain(id)
  })
  it('safetyFlag 非 none 才加提醒；self-harm 先給求助資訊', () => {
    expect(stage1Prompt(question, ichingReading).system).not.toContain('安全提醒')
    expect(stage1Prompt(question, ichingReading, 'health').system).toContain('不取代醫療')
    expect(stage2Prompt(question, readings, {}, 'legal').system).toContain('不取代律師')
    expect(stage3System(question, readings, stage2Out, 'self-harm')).toContain('先給求助資訊')
  })
  it('階段 1–3 都帶朋友聊天口吻規則', () => {
    expect(stage1Prompt(question, ichingReading).system).toContain('【口吻】')
    expect(stage2Prompt(question, readings, {}).system).toContain('【口吻】')
    expect(stage3System(question, readings, stage2Out)).toContain('【口吻】')
  })
  it('看人：明說不是問事、帶口吻規則、不帶問題', () => {
    const one = natalStage1Prompt(ichingReading)
    expect(one.system).toContain('這是看人，不是問事')
    expect(one.system).toContain('【口吻】')
    expect(one.user).not.toContain('問題：')
    for (const f of ichingReading.facts) expect(one.user).toContain(f.id)
    const all = natalIntegrationPrompt(readings, {})
    expect(all.system).toContain('不得抹平')
    expect(all.system).toContain('個性')
    for (const id of allIds) expect(all.user).toContain(id)
  })
  it('口吻規則禁止在句子裡放出處與術語', () => {
    expect(stage1Prompt(question, ichingReading).system).toContain('不要出現書名')
  })
  it('階段 0：說明安全旗標與不得占卜', () => {
    const { system } = stage0Prompt('x')
    expect(system).toContain('self-harm')
    expect(system).toContain('不得回答問題本身')
  })
})
