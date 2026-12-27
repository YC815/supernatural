# 歐甘（ogham）解讀指南

看事。三枝牌陣（過去／現在／未來），不採逆位，不隨 `--topic` 改變，`--question` 內容不影響抽枝。

## facts（固定 3 筆）

| id 樣式 | 原典 | 選法 |
|---|---|---|
| `ogham.pos.past.fid.<字母名>` | 《Bríatharogam Morainn mic Moín》（Calder 1917 英譯，Ballymote 本） | 過去位抽到的枝 |
| `ogham.pos.present.fid.<字母名>` | 同上 | 現在位 |
| `ogham.pos.future.fid.<字母名>` | 同上 | 未來位 |

字母名（小寫，Irish 拼法）共 20 個：beithe、luis、fern、sail、nin、uath、dair、tinne、coll、cert、muin、gort、getal、straif、ruis、ailm、onn、ur、edad、idad。同一盤不重複。

## fact 欄位怎麼讀

- `statement`：古愛爾蘭語的一句隱喻（kenning），沒有吉凶詞。`translation`：LLM 譯的白話，括號內是 Calder 指的樹名（例：「無生命者的臉色（柳）。」）。`translation` 可能是 null，這時讀 `source` 裡的 Calder 英譯。
- `source` 含歐甘字符、對應拉丁字母與 Calder 英譯（例：`·sail（ᚄ S）；Calder 英譯：hue of the lifeless`）。
- `polarity` 一律 null：這套沒有吉凶等級，不准替任何一枝定吉凶。
- `tinne` 的原文 Calder 沒給英譯（`translation` 寫「trian」），照實說「原典沒有可靠譯意」，不補「冬青」等說法。

## chart 欄位

- `fews[]`：`position`（past／present／future）、`fidId`（字母名）。只有這些；沒有字符、樹、逆位資料，不做判斷。

## 解讀方法

1. 三枝依序讀：過去 → 現在 → 未來。每枝只有一句隱喻，把隱喻翻成一個意象（例：「枯萎的樹幹與秀美的長髮」＝外表還漂亮、根基已衰），再對到使用者的問題。
2. 三枝串成時間線講：從過去的狀態，到現在的處境，走向未來的樣子。連接詞是你的敘述，意象本身只能出自該句隱喻。
3. 隱喻是詩意而非命令式斷語。結論用「傾向」口氣，不要寫成「一定會」。
4. 沒有「該不該」的直接答案時，照實說這套只給意象，由使用者判斷。

## 沒有 failures 的情況

這套不吃出生資料，`--place`、`--time` 無影響；只要 cast 成功就一定有 3 筆 facts，`failures` 應為空。

## 常見錯誤

- 把樹的現代民俗意義（凱爾特樹曆、德魯伊）當成斷語 → 本套只用 Calder 的隱喻。
- 說抽到某枝「是吉／凶」→ polarity 為 null。
- 引用 `fid` 以外的字母名，或把 id 寫成 `ogham.fid.sail` → 完整格式要有 `pos.<位置>`。
- 因為使用者換了 `--topic` 就期待牌面不同 → 同 seed 下牌面與 facts 完全相同。
- 範例（seed 3）：`ogham.pos.past.fid.sail`，statement「Lí n-ambi」，譯「無生命者的臉色（柳）」→ 過去的狀態像失去血色。
