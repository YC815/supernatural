'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Suspense } from 'react'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/', label: '我' },
  { href: '/ask', label: '問事' },
  { href: '/profiles', label: '命盤' },
  { href: '/history', label: '紀錄' },
] as { href: string; label: string; also?: string }[]

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-1">
      {LINKS.map((link) => {
        const current =
          pathname === link.href ||
          pathname === link.also ||
          (link.href !== '/' && pathname?.startsWith(`${link.href}/`))
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'inline-flex h-11 min-h-11 items-center rounded-md px-3 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring',
                current
                  ? 'bg-muted font-medium text-foreground underline decoration-2 underline-offset-8'
                  : 'text-muted-foreground',
              )}
            >
              {link.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function ActiveLinks() {
  return <NavLinks pathname={usePathname()} />
}

export function SiteNav() {
  return (
    <header className="border-b border-border">
      <nav
        aria-label="主要導覽"
        className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-3 sm:px-5"
      >
        <Link
          href="/"
          className="inline-flex h-11 min-h-11 items-center rounded-md px-2 font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          Supernatural
        </Link>
        <Suspense fallback={<NavLinks pathname={null} />}>
          <ActiveLinks />
        </Suspense>
      </nav>
    </header>
  )
}
