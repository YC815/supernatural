'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { deleteDivination } from '@/components/reading/api'

type ListState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: DivinationListItem[] }

async function fetchList(): Promise<DivinationListItem[]> {
  const res = await fetch('/api/divinations')
  if (!res.ok) throw new Error(`伺服器回應 ${res.status}`)
  return (await res.json()) as DivinationListResponse
}

const formatTime = (item: DivinationListItem) =>
  new Date(item.question.askedAt || item.createdAt).toLocaleString('zh-TW', { hour12: false })

function Empty() {
  return (
    <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
      <p className="font-medium">還沒有問過任何事</p>
      <p className="text-sm text-muted-foreground">
        每次問事都會存在這裡，之後可以回頭看當時的盤面、原典與解讀。
      </p>
      <Link href="/ask" className={buttonVariants({ className: 'h-11 min-h-11 px-6 text-base' })}>
        問第一件事
      </Link>
    </div>
  )
}

function Row({ item, onDelete }: { item: DivinationListItem; onDelete: () => void }) {
  return (
    <li className="flex items-stretch gap-2 rounded-xl border border-border">
      <Link
        href={`/divinations/${item.id}`}
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-xl p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="line-clamp-2 font-medium">{item.question.text}</span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{item.question.topic}</Badge>
          <span>{formatTime(item)}</span>
        </span>
      </Link>
      <Button
        type="button"
        variant="ghost"
        onClick={onDelete}
        aria-label={`刪除：${item.question.text}`}
        className="h-auto min-h-11 self-center px-3 text-muted-foreground"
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

  useEffect(() => {
    let alive = true
    fetchList()
      .then((items) => alive && setState({ status: 'ready', items }))
      .catch((err: unknown) =>
        alive && setState({ status: 'error', message: err instanceof Error ? err.message : '未知錯誤' }),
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
      setDeleteError(err instanceof Error ? err.message : '刪除失敗')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-10 sm:py-14">
      <header className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">紀錄</h1>
        <Link href="/ask" className={buttonVariants({ variant: 'outline', className: 'h-10 min-h-10' })}>
          問一件事
        </Link>
      </header>

      <div className="min-h-40" aria-live="polite">
        {state.status === 'loading' && (
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <p className="text-sm text-muted-foreground">讀取紀錄…</p>
          </div>
        )}
        {state.status === 'error' && (
          <p role="alert" className="text-sm text-destructive">
            讀不到紀錄：{state.message}
          </p>
        )}
        {state.status === 'ready' && state.items.length === 0 && <Empty />}
        {state.status === 'ready' && state.items.length > 0 && (
          <ul className="flex flex-col gap-3">
            {state.items.map((item) => (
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
