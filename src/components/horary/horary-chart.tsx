import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import type { PointId } from '@/core/astro'
import type { NatalChart } from '@/engines/natal'
import { Wheel as NatalWheel } from '@/components/natal/natal-chart'
import type { ConsiderationSlug, HoraryChart } from '@/engines/horary'

const SIGN_NAMES = [
  '白羊', '金牛', '雙子', '巨蟹', '獅子', '處女',
  '天秤', '天蠍', '射手', '摩羯', '水瓶', '雙魚',
] as const

const POINT_ZH: Record<PointId, string> = {
  Sun: '太陽',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  NorthNode: '北交點',
}

const POINT_ORDER: PointId[] = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'NorthNode',
]

const ASPECT_ZH: Record<string, string> = {
  conjunction: '合',
  sextile: '六分',
  square: '四分',
  trine: '三分',
  opposition: '對分',
}

/** 判斷前考量的四個條件（Lilly）。 */
const CONSIDERATIONS: { slug: ConsiderationSlug; name: string; hint: string }[] = [
  { slug: 'ascendant-early-late', name: '上升過早或過晚', hint: '上升度數小於 3° 或大於 27°' },
  { slug: 'moon-void-of-course', name: '月亮空亡', hint: '月亮離開本座前不再形成相位' },
  { slug: 'moon-via-combusta', name: '月亮在燃燒途徑', hint: '月亮落天秤 15° 至天蠍 15°' },
  { slug: 'saturn-in-1st-or-7th', name: '土星在一宮或七宮', hint: '土星落上升或下降宮' },
]

function degText(deg: number): string {
  const whole = Math.floor(deg)
  const min = Math.floor((deg - whole) * 60)
  return `${whole}°${String(min).padStart(2, '0')}′`
}

function signDeg(longitude: number): string {
  const lon = ((longitude % 360) + 360) % 360
  return `${SIGN_NAMES[Math.floor(lon / 30)]} ${degText(lon % 30)}`
}

function SignificatorBadges({ chart, id }: { chart: HoraryChart; id: PointId }) {
  const roles = [
    chart.querent === id ? '問卜者' : null,
    chart.quesited === id ? '所問事' : null,
  ].filter((r): r is string => r !== null)
  return (
    <>
      {roles.map((role) => (
        <Badge key={role} variant="outline" className="h-auto rounded-sm text-[13px]">
          徵象星・{role}
        </Badge>
      ))}
    </>
  )
}

function PlanetTable({ chart }: { chart: HoraryChart }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[20rem] text-sm">
        <caption className="sr-only">七星位置</caption>
        <thead>
          <tr className="border-b border-border text-left text-[13px] text-muted-foreground">
            <th className="py-1.5 pr-2 font-normal">星</th>
            <th className="py-1.5 pr-2 font-normal">星座度數</th>
            <th className="py-1.5 pr-2 font-normal">宮位</th>
            <th className="py-1.5 font-normal">逆行</th>
          </tr>
        </thead>
        <tbody>
          {POINT_ORDER.map((id) => {
            const body = chart.chart.bodies[id]
            return (
              <tr key={id} className="border-b border-border/50 align-top">
                <th scope="row" className="py-1.5 pr-2 text-left font-medium whitespace-nowrap">
                  {POINT_ZH[id]}
                  <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
                    <SignificatorBadges chart={chart} id={id} />
                  </span>
                </th>
                <td className="py-1.5 pr-2 whitespace-nowrap">{signDeg(body.longitude)}</td>
                <td className="py-1.5 pr-2">{body.house} 宮</td>
                <td className="py-1.5">{body.retrograde ? '逆行' : '順行'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function Angles({ chart }: { chart: HoraryChart }) {
  const { asc, mc, cusps } = chart.chart
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        <span className="text-muted-foreground">上升 </span>
        {signDeg(asc.longitude)}
        <span className="ml-4 text-muted-foreground">天頂 </span>
        {signDeg(mc.longitude)}
      </p>
      <ol className="grid grid-cols-2 gap-x-4 gap-y-1 text-[13px] text-muted-foreground sm:grid-cols-3">
        {cusps.map((c, i) => (
          <li key={i}>
            {i + 1} 宮頭　<span className="text-foreground">{signDeg(c)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function ConsiderationList({ chart }: { chart: HoraryChart }) {
  const hit = new Set<string>(chart.considerations.map((c) => c.slug))
  return (
    <ul className="flex flex-col gap-2">
      {CONSIDERATIONS.map((c) => (
        <li key={c.slug} className="flex items-start gap-2 text-sm">
          <Badge variant={hit.has(c.slug) ? 'default' : 'outline'} className="h-auto rounded-sm text-[13px]">
            {hit.has(c.slug) ? '成立' : '未成立'}
          </Badge>
          <span>
            {c.name}
            <span className="block text-[13px] text-muted-foreground">{c.hint}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function Significators({ chart }: { chart: HoraryChart }) {
  const sa = chart.significatorAspect
  const moon = chart.moonNextAspect
  const saText = sa
    ? `徵象星相位：${POINT_ZH[sa.a]} ${ASPECT_ZH[sa.type]} ${POINT_ZH[sa.b]}（${sa.applying ? '入相位' : '出相位'}，距精確 ${sa.orb.toFixed(1)}°）`
    : '兩徵象星之間無相位'
  const moonText = moon
    ? `月亮下一個相位：${ASPECT_ZH[moon.type]} ${POINT_ZH[moon.planet]}`
    : '月亮沒有下一個相位'
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p>
        問題宮 {chart.questionHouse} 宮・問卜者 {POINT_ZH[chart.querent]}・所問事 {POINT_ZH[chart.quesited]}
      </p>
      <p className="text-muted-foreground">{saText}</p>
      <p className="text-muted-foreground">{moonText}</p>
    </div>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-sm font-medium text-muted-foreground">{title}</h4>
      {children}
    </section>
  )
}

/** 卜卦占星盤面：徵象星、七星位置、上升與宮頭、判斷前考量。不含斷語。 */
export function HoraryChartView({ chart }: { chart: HoraryChart }) {
  const natalChart: NatalChart = {
    instant: chart.chart.instant,
    latitude: chart.chart.latitude,
    longitude: chart.chart.longitude,
    timeKnown: true,
    houseSystem: chart.chart.houseSystem,
    asc: chart.chart.asc,
    mc: chart.chart.mc,
    cusps: chart.chart.cusps,
    bodies: chart.chart.bodies as NatalChart['bodies'],
    aspects: chart.chart.aspects,
  }
  return (
    <div className="flex flex-col gap-6">
      <Block title="星盤輪">
        <NatalWheel chart={natalChart} />
      </Block>
      <Block title="徵象星">
        <Significators chart={chart} />
      </Block>
      <Block title="七星位置">
        <PlanetTable chart={chart} />
      </Block>
      <Block title="上升與宮頭">
        <Angles chart={chart} />
      </Block>
      <Block title="判斷前考量">
        <ConsiderationList chart={chart} />
      </Block>
    </div>
  )
}
