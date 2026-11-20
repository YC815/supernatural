import type { ReactNode } from 'react'
import { SuitIcon } from './suits'

export const MAJOR_ROMAN: Record<string, string> = {
  '0': '0',
  '1': 'I',
  '2': 'II',
  '3': 'III',
  '4': 'IV',
  '5': 'V',
  '6': 'VI',
  '7': 'VII',
  '8': 'VIII',
  '9': 'IX',
  '10': 'X',
  '11': 'XI',
  '12': 'XII',
  '13': 'XIII',
  '14': 'XIV',
  '15': 'XV',
  '16': 'XVI',
  '17': 'XVII',
  '18': 'XVIII',
  '19': 'XIX',
  '20': 'XX',
  '21': 'XXI',
}

const S = { stroke: 'var(--foreground)', strokeWidth: 2.8, strokeLinejoin: 'round' as const }

const SUN_RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i * 45 * Math.PI) / 180
  const a1 = ((i * 45 - 12) * Math.PI) / 180
  const a2 = ((i * 45 + 12) * Math.PI) / 180
  const tipX = 55 + Math.cos(a) * 35
  const tipY = 95 + Math.sin(a) * 35
  const b1X = 55 + Math.cos(a1) * 23
  const b1Y = 95 + Math.sin(a1) * 23
  const b2X = 55 + Math.cos(a2) * 23
  const b2Y = 95 + Math.sin(a2) * 23
  return `${tipX.toFixed(1)},${tipY.toFixed(1)} ${b1X.toFixed(1)},${b1Y.toFixed(1)} ${b2X.toFixed(1)},${b2Y.toFixed(1)}`
})

/** 大阿爾克那 22 張專屬幾何圖騰（座標區域 x ∈ [18,92], y ∈ [50,140]，中心 (55,95)）。 */
const TOTEMS: Record<string, () => ReactNode> = {
  // 0 愚者：圓日＋小三角懸崖＋躍起小圓
  '0': () => (
    <g>
      <circle cx="72" cy="64" r="11" fill="var(--engrave)" {...S} />
      <polygon points="20,132 58,132 58,96" fill="var(--muted)" {...S} />
      <circle cx="48" cy="78" r="8" fill="var(--foreground)" {...S} />
      <polygon points="34,76 42,72 40,82" fill="var(--muted)" stroke="var(--foreground)" strokeWidth="2" />
    </g>
  ),
  // I 魔術師：中央 ∞ 雙環＋四個角落小花色符號
  '1': () => (
    <g>
      <circle cx="44" cy="95" r="11" fill="none" stroke="var(--foreground)" strokeWidth="3.5" />
      <circle cx="66" cy="95" r="11" fill="none" stroke="var(--foreground)" strokeWidth="3.5" />
      <SuitIcon suit="wands" x={32} y={64} scale={0.6} />
      <SuitIcon suit="cups" x={78} y={64} scale={0.6} />
      <SuitIcon suit="swords" x={32} y={126} scale={0.6} />
      <SuitIcon suit="pentacles" x={78} y={126} scale={0.6} />
    </g>
  ),
  // II 女祭司：左右雙柱＋中央新月圓球
  '2': () => (
    <g>
      <rect x="23" y="60" width="12" height="70" rx="4" fill="var(--foreground)" />
      <rect x="75" y="60" width="12" height="70" rx="4" fill="var(--card)" {...S} />
      <circle cx="55" cy="86" r="13" fill="var(--engrave)" {...S} />
      <path d="M 41 112 A 16 16 0 0 0 69 112 A 16 10 0 0 1 41 112 Z" fill="var(--muted)" {...S} />
    </g>
  ),
  // III 皇后：金星圓加十字＋飽滿愛心三角
  '3': () => (
    <g>
      <polygon points="55,130 27,86 55,66 83,86" fill="var(--muted)" {...S} />
      <circle cx="55" cy="86" r="14" fill="var(--foreground)" {...S} />
      <line x1="55" y1="100" x2="55" y2="122" stroke="var(--foreground)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="45" y1="111" x2="65" y2="111" stroke="var(--foreground)" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  ),
  // IV 皇帝：穩固大方塊寶座＋四角菱形＋權球
  '4': () => (
    <g>
      <rect x="27" y="67" width="56" height="56" rx="8" fill="var(--foreground)" {...S} />
      <rect x="37" y="77" width="36" height="36" rx="4" fill="var(--card)" {...S} />
      <polygon points="55,54 63,67 47,67" fill="var(--engrave)" {...S} />
      <circle cx="55" cy="95" r="9" fill="var(--engrave)" {...S} />
    </g>
  ),
  // V 教皇：三重橫樑圓柱＋雙小圓信徒
  '5': () => (
    <g>
      <circle cx="55" cy="92" r="28" fill="var(--muted)" {...S} />
      <line x1="55" y1="56" x2="55" y2="126" stroke="var(--foreground)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="43" y1="68" x2="67" y2="68" stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" />
      <line x1="39" y1="80" x2="71" y2="80" stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" />
      <line x1="43" y1="92" x2="67" y2="92" stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="38" cy="118" r="6" fill="var(--foreground)" {...S} />
      <circle cx="72" cy="118" r="6" fill="var(--engrave)" {...S} />
    </g>
  ),
  // VI 戀人：交疊雙圓＋上方倒三角光芒
  '6': () => (
    <g>
      <polygon points="55,54 71,76 39,76" fill="var(--engrave)" {...S} />
      <circle cx="42" cy="106" r="18" fill="var(--foreground)" {...S} />
      <circle cx="68" cy="106" r="18" fill="var(--muted)" {...S} />
      <polygon points="55,95 62,106 55,117 48,106" fill="var(--engrave)" {...S} />
    </g>
  ),
  // VII 戰車：方形車廂＋左右雙圓輪＋頂篷三角
  '7': () => (
    <g>
      <polygon points="55,54 83,76 27,76" fill="var(--muted)" {...S} />
      <rect x="31" y="76" width="48" height="36" rx="6" fill="var(--card)" {...S} />
      <polygon points="55,84 63,102 47,102" fill="var(--engrave)" {...S} />
      <circle cx="31" cy="118" r="11" fill="var(--foreground)" />
      <circle cx="31" cy="118" r="5" fill="var(--engrave)" />
      <circle cx="79" cy="118" r="11" fill="var(--foreground)" />
      <circle cx="79" cy="118" r="5" fill="var(--engrave)" />
    </g>
  ),
  // VIII 力量：上方 ∞ 符號＋下方開口菱形獅首
  '8': () => (
    <g>
      <circle cx="46" cy="64" r="8" fill="none" stroke="var(--foreground)" strokeWidth="3" />
      <circle cx="64" cy="64" r="8" fill="none" stroke="var(--foreground)" strokeWidth="3" />
      <polygon points="55,78 83,104 55,130 27,104" fill="var(--engrave)" {...S} />
      <circle cx="55" cy="104" r="11" fill="var(--foreground)" {...S} />
    </g>
  ),
  // IX 隱者：高聳山峰三角＋六芒星小燈籠
  '9': () => (
    <g>
      <polygon points="55,62 87,130 23,130" fill="var(--muted)" {...S} />
      <rect x="43" y="74" width="24" height="32" rx="5" fill="var(--card)" {...S} />
      <polygon points="55,80 63,96 47,96" fill="var(--engrave)" stroke="var(--foreground)" strokeWidth="2" />
      <polygon points="55,100 63,84 47,84" fill="var(--engrave)" stroke="var(--foreground)" strokeWidth="2" />
    </g>
  ),
  // X 命運之輪：同心雙圓輪＋八方十字輻條
  '10': () => (
    <g>
      <circle cx="55" cy="95" r="30" fill="var(--engrave)" {...S} />
      <circle cx="55" cy="95" r="20" fill="var(--card)" {...S} />
      <line x1="55" y1="65" x2="55" y2="125" stroke="var(--foreground)" strokeWidth="2.8" />
      <line x1="25" y1="95" x2="85" y2="95" stroke="var(--foreground)" strokeWidth="2.8" />
      <line x1="34" y1="74" x2="76" y2="116" stroke="var(--foreground)" strokeWidth="2.5" />
      <line x1="76" y1="74" x2="34" y2="116" stroke="var(--foreground)" strokeWidth="2.5" />
      <circle cx="55" cy="95" r="7" fill="var(--foreground)" {...S} />
    </g>
  ),
  // XI 正義：中軸天平橫桿＋左右對稱三角秤盤
  '11': () => (
    <g>
      <line x1="55" y1="56" x2="55" y2="130" stroke="var(--foreground)" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="25" y1="78" x2="85" y2="78" stroke="var(--foreground)" strokeWidth="3.5" strokeLinecap="round" />
      <polygon points="30,82 40,104 20,104" fill="var(--muted)" {...S} />
      <polygon points="80,82 90,104 70,104" fill="var(--muted)" {...S} />
      <polygon points="43,130 67,130 55,116" fill="var(--engrave)" {...S} />
    </g>
  ),
  // XII 倒吊人：T 型橫木＋倒懸三角＋底部光環圓
  '12': () => (
    <g>
      <line x1="25" y1="60" x2="85" y2="60" stroke="var(--foreground)" strokeWidth="4" strokeLinecap="round" />
      <line x1="55" y1="60" x2="55" y2="78" stroke="var(--foreground)" strokeWidth="3" />
      <polygon points="37,78 73,78 55,108" fill="var(--muted)" {...S} />
      <circle cx="55" cy="120" r="10" fill="var(--engrave)" {...S} />
    </g>
  ),
  // XIII 死神：黑白對半幾何日蝕＋新芽小菱形
  '13': () => (
    <g>
      <rect x="27" y="67" width="56" height="56" rx="12" fill="var(--foreground)" {...S} />
      <circle cx="55" cy="95" r="18" fill="var(--card)" {...S} />
      <path d="M 55 77 A 18 18 0 0 1 55 113 Z" fill="var(--foreground)" />
      <polygon points="55,54 61,63 55,72 49,63" fill="var(--engrave)" {...S} />
    </g>
  ),
  // XIV 節制：正反交錯雙三角＋對角流動折線
  '14': () => (
    <g>
      <polygon points="37,60 53,88 21,88" fill="var(--foreground)" {...S} />
      <polygon points="73,130 89,102 57,102" fill="var(--muted)" {...S} />
      <path
        d="M 42 88 L 62 92 L 48 98 L 68 102"
        fill="none"
        stroke="var(--muted)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  ),
  // XV 惡魔：倒五邊形角冠＋鎖鏈雙小方塊
  '15': () => (
    <g>
      <polygon points="27,60 43,82 31,82" fill="var(--foreground)" {...S} />
      <polygon points="83,60 79,82 67,82" fill="var(--foreground)" {...S} />
      <polygon points="35,78 75,78 55,112" fill="var(--foreground)" {...S} />
      <circle cx="55" cy="90" r="6" fill="var(--foreground)" />
      <rect x="28" y="114" width="14" height="14" rx="3" fill="var(--muted)" {...S} />
      <rect x="68" y="114" width="14" height="14" rx="3" fill="var(--muted)" {...S} />
      <line x1="42" y1="121" x2="68" y2="121" stroke="var(--foreground)" strokeWidth="2.8" strokeDasharray="3 3" />
    </g>
  ),
  // XVI 高塔：矩形高塔＋歪斜皇冠三角＋幾何閃電折線
  '16': () => (
    <g>
      <rect x="37" y="76" width="36" height="54" rx="4" fill="var(--muted)" {...S} />
      <polygon points="33,74 55,54 79,70" fill="var(--engrave)" {...S} />
      <polygon points="86,58 58,86 70,86 48,112 64,92 52,92" fill="var(--foreground)" stroke="var(--foreground)" strokeWidth="2" strokeLinejoin="round" />
    </g>
  ),
  // XVII 星星：中央八角大星＋周圍四顆小圓星
  '17': () => (
    <g>
      <polygon points="55,61 65,85 89,95 65,105 55,129 45,105 21,95 45,85" fill="var(--engrave)" {...S} />
      <circle cx="55" cy="95" r="8" fill="var(--muted)" {...S} />
      <circle cx="29" cy="69" r="4" fill="var(--muted)" />
      <circle cx="81" cy="69" r="4" fill="var(--muted)" />
      <circle cx="29" cy="121" r="4" fill="var(--muted)" />
      <circle cx="81" cy="121" r="4" fill="var(--muted)" />
    </g>
  ),
  // XVIII 月亮：大彎月＋底部雙小方塔＋水波圓點
  '18': () => (
    <g>
      <circle cx="55" cy="84" r="22" fill="var(--engrave)" {...S} />
      <circle cx="64" cy="79" r="15" fill="var(--card)" {...S} />
      <rect x="24" y="106" width="12" height="24" rx="2" fill="var(--muted)" {...S} />
      <rect x="74" y="106" width="12" height="24" rx="2" fill="var(--muted)" {...S} />
      <circle cx="55" cy="120" r="5" fill="var(--muted)" {...S} />
    </g>
  ),
  // XIX 太陽：中心大圓＋八個放射小三角
  '19': () => (
    <g>
      {SUN_RAYS.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill={i % 2 === 0 ? 'var(--foreground)' : 'var(--engrave)'}
          stroke="var(--foreground)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ))}
      <circle cx="55" cy="95" r="18" fill="var(--engrave)" {...S} />
      <circle cx="55" cy="95" r="8" fill="var(--foreground)" />
    </g>
  ),
  // XX 審判：向下號角三角＋音波半圓＋甦醒方盒
  '20': () => (
    <g>
      <polygon points="55,56 75,88 35,88" fill="var(--engrave)" {...S} />
      <path d="M 33 98 A 24 14 0 0 0 77 98" fill="none" stroke="var(--foreground)" strokeWidth="3" strokeLinecap="round" />
      <rect x="33" y="110" width="44" height="18" rx="4" fill="var(--muted)" {...S} />
      <circle cx="55" cy="108" r="6" fill="var(--foreground)" {...S} />
    </g>
  ),
  // XXI 世界：橢圓桂冠環＋四角小圓點＋中心菱形
  '21': () => (
    <g>
      <ellipse cx="55" cy="95" rx="24" ry="32" fill="var(--muted)" {...S} />
      <ellipse cx="55" cy="95" rx="14" ry="22" fill="var(--card)" {...S} />
      <polygon points="55,81 64,95 55,109 46,95" fill="var(--foreground)" {...S} />
      <circle cx="25" cy="64" r="4.5" fill="var(--engrave)" {...S} />
      <circle cx="85" cy="64" r="4.5" fill="var(--foreground)" {...S} />
      <circle cx="25" cy="126" r="4.5" fill="var(--muted)" {...S} />
      <circle cx="85" cy="126" r="4.5" fill="var(--muted)" {...S} />
    </g>
  ),
}

export function MajorTotem({ rank }: { rank: string }) {
  const render = TOTEMS[rank] ?? TOTEMS['0']
  return <>{render()}</>
}
