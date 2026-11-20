'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { ProfileResponse } from '@/app/api/contracts'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { profilesApi } from './api'
import { PageShell } from './page-shell'
import { ListSkeleton, LoadError } from './status'
import { birthMoment, birthPlace, genderLabel } from './summary'
import { useLoad } from './use-load'

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-14 text-center">
      <p className="text-lg font-medium">還沒有個人檔案</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        填一次出生日期、時間與出生地，就會排好八字、紫微斗數、西洋占星本命盤與生命靈數。也可以幫朋友建檔。
      </p>
      <Link href="/profiles/new" className={buttonVariants({ size: 'lg' })}>
        建立第一份檔案
      </Link>
    </div>
  )
}

function ProfileItem({ profile, onDelete }: { profile: ProfileResponse; onDelete(profile: ProfileResponse): void }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
      <Link
        id={`profile-link-${profile.id}`}
        href={`/profiles/${profile.id}`}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="truncate text-base font-medium">{profile.name}</span>
        <span className="text-sm tabular-nums">
          {birthMoment(profile)}・{genderLabel(profile.rawBirth.gender)}
        </span>
        <span className="text-xs text-muted-foreground">{birthPlace(profile)}</span>
      </Link>
      <div className="flex shrink-0 gap-3">
        <Link href={`/profiles/${profile.id}/edit`} className={buttonVariants({ variant: 'outline' })}>
          編輯
        </Link>
        <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => onDelete(profile)}>
          刪除
        </Button>
      </div>
    </li>
  )
}

function DeleteDialog({
  profile,
  onClose,
  onDeleted,
}: {
  profile: ProfileResponse | null
  onClose(): void
  onDeleted(profile: ProfileResponse): void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    if (!profile) return
    setBusy(true)
    setError(null)
    try {
      await profilesApi.remove(profile.id)
      onDeleted(profile)
    } catch (e) {
      setError(e instanceof Error ? e.message : '刪除失敗')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={profile !== null} onOpenChange={(open) => !open && !busy && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>刪除「{profile?.name}」？</AlertDialogTitle>
          <AlertDialogDescription>
            檔案與已存的命盤、解讀會一併刪除，無法復原。過去的問事紀錄會保留，但不再連到這份檔案。
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>取消</AlertDialogCancel>
          <Button variant="destructive" disabled={busy} onClick={confirm}>
            {busy ? '刪除中…' : '確認刪除'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const loadProfiles = () => profilesApi.list()

export function ProfileList() {
  const { state, reload, update } = useLoad(loadProfiles)
  const [target, setTarget] = useState<ProfileResponse | null>(null)
  const [notice, setNotice] = useState('')

  const [focusTarget, setFocusTarget] = useState<string | null>(null)

  // 刪除後 dialog 會把焦點還給已消失的按鈕，等它還完再移。
  useEffect(() => {
    if (focusTarget === null) return
    const timer = setTimeout(() => {
      const el = document.getElementById(focusTarget) ?? document.getElementById('page-title')
      el?.focus()
      setFocusTarget(null)
    }, 150)
    return () => clearTimeout(timer)
  }, [focusTarget])

  function deleted(profile: ProfileResponse) {
    if (state.status === 'ready') {
      const next = state.data[state.data.findIndex((p) => p.id === profile.id) + 1]
      setFocusTarget(next ? `profile-link-${next.id}` : 'page-title')
    }
    update((list) => list.filter((p) => p.id !== profile.id))
    setNotice(`已刪除「${profile.name}」`)
    setTarget(null)
  }

  return (
    <PageShell
      title="個人檔案"
      back={{ href: '/', label: '首頁' }}
      actions={
        <Link href="/profiles/new" className={buttonVariants()}>
          新增檔案
        </Link>
      }
    >
      <p aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {notice}
      </p>
      {state.status === 'loading' && <ListSkeleton label="載入個人檔案中" />}
      {state.status === 'error' && <LoadError error={state.error} onRetry={reload} />}
      {state.status === 'ready' && state.data.length === 0 && <EmptyState />}
      {state.status === 'ready' && state.data.length > 0 && (
        <ul className="flex flex-col gap-3">
          {state.data.map((p) => (
            <ProfileItem key={p.id} profile={p} onDelete={setTarget} />
          ))}
        </ul>
      )}
      <DeleteDialog profile={target} onClose={() => setTarget(null)} onDeleted={deleted} />
    </PageShell>
  )
}
