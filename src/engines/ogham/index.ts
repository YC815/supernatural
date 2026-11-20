import type { CastContext, Engine, Fact, Focus, QuestionInput, Rng } from '@/core/types'
import { OGHAM, oghamById } from '@/data/ogham'

export interface OghamChart {
  spread: 'three'
  fews: { position: 'past' | 'present' | 'future'; fidId: string }[]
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

export const ogham: Engine<QuestionInput, OghamChart> = {
  id: 'ogham',
  kind: 'divination',
  version: '1.0.0',
  school: {
    alphabet: 'Ogham 20 基本字母（不含 forfeda）',
    meanings: 'Bríatharogam Morainn mic Moín（Calder 1917，Ballymote 本）',
    spread: '三枝（過去／現在／未來）',
    reversals: '不採用',
    shuffle: 'Fisher-Yates',
  },

  cast(_input: QuestionInput, ctx: CastContext): OghamChart {
    const drawn = shuffle(OGHAM, ctx.rng).slice(0, POSITIONS.length)
    return {
      spread: 'three',
      fews: drawn.map((o, i) => ({ position: POSITIONS[i], fidId: o.id })),
    }
  },

  annotate(chart: OghamChart, focus: Focus): Fact[] {
    return chart.fews.map((f) => {
      const o = oghamById(f.fidId)
      return {
        id: `ogham.pos.${f.position}.fid.${f.fidId}`,
        statement: o.kenning,
        source: `Bríatharogam Morainn mic Moín·${o.id}（${o.glyph} ${o.letter}）；Calder 英譯：${o.enGloss}`,
        polarity: null,
        topics: [focus.topic],
      }
    })
  },
}
