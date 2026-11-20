import { cn } from '@/lib/utils'
import type { NatalBody, NatalChart } from '@/engines/natal'
import { CENTER, formatDegree, midLongitude, polar, spreadLongitudes } from './geometry'

/** 顯示用對照表（符號加 U+FE0E 避免被畫成 emoji）。 */
const V = '︎'
const SIGN_GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map((g) => g + V)
const SIGN_NAME = ['白羊', '金牛', '雙子', '巨蟹', '獅子', '處女', '天秤', '天蠍', '射手', '摩羯', '水瓶', '雙魚']

type PointId = keyof NatalChart['bodies']
const POINTS: { id: PointId; zh: string; glyph: string }[] = [
  { id: 'Sun', zh: '太陽', glyph: '☉' },
  { id: 'Moon', zh: '月亮', glyph: '☽' },
  { id: 'Mercury', zh: '水星', glyph: '☿' },
  { id: 'Venus', zh: '金星', glyph: '♀' },
  { id: 'Mars', zh: '火星', glyph: '♂' },
  { id: 'Jupiter', zh: '木星', glyph: '♃' },
  { id: 'Saturn', zh: '土星', glyph: '♄' },
  { id: 'NorthNode', zh: '北交點', glyph: '☊' },
]
const POINT_BY_ID = Object.fromEntries(POINTS.map((p) => [p.id, p])) as Record<PointId, (typeof POINTS)[number]>

const ASPECT_NAME: Record<string, string> = {
  conjunction: '合',
  sextile: '六分',
  square: '四分',
  trine: '三分',
  opposition: '對分',
}

/** 相位線：和諧（六分、三分）用實線，緊張（四分、對分）用虛線。 */
const ASPECT_LINE: Record<string, string> = {
  sextile: 'stroke-sky-600/60 dark:stroke-sky-400/60',
  trine: 'stroke-emerald-600/60 dark:stroke-emerald-400/60',
  square: 'stroke-red-600/60 dark:stroke-red-400/60 [stroke-dasharray:4_3]',
  opposition: 'stroke-red-600/60 dark:stroke-red-400/60 [stroke-dasharray:4_3]',
}

const R_OUT = 176
const R_SIGN = 144
const R_TICK = 132
const R_PLANET = 112
const R_INNER = 72
const R_HOUSE_NUM = 84

const signIndex = (longitude: number) => Math.floor((((longitude % 360) + 360) % 360) / 30)

function Line({ from, to, className }: { from: { x: number; y: number }; to: { x: number; y: number }; className?: string }) {
  return <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={className} />
}

function SignRing({ rotation }: { rotation: number }) {
  return (
    <g>
      <circle cx={CENTER} cy={CENTER} r={R_OUT} className="fill-none stroke-border" />
      <circle cx={CENTER} cy={CENTER} r={R_SIGN} className="fill-none stroke-border" />
      {SIGN_GLYPH.map((glyph, i) => {
        const g = polar(i * 30 + 15, rotation, (R_OUT + R_SIGN) / 2)
        return (
          <g key={glyph}>
            <Line from={polar(i * 30, rotation, R_SIGN)} to={polar(i * 30, rotation, R_OUT)} className="stroke-border" />
            <text x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground text-[15px]">
              {glyph}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function Houses({ cusps, rotation }: { cusps: number[]; rotation: number }) {
  return (
    <g>
      {cusps.map((cusp, i) => {
        const angular = i % 3 === 0
        const num = polar(midLongitude(cusp, cusps[(i + 1) % 12]), rotation, R_HOUSE_NUM)
        return (
          <g key={i}>
            <Line
              from={polar(cusp, rotation, R_INNER)}
              to={polar(cusp, rotation, R_SIGN)}
              className={angular ? 'stroke-foreground/70' : 'stroke-border'}
            />
            <text x={num.x} y={num.y} textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground text-[9px]">
              {i + 1}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function Angles({ chart, rotation }: { chart: NatalChart; rotation: number }) {
  const items = [chart.asc && { label: 'ASC', lon: chart.asc.longitude }, chart.mc && { label: 'MC', lon: chart.mc.longitude }]
  return (
    <g>
      {items.flatMap((item) => {
        if (!item) return []
        const p = polar(item.lon, rotation, R_OUT + 12)
        return (
          <text key={item.label} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[10px] font-semibold">
            {item.label}
          </text>
        )
      })}
    </g>
  )
}

function Planets({ bodies, rotation }: { bodies: Record<PointId, NatalBody>; rotation: number }) {
  const shown = spreadLongitudes(POINTS.map((p) => ({ id: p.id, longitude: bodies[p.id].longitude })))
  return (
    <g>
      {POINTS.map((p) => {
        const body = bodies[p.id]
        const glyph = polar(shown[p.id], rotation, R_PLANET)
        return (
          <g key={p.id}>
            <Line from={polar(body.longitude, rotation, R_SIGN)} to={polar(body.longitude, rotation, R_TICK)} className="stroke-foreground" />
            <Line from={polar(body.longitude, rotation, R_TICK)} to={polar(shown[p.id], rotation, R_PLANET + 12)} className="stroke-border" />
            <text x={glyph.x} y={glyph.y} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[17px]">
              {p.glyph + V}
              {body.retrograde && <tspan className="fill-muted-foreground text-[8px]" dy="6">℞</tspan>}
            </text>
          </g>
        )
      })}
    </g>
  )
}

function AspectLines({ chart, rotation }: { chart: NatalChart; rotation: number }) {
  return (
    <g>
      {chart.aspects.map((a) => {
        const style = ASPECT_LINE[a.type]
        if (!style) return null
        return (
          <Line
            key={`${a.a}-${a.b}-${a.type}`}
            from={polar(chart.bodies[a.a].longitude, rotation, R_INNER)}
            to={polar(chart.bodies[a.b].longitude, rotation, R_INNER)}
            className={style}
          />
        )
      })}
    </g>
  )
}

function Wheel({ chart }: { chart: NatalChart }) {
  // 有上升點時上升在左；時辰不詳沒有宮位，以 0° 白羊為左端。
  const rotation = chart.asc?.longitude ?? 0
  const sun = chart.bodies.Sun
  return (
    <svg
      viewBox="0 0 400 400"
      role="img"
      aria-label={`本命盤星盤輪。太陽在${SIGN_NAME[signIndex(sun.longitude)]}${chart.asc ? `，上升${chart.asc.sign}` : '，時辰不詳故不畫宮位'}。詳細位置見下方表格。`}
      className="mx-auto h-auto w-full max-w-md select-none"
    >
      <SignRing rotation={rotation} />
      <circle cx={CENTER} cy={CENTER} r={R_INNER} className="fill-none stroke-border" />
      {chart.cusps && <Houses cusps={chart.cusps} rotation={rotation} />}
      <AspectLines chart={chart} rotation={rotation} />
      <Planets bodies={chart.bodies} rotation={rotation} />
      <Angles chart={chart} rotation={rotation} />
    </svg>
  )
}

function positionText(body: NatalBody): string {
  return `${SIGN_NAME[signIndex(body.longitude)]} ${formatDegree(body.degree)}`
}

const th = 'px-2 py-1.5 text-left text-xs font-normal text-muted-foreground whitespace-nowrap'
const td = 'px-2 py-1.5 text-sm whitespace-nowrap tabular-nums'

function BodiesTable({ chart }: { chart: NatalChart }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <caption className="sr-only">行星位置</caption>
        <thead>
          <tr>
            <th scope="col" className={th}>星體</th>
            <th scope="col" className={th}>星座度數</th>
            <th scope="col" className={th}>宮</th>
            <th scope="col" className={th}>逆行</th>
          </tr>
        </thead>
        <tbody>
          {POINTS.map((p) => {
            const body = chart.bodies[p.id]
            return (
              <tr key={p.id} className="border-t border-border">
                <th scope="row" className={cn(td, 'text-left font-normal')}>
                  <span className="mr-1.5 inline-block w-5 text-center">{p.glyph + V}</span>
                  {p.zh}
                </th>
                <td className={td}>{positionText(body)}</td>
                <td className={td}>{body.house ?? '—'}</td>
                <td className={td}>{body.retrograde ? '逆行' : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function AspectTable({ chart }: { chart: NatalChart }) {
  if (chart.aspects.length === 0) return <p className="text-sm text-muted-foreground">沒有落在容許度內的相位。</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <caption className="sr-only">相位</caption>
        <thead>
          <tr>
            <th scope="col" className={th}>星體</th>
            <th scope="col" className={th}>相位</th>
            <th scope="col" className={th}>星體</th>
            <th scope="col" className={th}>誤差</th>
            <th scope="col" className={th}>入／出</th>
          </tr>
        </thead>
        <tbody>
          {chart.aspects.map((a) => (
            <tr key={`${a.a}-${a.b}-${a.type}`} className="border-t border-border">
              <td className={td}>{POINT_BY_ID[a.a].zh}</td>
              <td className={td}>{ASPECT_NAME[a.type] ?? a.type}</td>
              <td className={td}>{POINT_BY_ID[a.b].zh}</td>
              <td className={td}>{formatDegree(a.orb)}</td>
              <td className={td}>{a.applying ? '入相位' : '出相位'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function NatalChartView({ chart }: { chart: NatalChart }) {
  return (
    <div className="flex flex-col gap-8">
      {!chart.timeKnown && (
        <p role="note" className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
          時辰不詳，沒有上升點與宮位，只畫行星在黃道上的位置。
        </p>
      )}
      <Wheel chart={chart} />
      {chart.asc && chart.mc && (
        <p className="text-sm text-muted-foreground">
          上升 {chart.asc.sign} {formatDegree(chart.asc.degree)}　天頂 {chart.mc.sign} {formatDegree(chart.mc.degree)}
          {chart.houseSystem && `　宮制 ${chart.houseSystem}`}
        </p>
      )}
      <section className="flex flex-col gap-2" aria-labelledby="natal-bodies">
        <h3 id="natal-bodies" className="text-sm font-medium">行星位置</h3>
        <BodiesTable chart={chart} />
      </section>
      <section className="flex flex-col gap-2" aria-labelledby="natal-aspects">
        <h3 id="natal-aspects" className="text-sm font-medium">相位</h3>
        <AspectTable chart={chart} />
      </section>
    </div>
  )
}
