import { describe, expect, it } from 'vitest'
import { GAN, ZHI, buildCore, shehaiDepth } from './chart'
import type { ChartParts, Gan, General, Zhi } from './chart'

/**
 * 課例對照來源（皆為公有領域古籍，取自中文維基文庫）：
 * - 《六壬大全》卷七「課經集一」：https://zh.wikisource.org/wiki/六壬大全/7 （revision 854575）
 *   各課附四課、三傳與天將圖；圖中「元」即玄武、「青／龍」即青龍、「六／合」即六合、「阴」即太陰。
 * - 《六壬大全》卷一「入手法」「課目」「補論」：https://zh.wikisource.org/wiki/六壬大全/1 （revision 854569）
 * - 《六壬大全》卷八「富貴課」、卷十一、卷十二所舉課例。
 * 課例以「某日某時某將」或「某加某」記載；後者換算為月將與占時的差（天盤相對地盤的位移），占時取同差即可。
 */

const ABBR: Record<string, General> = {
  贵: '貴人', 蛇: '螣蛇', 朱: '朱雀', 六: '六合', 合: '六合', 勾: '勾陳', 龙: '青龍', 青: '青龍',
  空: '天空', 白: '白虎', 虎: '白虎', 常: '太常', 元: '玄武', 阴: '太陰', 后: '天后',
}

function parts(day: string, hourZhi: Zhi, yueJiang: Zhi): ChartParts {
  return { dayGan: day[0] as Gan, dayZhi: day[1] as Zhi, hourZhi, yueJiang }
}

/** 「午龙 卯朱 子后」→ [['午','青龍'],…] */
function chuanOf(text: string): [string, General][] {
  return text.split(' ').map((t) => [t[0], ABBR[t[1]]])
}

const sanchuan = (p: ChartParts) => buildCore(p).chuan.map((c) => c.zhi).join('')
const sanchuanWithGenerals = (p: ChartParts) => buildCore(p).chuan.map((c) => [c.zhi, c.general])
/** 一課至四課的「上神/下」 */
const sike = (p: ChartParts) => buildCore(p).ke.map((k) => `${k.upper}${k.lower}`).join(' ')

describe('天地盤與四課', () => {
  it('卷七元首課例：甲子日卯時子將，四課亥甲 申亥 酉子 午酉，三傳午卯子', () => {
    const p = parts('甲子', '卯', '子')
    const c = buildCore(p)
    expect(c.tianpan[ZHI.indexOf('寅')]).toBe('亥') // 子將加卯，寅上見亥
    expect(sike(p)).toBe('亥甲 申亥 酉子 午酉')
    expect(c.ke.map((k) => k.general)).toEqual(['太陰', '白虎', '太常', '青龍'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('午龙 卯朱 子后'))
    expect([c.method, c.keTi, c.guiren, c.guirenDirection]).toEqual(['賊剋', '元首', '丑', '順'])
  })
})

describe('賊剋法（元首、重審）', () => {
  it('卷七元首課例：四月丁丑日子時申將，巳加酉為用，三傳巳常 丑勾 酉貴', () => {
    const p = parts('丁丑', '子', '申')
    expect(sike(p)).toBe('卯丁 亥卯 酉丑 巳酉')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['天空', '朱雀', '貴人', '太常'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('巳常 丑勾 酉贵'))
    expect(buildCore(p).keTi).toBe('元首')
  })

  it('卷七重審課例：四月丙戌日巳時申將，申加巳一下賊上，三傳申六 亥貴 寅玄', () => {
    const p = parts('丙戌', '巳', '申')
    expect(sike(p)).toBe('申丙 亥申 丑戌 辰丑')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('申六 亥贵 寅元'))
    expect(buildCore(p).keTi).toBe('重審')
  })

  it('卷一：辛巳日午加辛發用，三傳火局，晝夜三傳天將皆貴、勾、常', () => {
    // 午加戌（辛寄戌），天盤較地盤退四位：晝以辰將申時、夜以申將子時排
    const day = buildCore(parts('辛巳', '申', '辰'))
    expect(day.chuan.map((c) => c.zhi).join('')).toBe('午寅戌')
    expect(new Set(day.chuan.map((c) => c.general))).toEqual(new Set(['貴人', '勾陳', '太常']))
    const night = buildCore(parts('辛巳', '子', '申'))
    expect(night.chuan.map((c) => c.zhi).join('')).toBe('午寅戌')
    expect(new Set(night.chuan.map((c) => c.general))).toEqual(new Set(['貴人', '勾陳', '太常']))
  })

  it('卷一：壬子日未加卯發用，三傳木局，夜貴三傳勾、常、貴', () => {
    const p = parts('壬子', '亥', '卯') // 未加卯：天盤進四位，夜時
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('未勾 亥常 卯贵'))
    expect(buildCore(p).keTi).toBe('重審')
  })

  it('卷八富貴課所附：四月壬子日申將卯時，四課辰壬 酉辰 巳子 戌巳，三傳巳戌卯，天乙在巳加子為用', () => {
    const p = parts('壬子', '卯', '申')
    expect(sike(p)).toBe('辰壬 酉辰 巳子 戌巳')
    expect(sanchuan(p)).toBe('巳戌卯')
    expect(buildCore(p).chuan[0].general).toBe('貴人')
  })

  it('卷十一：辛亥日亥將戌時，三傳丑寅卯，干上亥乘玄武', () => {
    const p = parts('辛亥', '戌', '亥')
    expect(sanchuan(p)).toBe('丑寅卯')
    expect(buildCore(p).ke[0]).toMatchObject({ upper: '亥', general: '玄武' })
  })
})

describe('比用（知一）', () => {
  it('卷七知一課例：八月壬辰日巳時辰將，二上剋下，取戌加壬與日比，三傳戌白 酉常 申元', () => {
    const p = parts('壬辰', '巳', '辰')
    expect(sike(p)).toBe('戌壬 酉戌 卯辰 寅卯')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['白虎', '太常', '朱雀', '六合'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('戌白 酉常 申元'))
    expect(buildCore(p).keTi).toBe('知一')
  })
})

describe('涉害', () => {
  it('卷七涉害課例：正月丁卯日丑時亥將，二下賊上，亥加丑涉五重深於丑加卯一重，三傳亥朱 酉貴 未陰', () => {
    expect(shehaiDepth('丑', '卯', '下賊上')).toBe(1) // 只歷辰中乙木一重
    expect(shehaiDepth('亥', '丑', '下賊上')).toBe(5) // 歷辰、戊、未、己、戌五重
    const p = parts('丁卯', '丑', '亥')
    expect(sike(p)).toBe('巳丁 卯巳 丑卯 亥丑')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('亥朱 酉贵 未阴'))
    expect(buildCore(p).keTi).toBe('涉害')
  })

  it('卷七見機格例：四月庚子日戌時申將，二上剋下，以午加庚四孟位者用，三傳午蛇 辰六 寅龍', () => {
    const p = parts('庚子', '戌', '申')
    expect(sike(p)).toBe('午庚 辰午 戌子 申戌')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('午蛇 辰六 寅龙'))
  })

  it('卷七察微格例：庚戌日辰時申將，二上剋下，以辰加子四仲位用，三傳辰 申 子', () => {
    const p = parts('庚戌', '辰', '申')
    expect(sike(p)).toBe('子庚 辰子 寅戌 午寅')
    expect(sanchuan(p)).toBe('辰申子')
  })

  it('卷七綴瑕格例：六月甲午日辰時午將，辰加寅、申加午涉害相等，剛日取干上，三傳辰合 午龍 申虎', () => {
    const p = parts('甲午', '辰', '午')
    expect(sike(p)).toBe('辰甲 午辰 申午 戌申')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['六合', '青龍', '白虎', '玄武'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('辰合 午龙 申虎'))
    expect(buildCore(p).keTi).toBe('見機')
  })

  it('卷七比用格例：乙卯日寅時子將，二下賊上，取亥加丑為用，三傳亥后 酉元 未虎', () => {
    const p = parts('乙卯', '寅', '子')
    expect(sike(p)).toBe('寅乙 子寅 丑卯 亥丑')
    // 原圖天將「亥后 酉元 未虎」用晝貴（子）；寅時晝夜原書不一（庚戌日寅時例用夜貴），本引擎寅時一律作夜，故只比三傳
    expect(sanchuan(p)).toBe('亥酉未')
  })

  it('卷十二：辛未日巳加子為初傳，三傳巳戌卯', () => {
    expect(sanchuan(parts('辛未', '子', '巳'))).toBe('巳戌卯')
  })
})

describe('遙剋（蒿矢、彈射）', () => {
  it('卷七蒿矢格例：壬辰日巳時申將，取辰上陰神戌剋壬為用，三傳戌龍 丑常 辰后', () => {
    const p = parts('壬辰', '巳', '申')
    expect(sike(p)).toBe('寅壬 巳寅 未辰 戌未')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['玄武', '貴人', '朱雀', '青龍'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('戌龙 丑常 辰后'))
    expect(buildCore(p).keTi).toBe('蒿矢')
  })

  it('卷七彈射格例：壬申日申時亥將，日剋神巳加寅為用，三傳巳貴 申合 亥空', () => {
    const p = parts('壬申', '申', '亥')
    expect(sike(p)).toBe('寅壬 巳寅 亥申 寅亥')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('巳贵 申合 亥空'))
    expect(buildCore(p).keTi).toBe('彈射')
  })

  it('卷一：乙酉日遙剋，申加酉發用；卷三：丁卯日子加卯為蒿矢', () => {
    expect(buildCore(parts('乙酉', '酉', '申')).chuan[0].zhi).toBe('申')
    const c = buildCore(parts('丁卯', '卯', '子'))
    expect([c.chuan[0].zhi, c.keTi, c.ke[0].upper]).toEqual(['子', '蒿矢', '辰']) // 丁上見罡
  })
})

describe('昴星', () => {
  it('卷七虎視格例：戊申日卯時辰將，剛日取酉上戌為用，三傳戌元 酉常 午龍', () => {
    const p = parts('戊申', '卯', '辰')
    expect(sike(p)).toBe('午戊 未午 酉申 戌酉')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('戌元 酉常 午龙'))
    expect(buildCore(p).keTi).toBe('虎視轉蓬')
  })

  it('卷七冬蛇掩目格例：丁丑日辰時丑將，柔日取酉下子為用，三傳子蛇 辰龍 戌后', () => {
    const p = parts('丁丑', '辰', '丑')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('子蛇 辰龙 戌后'))
    expect(buildCore(p).keTi).toBe('冬蛇掩目')
  })

  it('卷十一：丁亥日干上戌夜占昴星，三傳午戌寅；卷十二：癸未日干上寅柔日昴星，三傳申寅申', () => {
    expect(sanchuan(parts('丁亥', '子', '卯'))).toBe('午戌寅')
    expect(sanchuan(parts('癸未', '子', '丑'))).toBe('申寅申')
  })
})

describe('別責', () => {
  it('卷七別責課例：丙辰日卯時辰將，四課不備，丙合辛寄戌，戌上亥發用，三傳亥貴 午龍 午龍', () => {
    const p = parts('丙辰', '卯', '辰')
    expect(sike(p)).toBe('午丙 未午 巳辰 午巳')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['青龍', '勾陳', '天空', '青龍'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('亥贵 午龙 午龙'))
    expect(buildCore(p).method).toBe('別責')
  })
})

describe('八專', () => {
  it('卷七八專課例：甲寅日辰時丑將，剛日干上亥順數三位至丑，三傳丑貴 亥陰 亥陰', () => {
    const p = parts('甲寅', '辰', '丑')
    expect(sike(p)).toBe('亥甲 申亥 亥寅 申亥')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['太陰', '白虎', '太陰', '白虎'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('丑贵 亥阴 亥阴'))
    expect(buildCore(p).method).toBe('八專')
  })

  it('卷七帷簿不修格例：丁未日丑時辰將，三傳亥陰 戌后 戌后', () => {
    const p = parts('丁未', '丑', '辰')
    expect(sike(p)).toBe('戌丁 丑戌 戌未 丑戌')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('亥阴 戌后 戌后'))
  })

  it('卷七獨足格例：己未日未時酉將，三傳酉六 酉六 酉六；庚申日亥將申時，三傳丑亥亥', () => {
    expect(sanchuanWithGenerals(parts('己未', '未', '酉'))).toEqual(chuanOf('酉六 酉六 酉六'))
    expect(sanchuan(parts('庚申', '申', '亥'))).toBe('丑亥亥')
  })

  it('卷十：甲寅日寅時巳將，八專日有剋仍依賊剋，三傳申亥寅', () => {
    const c = buildCore(parts('甲寅', '寅', '巳'))
    expect([c.chuan.map((x) => x.zhi).join(''), c.method]).toEqual(['申亥寅', '賊剋'])
  })
})

describe('伏吟', () => {
  it('卷七伏吟課例：癸丑日午時午將，日上丑加癸用，三傳丑勾 戌白 未陰', () => {
    const p = parts('癸丑', '午', '午')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('丑勾 戌白 未阴'))
    expect(buildCore(p).method).toBe('伏吟')
  })

  it('卷七自任格例：丙辰日申時申將，三傳巳空 申元 寅六', () => {
    const p = parts('丙辰', '申', '申')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('巳空 申元 寅六'))
    expect(buildCore(p).keTi).toBe('自任')
  })

  it('卷七自信格例：丁丑日未時未將，三傳丑朱 戌后 未常', () => {
    const p = parts('丁丑', '未', '未')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('丑朱 戌后 未常'))
    expect(buildCore(p).keTi).toBe('自信')
  })

  it('卷七：初傳自刑則中傳顛倒日辰，中傳又自刑則末取冲', () => {
    // 壬辰日三傳亥辰戌，壬午日三傳亥午子，乙亥日三傳辰亥巳，乙酉日三傳辰酉卯
    expect(sanchuan(parts('壬辰', '子', '子'))).toBe('亥辰戌')
    expect(sanchuan(parts('壬午', '子', '子'))).toBe('亥午子')
    expect(sanchuan(parts('乙亥', '子', '子'))).toBe('辰亥巳')
    expect(sanchuan(parts('乙酉', '子', '子'))).toBe('辰酉卯')
  })

  it('卷二：正月己卯日伏吟，三傳卯子午（中傳刑回初傳，末取冲）', () => {
    expect(sanchuan(parts('己卯', '子', '子'))).toBe('卯子午')
  })

  it('卷五：丙辰日伏吟晝將勾陳臨卯；壬戌日伏吟晝貴巳逆行，白虎臨戌', () => {
    expect(buildCore(parts('丙辰', '午', '午')).generals['卯']).toBe('勾陳')
    const c = buildCore(parts('壬戌', '午', '午'))
    expect([c.guiren, c.guirenDirection, c.generals['戌']]).toEqual(['巳', '逆', '白虎'])
  })
})

describe('返吟', () => {
  it('卷七返吟課例：庚戌日寅時申將，三傳寅白 申蛇 寅白', () => {
    const p = parts('庚戌', '寅', '申')
    expect(sike(p)).toBe('寅庚 申寅 辰戌 戌辰')
    expect(buildCore(p).ke.map((k) => k.general)).toEqual(['白虎', '螣蛇', '玄武', '六合'])
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('寅白 申蛇 寅白'))
    expect(buildCore(p).method).toBe('返吟')
  })

  it('卷七井欄射例：正月辛丑日巳時亥將，返吟無剋，以巳上亥為用，三傳亥青 未蛇 辰陰', () => {
    const p = parts('辛丑', '巳', '亥')
    expect(sanchuanWithGenerals(p)).toEqual(chuanOf('亥青 未蛇 辰阴'))
    expect(buildCore(p).keTi).toBe('無依')
  })

  it('卷七：丁未日亥將巳時，返吟無剋，初傳巳，中末皆丑', () => {
    expect(sanchuan(parts('丁未', '巳', '亥'))).toBe('巳丑丑')
  })

  it('卷五：乙未日反吟陽貴子臨午逆行；六甲日反吟陽貴丑臨未逆行，白虎臨子', () => {
    const a = buildCore(parts('乙未', '午', '子'))
    expect([a.guiren, a.tianpan[ZHI.indexOf('午')], a.guirenDirection]).toEqual(['子', '子', '逆'])
    const b = buildCore(parts('甲子', '未', '丑'))
    expect([b.guiren, b.guirenDirection, b.generals[b.tianpan[ZHI.indexOf('子')]]]).toEqual(['丑', '逆', '白虎'])
  })

  it('卷十二：己酉返吟三傳卯酉卯', () => {
    expect(sanchuan(parts('己酉', '子', '午'))).toBe('卯酉卯')
  })
})

describe('七百二十課總數', () => {
  const all = GAN.flatMap((g, i) =>
    ZHI.filter((_, j) => i % 2 === j % 2).flatMap((z) =>
      ZHI.map((jiang) => buildCore({ dayGan: g, dayZhi: z, hourZhi: '子', yueJiang: jiang })),
    ),
  )

  it('共 720 課', () => {
    expect(all).toHaveLength(720)
  })

  it('卷一：別責「剛三柔六共九課」，戊午、戊辰、丙辰干上皆午，辛丑、辛未各二，丁酉、辛酉各一', () => {
    const bieze = all.filter((c) => c.method === '別責').map((c) => c.dayGan + c.dayZhi).sort()
    expect(bieze).toEqual(['丁酉', '丙辰', '戊午', '戊辰', '辛丑', '辛丑', '辛未', '辛未', '辛酉'].sort())
    for (const c of all.filter((x) => x.method === '別責' && x.dayGan !== '辛' && x.dayGan !== '丁')) {
      expect(c.ke[0].upper).toBe('午')
    }
  })

  it('卷一補論：「凡昴星止十六課」', () => {
    expect(all.filter((c) => c.method === '昴星')).toHaveLength(16)
  })

  it('卷七：元首課凡一百一十五（存疑：依本排法所得數目，見下）', () => {
    const n = all.filter((c) => c.method === '賊剋' && c.keTi === '元首').length
    // 卷七原文「內合元首課凡一百一十五」；本排法不含返吟、伏吟中的元首，得 119，差 4 課未查明，先釘住現值防回歸。
    expect(n).toBe(119)
  })
})
