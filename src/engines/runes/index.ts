import type { CastContext, Engine, Fact, Focus, QuestionInput, Rng } from '@/core/types'
import { RUNES, runeById } from '@/data/runes'

export interface RunesChart {
  spread: 'three'
  runes: { position: 'past' | 'present' | 'future'; runeId: string }[]
}

const POSITIONS = ['past', 'present', 'future'] as const

/** Fisher-Yates：只用 rng，共呼叫 (n - 1) 次。 */
function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export const runes: Engine<QuestionInput, RunesChart> = {
  id: 'runes',
  kind: 'divination',
  version: '1.0.0',
  school: {
    alphabet: 'Elder Futhark 24 符文',
    meanings: '盎格魯-撒克遜符文詩（Dickins 1915）',
    spread: '三符文（過去／現在／未來）',
    reversals: '不採用',
    shuffle: 'Fisher-Yates',
  },

  cast(_input: QuestionInput, ctx: CastContext): RunesChart {
    const drawn = shuffle(RUNES, ctx.rng).slice(0, POSITIONS.length)
    return {
      spread: 'three',
      runes: drawn.map((r, i) => ({ position: POSITIONS[i], runeId: r.id })),
    }
  },

  annotate(chart: RunesChart, focus: Focus): Fact[] {
    return chart.runes.map((r) => {
      const rune = runeById(r.runeId)
      return {
        id: `runes.pos.${r.position}.rune.${r.runeId}`,
        statement: rune.oe.join(' / '),
        source: `Old English Rune Poem·${rune.oeName}（${rune.glyph} ${rune.id}）；Dickins 英譯：${rune.en.join(' ')}`,
        polarity: null,
        topics: [focus.topic],
      }
    })
  },
}
