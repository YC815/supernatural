'use client'

import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import type { ProfileResponse } from '@/app/api/contracts'
import type { BirthInput } from '@/core/types'
import { draftToRequest, profileToDraft, profilesApi } from './api'
import type { ProfileDraft } from './logic'
import { PageShell } from './page-shell'
import { ProfileForm } from './profile-form'
import { ListSkeleton, LoadError } from './status'
import { useLoad } from './use-load'

const BIRTH_KEYS: (keyof BirthInput)[] = [
  'instant', 'localCivil', 'trueSolar', 'timeKnown', 'latitude', 'longitude', 'timezone', 'gender', 'fullName',
]

const sameBirth = (a: BirthInput, b: BirthInput) => BIRTH_KEYS.every((k) => a[k] === b[k])

function PrivacyNote() {
  return (
    <ul className="flex flex-col gap-1.5 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
      <li>
        出生資料只存在這台機器上；產生解讀時，會送給你自己設定的 LLM 供應商。
      </li>
      <li>性別欄位因傳統規則（八字大運順逆、紫微排盤）只分男女。</li>
    </ul>
  )
}

/** 存檔 → 出生資料有變就重新排盤 → 回命盤頁。排盤失敗不擋下存檔：命盤頁會自動補排。 */
async function save(draft: ProfileDraft, existing: ProfileResponse | null): Promise<string> {
  const body = draftToRequest(draft)
  const saved = existing ? await profilesApi.update(existing.id, body) : await profilesApi.create(body)
  if (!existing || !sameBirth(existing.birth, draft.birth)) {
    await profilesApi.castNatal(saved.id).catch(() => undefined)
  }
  return saved.id
}

function Editor({ existing }: { existing: ProfileResponse | null }) {
  const router = useRouter()
  async function submit(draft: ProfileDraft) {
    const id = await save(draft, existing)
    router.push(`/profiles/${id}`)
  }
  return (
    <>
      <PrivacyNote />
      <ProfileForm
        initial={existing ? profileToDraft(existing) : undefined}
        onSubmit={submit}
        submitLabel={existing ? '儲存並重新排盤' : '儲存並排盤'}
      />
    </>
  )
}

export function NewProfile() {
  return (
    <PageShell title="新增個人檔案" back={{ href: '/profiles', label: '個人檔案' }}>
      <Editor existing={null} />
    </PageShell>
  )
}

export function EditProfile({ id }: { id: string }) {
  const load = useCallback(() => profilesApi.get(id), [id])
  const { state, reload } = useLoad(load)
  return (
    <PageShell title="編輯個人檔案" back={{ href: `/profiles/${id}`, label: '命盤' }}>
      {state.status === 'loading' && <ListSkeleton rows={4} label="載入個人檔案中" />}
      {state.status === 'error' && <LoadError error={state.error} onRetry={reload} />}
      {state.status === 'ready' && <Editor existing={state.data} />}
    </PageShell>
  )
}
