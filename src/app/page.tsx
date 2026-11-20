import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PRINCIPLES = [
  {
    title: '排盤由程式算',
    body: '四柱、星曆、宮位、卦象都由確定性的程式產生，同樣的輸入與 seed 一定得到同樣的盤。',
  },
  {
    title: '原典照原文',
    body: '周易、塔羅牌義、觀音籤詩、占星斷語都附出處，原文一字不改，白話譯文另行標示。',
  },
  {
    title: 'LLM 只解讀',
    body: 'LLM 不排盤、不選卦、不編斷語，每個論點都附引用，點了就能回到原典。矛盾會攤開，不會抹平。',
  },
] as const

const METHODS = [
  { group: '看事（每問一次）', items: '易經、梅花易數、塔羅、籤詩擲筊、卜卦占星' },
  { group: '看人（存成個人檔案）', items: '八字、紫微斗數、西洋占星本命盤、生命靈數' },
] as const

const DEMOS = [
  { href: '/iching', label: '只起易經' },
  { href: '/tarot', label: '只抽塔羅' },
  { href: '/qian', label: '只求籤' },
] as const

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-12 px-5 py-12 sm:py-20">
      <section className="flex flex-col gap-5">
        <h1 className="text-4xl font-semibold tracking-tight">Supernatural</h1>
        <p className="max-w-xl text-lg leading-8 text-muted-foreground">
          九套中西術數，一次問事。不求準，求忠實呈現每一套，再把它們的共識與矛盾一起攤開給你看。
        </p>
        <Link href="/ask" className={cn(buttonVariants(), 'h-12 min-h-12 w-fit px-8 text-base')}>
          問一件事
        </Link>
      </section>

      <section aria-labelledby="principles" className="flex flex-col gap-5">
        <h2 id="principles" className="text-sm font-medium text-muted-foreground">
          怎麼運作
        </h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="flex flex-col gap-2 rounded-xl border border-border p-4">
              <h3 className="font-medium">{p.title}</h3>
              <p className="text-sm leading-7 text-muted-foreground">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="methods" className="flex flex-col gap-4">
        <h2 id="methods" className="text-sm font-medium text-muted-foreground">
          九套術數
        </h2>
        <dl className="flex flex-col gap-3">
          {METHODS.map((m) => (
            <div key={m.group} className="flex flex-col gap-1">
              <dt className="text-sm font-medium">{m.group}</dt>
              <dd className="text-sm text-muted-foreground">{m.items}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          想讓命盤一起參與？先到{' '}
          <Link href="/profiles" className="underline underline-offset-4">
            命盤
          </Link>{' '}
          填一次出生資料。沒填也能問事。
        </p>
      </section>

      <section aria-labelledby="demos" className="flex flex-col gap-3">
        <h2 id="demos" className="text-sm font-medium text-muted-foreground">
          只玩一套
        </h2>
        <ul className="flex flex-wrap gap-2">
          {DEMOS.map((d) => (
            <li key={d.href}>
              <Link
                href={d.href}
                className={cn(buttonVariants({ variant: 'outline' }), 'h-11 min-h-11 px-4')}
              >
                {d.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
