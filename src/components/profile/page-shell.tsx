import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** 看人頁面共用外框：回上一層連結＋標題。 */
export function PageShell({
  title,
  back,
  actions,
  wide = false,
  children,
}: {
  title: ReactNode
  back: { href: string; label: string }
  actions?: ReactNode
  /** 命盤頁用 max-w-5xl；表單與列表預設 max-w-2xl。 */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <main id="main" className={`mx-auto flex w-full flex-1 flex-col gap-12 px-4 py-8 sm:gap-16 sm:px-8 ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}>
      <header className="flex flex-col gap-5">
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 id="page-title" tabIndex={-1} className="min-w-0 font-serif text-4xl font-semibold leading-[1.3] break-words outline-none sm:text-5xl">{title}</h1>
          {actions}
        </div>
      </header>
      {children}
    </main>
  )
}
