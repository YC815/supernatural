/**
 * Tzolk'in 二十日名（Day Sign）與十三調性（Tone）資料。
 * 出處：日名順序與尤卡坦馬雅語日名取自 Diego de Landa《Relación de las cosas de Yucatán》(約 1566) 日名表，
 *   十三個數詞為尤卡坦馬雅語數詞；皆為事實資料。
 * 版本：2026-11-20 整理。
 * 授權：日名與數詞為歷史事實資料、無版權。`gloss`（詞義）為通行譯法，各家略異。
 * `meaning` 與 `TONE_MEANINGS`：現代通行的日名性格與十三階段說法（非古典原典斷語），
 *   由 llm 以白話一次產生、存檔，執行時不即時產生；未經人工校訂。translator 標在每筆資料上。
 */

export interface DaySign {
  /** 0-based，Imix=0 … Ajaw=19，與 Tzolk'in 日名循環順序一致 */
  index: number
  /** 英文轉寫 id（小寫 ASCII，供 Fact.id 用） */
  id: string
  /** 尤卡坦馬雅語日名 */
  name: string
  zh: string
  /** 詞義（通行譯法） */
  gloss: string
  /** 現代通行的性格意涵（白話） */
  meaning: string
  translator: 'llm'
}

export const DAY_SIGNS: readonly DaySign[] = [
  { index: 0, id: 'imix', name: 'Imix', zh: '伊米斯', gloss: '睡蓮、鱷魚（大地之母）', meaning: '像原初的水域：有滋養人的本能，感受力強，也容易被情緒淹沒。適合從事照顧、孕育、創造起點的事。', translator: 'llm' },
  { index: 1, id: 'ik', name: "Ik'", zh: '伊克', gloss: '風、氣息', meaning: '像風，思路活躍、愛溝通、不愛被綁住。長處是靈感與表達，要留意心思飄忽、難以長久專注。', translator: 'llm' },
  { index: 2, id: 'akbal', name: "Ak'bal", zh: '阿克巴', gloss: '黑夜、暗室', meaning: '內在世界豐富，擅長在安靜處思考與做夢，直覺深。需要獨處時間，也容易把心事藏太深。', translator: 'llm' },
  { index: 3, id: 'kan', name: "K'an", zh: '坎', gloss: '成熟的種子、玉米', meaning: '像一粒種子，重視成長與累積，耐得住等待。好處是踏實有收成，缺點是急不得也逼不得。', translator: 'llm' },
  { index: 4, id: 'chikchan', name: 'Chikchan', zh: '奇克詹', gloss: '蛇', meaning: '身體感與生命力強，行動直接、本能敏銳。能量充沛，需要有出口，否則容易衝動。', translator: 'llm' },
  { index: 5, id: 'kimi', name: 'Kimi', zh: '奇米', gloss: '死亡、轉化', meaning: '象徵結束與重生，不怕放手、能處理告別與轉換。適合陪人度過低潮，也要避免對過去放不開。', translator: 'llm' },
  { index: 6, id: 'manik', name: "Manik'", zh: '馬尼克', gloss: '鹿（手）', meaning: '手腳俐落、務實，愛動手把事情完成。重視實際成果與行動力，要留意別把自己累壞。', translator: 'llm' },
  { index: 7, id: 'lamat', name: 'Lamat', zh: '拉馬特', gloss: '星、兔', meaning: '像一顆星，帶著和諧、豐盛與好運的象徵。人緣與創造力佳，要避免過度追求完美的樣子。', translator: 'llm' },
  { index: 8, id: 'muluk', name: 'Muluk', zh: '穆路克', gloss: '水、獻祭', meaning: '情感豐沛，像流動的水，願意付出、也易受環境影響。學習界線與取捨，能量會更穩。', translator: 'llm' },
  { index: 9, id: 'ok', name: 'Ok', zh: '歐克', gloss: '狗', meaning: '忠誠、重感情，有護衛親友的傾向，值得信賴。要留意過度依賴關係或太在意別人的回應。', translator: 'llm' },
  { index: 10, id: 'chuwen', name: 'Chuwen', zh: '丘文', gloss: '猴、工匠', meaning: '創意、幽默、點子多，擅長手藝與表演。玩心重，需要把靈感落實成作品才不會散掉。', translator: 'llm' },
  { index: 11, id: 'eb', name: "Eb'", zh: '艾布', gloss: '道路、階梯', meaning: '人生像一條路，重視過程與服務他人，累積福報的概念。穩步前進，沒有捷徑，反而走得遠。', translator: 'llm' },
  { index: 12, id: 'ben', name: "Ben", zh: '本', gloss: '蘆葦、成長中的玉米', meaning: '像向上生長的蘆葦，有好奇心與探索欲，愛挑戰權威與框架。要學會把自由與責任並行。', translator: 'llm' },
  { index: 13, id: 'ix', name: 'Ix', zh: '伊希', gloss: '美洲豹（大地的力量）', meaning: '帶有神祕、直覺與自然力量的象徵，行事低調有分量。重視內在力量，不愛張揚。', translator: 'llm' },
  { index: 14, id: 'men', name: 'Men', zh: '門', gloss: '鷹、智者', meaning: '視野高、愛從全局看事情，有遠見與學習力。要留意與現實保持距離，別高高在上。', translator: 'llm' },
  { index: 15, id: 'kib', name: "K'ib'", zh: '奇布', gloss: '蠟、樹脂香（貓頭鷹）', meaning: '與傳承、智慧與反省有關，會從經驗中汲取教訓。適合當顧問、長者型的角色，也要記得原諒自己。', translator: 'llm' },
  { index: 16, id: 'kaban', name: 'Kaban', zh: '卡班', gloss: '大地、地震', meaning: '與大地連結，講求秩序、思考與共鳴，內在敏感度高。腳踏實地，也要避免固執。', translator: 'llm' },
  { index: 17, id: 'etznab', name: "Etz'nab'", zh: '艾茲納布', gloss: '燧石、刀', meaning: '像一把利刃，直言、求真，能切開混亂與虛偽。說話用力過猛會傷人，要學著留餘地。', translator: 'llm' },
  { index: 18, id: 'kawak', name: 'Kawak', zh: '卡瓦克', gloss: '風暴、雨', meaning: '像一場雷雨，帶來洗滌與更新，能撐過動盪、有韌性。起伏大，需要有宣洩情緒的方式。', translator: 'llm' },
  { index: 19, id: 'ajaw', name: 'Ajaw', zh: '阿豪', gloss: '君主、太陽', meaning: '領袖氣質，有光亮與感染力，愛把事情看得高遠。責任感重，要留意別把自己當成唯一的光源。', translator: 'llm' },
]

export interface ToneInfo {
  /** 1–13 */
  tone: number
  /** 尤卡坦馬雅語數詞 */
  name: string
  /** 現代通行的階段說法（白話） */
  meaning: string
  translator: 'llm'
}

export const TONES: readonly ToneInfo[] = [
  { tone: 1, name: 'Jun', meaning: '起點與單一的意志，帶著開創、獨立的味道。', translator: 'llm' },
  { tone: 2, name: "Ka'a", meaning: '二元與抉擇，常在對立之間找平衡、學會合作。', translator: 'llm' },
  { tone: 3, name: 'Ox', meaning: '動起來的能量，愛行動與表達，重視互動。', translator: 'llm' },
  { tone: 4, name: 'Kan', meaning: '成形與穩定，重視結構、規則與打好基礎。', translator: 'llm' },
  { tone: 5, name: "Ho'", meaning: '中心與核心力量，擅長統整、發揮影響力。', translator: 'llm' },
  { tone: 6, name: 'Wak', meaning: '流動與平衡，在變化中維持節奏。', translator: 'llm' },
  { tone: 7, name: 'Wuk', meaning: '通達與反思，偏內省、重視意義與靈性。', translator: 'llm' },
  { tone: 8, name: 'Waxak', meaning: '和諧與整合，言行一致，重視公平。', translator: 'llm' },
  { tone: 9, name: 'Bolon', meaning: '一個週期將完成，重視目標、毅力與完成度。', translator: 'llm' },
  { tone: 10, name: 'Lajun', meaning: '顯化與落實，把想法變成看得見的成果。', translator: 'llm' },
  { tone: 11, name: 'Buluk', meaning: '釋放與化解，不執著於形式，擅長放下與調整。', translator: 'llm' },
  { tone: 12, name: "Lajka'", meaning: '合作與理解，善於整合眾人，也樂於奉獻。', translator: 'llm' },
  { tone: 13, name: 'Oxlajun', meaning: '超越與圓滿，視野開闊，帶著完成並再出發的意味。', translator: 'llm' },
]

/** 全部 Fact 來源的統一標示。 */
export const TZOLKIN_SOURCE =
  "Tzolk'in 日名（Landa《Relación》約 1566）；性格與調性意涵為現代通行說法，llm 白話整理，非古典原典斷語"
