import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** 看人頁面共用外框：回上一層連結＋標題。 */
export function PageShell({
  title,
  back,
  actions,
  children,
}: {
  title: ReactNode
  back: { href: string; label: string }
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-col gap-3">
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          <ChevronLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 id="page-title" tabIndex={-1} className="min-w-0 text-2xl font-semibold break-words outline-none">{title}</h1>
          {actions}
        </div>
      </header>
      {children}
    </main>
  )
}
