import { describe, expect, it } from 'vitest'
import { HEXAGRAMS, HEXAGRAM_META, TRIGRAMS, hexagramByName, hexagramByNumber } from './index'
import type { Hexagram, TrigramName, YinYang } from './index'

// 文王卦序、卦象（上下卦）對照：中文維基百科「六十四卦」、周易通行卦序表。
const bits = (h: Hexagram) => h.lines.join('')
const POS_CHAR = ['初', '二', '三', '四', '五', '上']

describe('結構', () => {
  it('共 64 卦，number 為 1..64 連續', () => {
    expect(HEXAGRAMS).toHaveLength(64)
    expect(HEXAGRAMS.map((h) => h.number)).toEqual(Array.from({ length: 64 }, (_, i) => i + 1))
  })

  it('卦名唯一、lines 的 64 種組合唯一', () => {
    expect(new Set(HEXAGRAMS.map((h) => h.name)).size).toBe(64)
    expect(new Set(HEXAGRAMS.map(bits)).size).toBe(64)
  })

  it('meta 欄位齊全', () => {
    for (const k of ['title', 'source', 'version', 'license', 'processing'] as const) {
      expect(HEXAGRAM_META[k].length).toBeGreaterThan(0)
    }
  })

  it('symbol 碼位 = U+4DC0 + number - 1', () => {
    for (const h of HEXAGRAMS) {
      expect(h.symbol.codePointAt(0)).toBe(0x4dc0 + h.number - 1)
      expect([...h.symbol]).toHaveLength(1)
    }
  })

  it('lower / upper 與 lines 經 TRIGRAMS 對得上', () => {
    const find = (tri: readonly YinYang[]): TrigramName =>
      (Object.keys(TRIGRAMS) as TrigramName[]).find((k) => TRIGRAMS[k].join('') === tri.join(''))!
    for (const h of HEXAGRAMS) {
      expect(h.lower).toBe(find(h.lines.slice(0, 3)))
      expect(h.upper).toBe(find(h.lines.slice(3)))
    }
  })
})

describe('卦名與卦辭（坎）', () => {
  it('第 29 卦 name 為「坎」，judgment 保留來源的「習坎」', () => {
    const h = hexagramByNumber(29)
    expect(h.name).toBe('坎')
    expect(h.judgment.startsWith('習坎')).toBe(true)
  })
})

describe('爻辭', () => {
  it('每卦 6 爻，爻題的九／六與 lines 一致，爻位字與 position 一致', () => {
    for (const h of HEXAGRAMS) {
      expect(h.yao).toHaveLength(6)
      h.yao.forEach((y, i) => {
        expect(y.position).toBe(i + 1)
        const yy = h.lines[i] === 1 ? '九' : '六'
        // 初、上：位在前（初九、上六）；二至五：位在後（九二、六五）
        const expected = i === 0 || i === 5 ? POS_CHAR[i] + yy : yy + POS_CHAR[i]
        expect(y.label, `${h.name} 第${i + 1}爻`).toBe(expected)
      })
    }
  })

  it('text、judgment 非空，不含爻題、wiki 標記、換行、空白', () => {
    const bad = /[\s\n{}[\]<>|*#'=]|-\{|\}-/
    for (const h of HEXAGRAMS) {
      expect(h.judgment.length).toBeGreaterThan(0)
      expect(h.judgment, h.name).not.toMatch(bad)
      for (const y of h.yao) {
        expect(y.text.length).toBeGreaterThan(0)
        expect(y.text, `${h.name}${y.label}`).not.toMatch(bad)
        expect(y.text.startsWith(y.label)).toBe(false)
        expect(y.text).not.toContain('：')
      }
    }
  })

  it('只有乾有用九、坤有用六', () => {
    for (const h of HEXAGRAMS) {
      if (h.name === '乾') expect(h.yong?.label).toBe('用九')
      else if (h.name === '坤') expect(h.yong?.label).toBe('用六')
      else expect(h.yong).toBeUndefined()
      if (h.yong) {
        expect(h.yong.text.length).toBeGreaterThan(0)
        expect(h.yong.text).not.toMatch(/[\s{}[\]<>|]/)
      }
    }
  })
})

describe('文王卦序', () => {
  it('第 2k 卦是第 2k-1 卦的覆卦；顛倒後不變者為錯卦', () => {
    for (let k = 1; k <= 32; k++) {
      const a = hexagramByNumber(2 * k - 1)
      const b = hexagramByNumber(2 * k)
      const reversed = [...a.lines].reverse()
      const flipped = a.lines.map((v) => 1 - v)
      const palindrome = reversed.join('') === a.lines.join('')
      expect(bits(b), `${a.name} -> ${b.name}`).toBe((palindrome ? flipped : reversed).join(''))
    }
  })

  it('抽查卦序與卦象', () => {
    expect(bits(hexagramByNumber(1))).toBe('111111')
    expect(hexagramByNumber(1).name).toBe('乾')
    expect(bits(hexagramByNumber(2))).toBe('000000')
    expect(hexagramByNumber(2).name).toBe('坤')
    const tun = hexagramByNumber(3)
    expect([tun.name, tun.lower, tun.upper]).toEqual(['屯', '震', '坎'])
    const tai = hexagramByNumber(11)
    expect([tai.name, tai.lower, tai.upper]).toEqual(['泰', '乾', '坤'])
    const pi = hexagramByNumber(12)
    expect([pi.name, pi.lower, pi.upper]).toEqual(['否', '坤', '乾'])
    const jiji = hexagramByNumber(63)
    expect([jiji.name, jiji.lower, jiji.upper]).toEqual(['既濟', '離', '坎'])
    const weiji = hexagramByNumber(64)
    expect([weiji.name, weiji.lower, weiji.upper]).toEqual(['未濟', '坎', '離'])
  })
})

/**
 * 原文抽查。期望值取自第二來源：中文維基百科（zh.wikipedia.org）各卦條目的「卦辭」「爻辭」段，
 * 2026-11-20 以 action=raw 取得，各條 revision：乾 95284341、坤 87808508、泰 87289323、
 * 既濟 87811955、否 87289324、同人 87766098、艮 89975636、未濟 93744506。
 * （ctext.org 需通過機器人檢查／API 金鑰，無法自動取得，故改用此來源。）
 * 第一來源（中文維基文庫）與第二來源有用字差異（无/無、于/於、羣/群、後/后），
 * 比對時忽略標點，並把這四組異體字先各自正規化。
 */
const SECOND_SOURCE = [
  { name: '乾', part: 'yao', position: 3, text: '君子終日乾乾夕惕若厲無咎' },
  { name: '乾', part: 'yong', position: 0, text: '見群龍無首吉' },
  { name: '坤', part: 'judgment', position: 0, text: '元亨利牝馬之貞君子有攸往先迷后得主利西南得朋東北喪朋安貞吉' },
  { name: '泰', part: 'yao', position: 3, text: '無平不陂無往不復艱貞無咎勿恤其孚於食有福' },
  { name: '既濟', part: 'judgment', position: 0, text: '亨小利貞初吉終亂' },
  { name: '既濟', part: 'yao', position: 5, text: '東鄰殺牛不如西鄰之禴祭實受其福' },
  { name: '否', part: 'judgment', position: 0, text: '否之匪人不利君子貞大往小來' },
  { name: '同人', part: 'yao', position: 1, text: '同人於門無咎' },
  { name: '艮', part: 'judgment', position: 0, text: '艮其背不獲其身行其庭不見其人無咎' },
  { name: '未濟', part: 'yao', position: 4, text: '貞吉悔亡震用伐鬼方三年有賞於大國' },
] as const

const VARIANTS: Record<string, string> = { 无: '無', 于: '於', 羣: '群', 後: '后' }
const norm = (s: string) =>
  [...s.replace(/[，。；：、！？﹔「」『』\s]/g, '')].map((c) => VARIANTS[c] ?? c).join('')

describe('原文抽查（對照第二來源）', () => {
  it.each(SECOND_SOURCE)('$name $part $position', ({ name, part, position, text }) => {
    const h = hexagramByName(name)
    const actual =
      part === 'judgment' ? h.judgment : part === 'yong' ? h.yong!.text : h.yao[position - 1].text
    expect(norm(actual)).toBe(norm(text))
  })
})
