'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import type { DivinationListItem, DivinationListResponse } from '@/app/api/contracts'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { deleteDivination } from '@/components/reading/api'
import { LoadError, ListSkeleton } from '@/components/profile/status'
import { EmptyState } from '@/components/home/empty-state'

type ListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: DivinationListItem[] }

async function fetchList(): Promise<DivinationListItem[]> {
  const res = await fetch('/api/divinations')
  if (!res.ok) throw new Error('讀不到紀錄，再試一次？')
  return (await res.json()) as DivinationListResponse
}

function dayKey(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function relativeDay(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86400000)
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  if (diff > 1 && diff < 7) return `${diff} 天前`
  return d.toLocaleDateString('zh-TW', { year: 'numeric', month: 'long', day: 'numeric' })
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const rel = relativeDay(iso)
  if (rel === '今天' || rel === '昨天') {
    return `${rel} ${d.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}`
  }
  return rel
}

function groupByDay(items: DivinationListItem[]): { key: string; label: string; items: DivinationListItem[] }[] {
  const groups: { key: string; label: string; items: DivinationListItem[] }[] = []
  const map = new Map<string, DivinationListItem[]>()
  for (const it of items) {
    const k = dayKey(it.question.askedAt || it.createdAt)
    if (!map.has(k)) map.set(k, [])
    map.get(k)!.push(it)
  }
  for (const [k, v] of map) {
    groups.push({ key: k, label: relativeDay(v[0].question.askedAt || v[0].createdAt), items: v })
  }
  return groups
}

function Row({ item, onDelete }: { item: DivinationListItem; onDelete: () => void }) {
  const when = item.question.askedAt || item.createdAt
  return (
    <li className="flex items-stretch gap-3 py-5">
      <Link
        href={`/divinations/${item.id}`}
        className="-mx-2 flex min-w-0 flex-1 flex-col gap-2 rounded-sm px-2 py-1 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="line-clamp-2 text-lg">{item.question.text}</span>
        <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className={item.profileName ? 'text-foreground' : undefined}>{item.profileName ?? '未帶命盤'}</span>
          <span aria-hidden>・</span>
          <span>{item.question.topic}</span>
          <span aria-hidden>・</span>
          <span className="tabular-nums">{formatTime(when)}</span>
        </span>
      </Link>
      <Button
        type="button"
        variant="ghost"
        onClick={onDelete}
        aria-label={`刪除：${item.question.text}`}
        className="min-h-11 shrink-0 self-center px-3 text-muted-foreground"
      >
        刪除
      </Button>
    </li>
  )
}

export function HistoryList() {
  const [state, setState] = useState<ListState>({ status: 'loading' })
  const [target, setTarget] = useState<DivinationListItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const load = useCallback(() => {
    setState({ status: 'loading' })
    fetchList()
      .then((items) => setState({ status: 'ready', items }))
      .catch((err: unknown) =>
        setState({ status: 'error', message: err instanceof Error ? err.message : '讀不到紀錄，再試一次？' }),
      )
  }, [])

  useEffect(() => {
    let alive = true
    fetchList()
      .then((items) => alive && setState({ status: 'ready', items }))
      .catch((err: unknown) =>
        alive && setState({ status: 'error', message: err instanceof Error ? err.message : '讀不到紀錄，再試一次？' }),
      )
    return () => {
      alive = false
    }
  }, [])

  async function confirmDelete() {
    if (!target) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteDivination(target.id)
      const removed = target.id
      setState((s) =>
        s.status === 'ready' ? { status: 'ready', items: s.items.filter((i) => i.id !== removed) } : s,
      )
      setTarget(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : '刪除失敗，再試一次？')
    } finally {
      setDeleting(false)
    }
  }

  const groups = state.status === 'ready' ? groupByDay(state.items) : []

  return (
    <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 sm:px-8 py-10 sm:py-16">
      <header className="flex items-end justify-between gap-4">
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-[1.3]">紀錄</h1>
        <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-10 min-h-10' })}>
          問一件事
        </Link>
      </header>

      <div className="min-h-40" aria-live="polite">
        {state.status === 'loading' && (
          <div className="flex flex-col gap-3" aria-busy="true">
            <ListSkeleton rows={3} label="讀取紀錄" />
            <p className="text-sm text-muted-foreground">讀取紀錄…</p>
          </div>
        )}
        {state.status === 'error' && (
          <LoadError error={new Error(state.message)} onRetry={load} title="讀不到紀錄" />
        )}
        {state.status === 'ready' && state.items.length === 0 && (
          <EmptyState
            heading={<h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-[1.4]">還沒有問過任何事</h2>}
            description="每次問事都會存在這裡，之後可以回頭看當時的盤面、原典與解讀。"
          >
            <Link href="/ask" className={buttonVariants({ className: 'h-11 min-h-11 px-6 text-base' })}>
              問第一件事
            </Link>
          </EmptyState>
        )}
        {state.status === 'ready' && state.items.length > 0 && (
          <div className="flex flex-col gap-12">
            {groups.map((g) => (
              <section key={g.key} className="flex flex-col gap-3">
                <h2 className="tabular-nums text-sm text-muted-foreground">{g.label}</h2>
                <ul className="flex flex-col divide-y divide-border rounded-sm bg-card px-4">
                  {g.items.map((item) => (
                    <Row
                      key={item.id}
                      item={item}
                      onDelete={() => {
                        setDeleteError(null)
                        setTarget(item)
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <AlertDialog open={target !== null} onOpenChange={(open) => !open && !deleting && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>刪除這筆紀錄？</AlertDialogTitle>
            <AlertDialogDescription>
              「{target?.question.text}」連同盤面、解讀與追問都會刪除，無法復原。
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>取消</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={confirmDelete}>
              {deleting ? '刪除中…' : '確定刪除'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
