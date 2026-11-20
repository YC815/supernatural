/**
 * Ogham 20 個基本字母（aicmi 1–4）與 Bríatharogam Morainn mic Moín（Morann 的「詞歐甘」隱喻）。
 * 出處：George Calder 編譯，Auraicept na n-Éces: The Scholars' Primer（Edinburgh, 1917），
 *   Book of Ballymote 所載 Ogam tract，古愛爾蘭語原文與 Calder 英譯（Calder 譯注 p.277–285）。
 *   掃描：https://archive.org/details/auraicept00calduoft ；對照 CELT https://celt.ucc.ie/published/G502003/index.html
 * 版本：Calder 1917（Ballymote 本）。字母順序與拼法依 Calder 本；Forfeda（補充字母）不收。
 * 授權：公有領域（1917 年出版）。未使用 McManus 1988 的現代譯文（仍在版權內）。
 * 樹名（tree）採 Calder 譯注給出者；Calder 在 tinne 條無樹名，故為 null（不自行補「冬青」等流派說法）。
 * 其中 trian（tinne）Calder 只標「another thing the meaning of that to-day」，故 enGloss 如實標示無英譯。
 */
export interface OghamEntry {
  /** 字母名（小寫，Fact id 的鍵） */
  id: string
  /** 歐甘字母 */
  glyph: string
  /** 對應拉丁字母 */
  letter: string
  /** Morann 隱喻原文（古愛爾蘭語，Ballymote 本） */
  kenning: string
  /** Calder 英譯 */
  enGloss: string
  /** Calder 譯注所指樹／植物；無則 null */
  tree: string | null
}

export const OGHAM_META = {
  title: 'Briatharogam Morainn mic Moín',
  source: "George Calder, Auraicept na n-Éces (1917); https://archive.org/details/auraicept00calduoft",
  license: '公有領域',
} as const

export const OGHAM: readonly OghamEntry[] = [
  { id: 'beithe', glyph: 'ᚁ', letter: 'B', kenning: 'Feocus foltchain', enGloss: 'faded trunk and fair hair', tree: 'birch' },
  { id: 'luis', glyph: 'ᚂ', letter: 'L', kenning: 'Lí súla', enGloss: 'delight of eye', tree: 'quicken tree' },
  { id: 'fern', glyph: 'ᚃ', letter: 'F', kenning: 'Airenach fían', enGloss: 'shield of warrior-bands', tree: 'alder' },
  { id: 'sail', glyph: 'ᚄ', letter: 'S', kenning: 'Lí n-ambi', enGloss: 'hue of the lifeless', tree: 'willow' },
  { id: 'nin', glyph: 'ᚅ', letter: 'N', kenning: 'Cosdad sída', enGloss: 'checking of peace', tree: 'ash' },
  { id: 'uath', glyph: 'ᚆ', letter: 'H', kenning: 'Conal cúan', enGloss: 'pack of wolves', tree: 'thorn' },
  { id: 'dair', glyph: 'ᚇ', letter: 'D', kenning: 'Ardam dossaibh', enGloss: 'highest of bushes', tree: 'oak' },
  { id: 'tinne', glyph: 'ᚈ', letter: 'T', kenning: 'Trían', enGloss: 'trian (Calder gives no English gloss)', tree: null },
  { id: 'coll', glyph: 'ᚉ', letter: 'C', kenning: 'Caíniu fedaib', enGloss: 'fairest of trees', tree: 'hazel' },
  { id: 'cert', glyph: 'ᚊ', letter: 'Q', kenning: 'Clithar mbaiscaill', enGloss: 'shelter of a hind', tree: 'apple tree' },
  { id: 'muin', glyph: 'ᚋ', letter: 'M', kenning: 'Tresim fedma', enGloss: 'strongest of effort', tree: 'vine' },
  { id: 'gort', glyph: 'ᚌ', letter: 'G', kenning: 'Millsiu feraib', enGloss: 'sweeter than grasses', tree: 'ivy' },
  { id: 'getal', glyph: 'ᚍ', letter: 'NG', kenning: 'Luth legha', enGloss: "a physician's strength", tree: 'broom' },
  { id: 'straif', glyph: 'ᚎ', letter: 'ST', kenning: 'Tresim ruamna', enGloss: 'strongest of red', tree: 'sloe' },
  { id: 'ruis', glyph: 'ᚏ', letter: 'R', kenning: 'Tinnem ruccae', enGloss: 'intensest of blushes', tree: 'elderberry' },
  { id: 'ailm', glyph: 'ᚐ', letter: 'A', kenning: 'Ardam iachtadh', enGloss: 'loudest of groanings', tree: 'fir' },
  { id: 'onn', glyph: 'ᚑ', letter: 'O', kenning: 'Congnaid echraide', enGloss: 'helper of horses', tree: 'furze' },
  { id: 'ur', glyph: 'ᚒ', letter: 'U', kenning: 'Uaraib adbaib', enGloss: 'in cold dwellings', tree: 'heath' },
  { id: 'edad', glyph: 'ᚓ', letter: 'E', kenning: 'Ergnaid fid', enGloss: 'distinguished wood', tree: 'aspen' },
  { id: 'idad', glyph: 'ᚔ', letter: 'I', kenning: 'Siniu fedaib', enGloss: 'oldest of woods', tree: 'yew' },
]

const byId = new Map(OGHAM.map((o) => [o.id, o]))

export function oghamById(id: string): OghamEntry {
  const o = byId.get(id)
  if (!o) throw new Error(`未知的歐甘字母 id：${id}`)
  return o
}
