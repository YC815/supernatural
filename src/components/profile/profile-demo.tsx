'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { describePreview, formatCoords, showLocal, solarToLunarFields } from './logic'
import type { ProfileDraft } from './logic'
import { ProfileForm } from './profile-form'

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="w-24 shrink-0 text-xs text-muted-foreground sm:pt-0.5">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  )
}

function lunarText(date: string): string {
  const l = solarToLunarFields(date)
  return `農曆 ${l.year} 年${l.leap ? '閏' : ''} ${l.month} 月 ${l.day} 日`
}

function Summary({ draft }: { draft: ProfileDraft }) {
  const { raw, birth } = draft
  const p = describePreview(raw, birth)
  return (
    <dl className="step-enter flex flex-col gap-3 rounded-lg border border-border p-4">
      <Item label="姓名">{draft.name || '（未填）'}</Item>
      <Item label="公曆生日">
        <span className="tabular-nums">{raw.date}</span>
        {raw.calendar === 'lunar' && (
          <span className="ml-2 text-muted-foreground">（輸入為{lunarText(raw.date)}）</span>
        )}
      </Item>
      <Item label="出生時間">
        {raw.time ? <span className="tabular-nums">{raw.time}</span> : '時辰不詳'}
      </Item>
      <Item label="出生地">
        {raw.city}
        <span className="ml-2 text-muted-foreground">
          {formatCoords(raw.latitude, raw.longitude)}　{raw.timezone}
        </span>
      </Item>
      <Item label="性別">{raw.gender === 'male' ? '男' : '女'}</Item>
      {p.timeKnown && (
        <>
          <Item label="當地民用時間">
            <span className="tabular-nums">{showLocal(p.civil)}</span>
            {p.dst && <span className="ml-2">（{p.dst}）</span>}
          </Item>
          <Item label="真太陽時">
            <span className="tabular-nums">{showLocal(p.trueSolar)}</span>
            <span className="ml-2 text-muted-foreground">{p.solarDiff}</span>
          </Item>
        </>
      )}
    </dl>
  )
}

/** 示範頁：送出後只顯示摘要。儲存層之後由主線接上。 */
export function ProfileDemo() {
  const [draft, setDraft] = useState<ProfileDraft | null>(null)
  const [editing, setEditing] = useState(true)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)

  // 切換編輯／摘要後，焦點落在標題（首次載入不搶焦點）。
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    headingRef.current?.focus()
  }, [editing])

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 px-5 py-10 sm:py-16">
      <header className="flex flex-col gap-1">
        <p className="text-xs tracking-widest text-muted-foreground">個人檔案</p>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-semibold outline-none focus-visible:underline"
        >
          {editing ? '出生資料' : '已收到'}
        </h2>
      </header>
      <div key={String(editing)} className="step-enter">
        {editing ? (
          <ProfileForm
            initial={draft ?? undefined}
            submitLabel="產生摘要"
            onSubmit={(d) => {
              setDraft(d)
              setEditing(false)
            }}
          />
        ) : (
          draft && (
            <div className="flex flex-col gap-6">
              <Summary draft={draft} />
              <details className="text-sm">
                <summary className="min-h-11 cursor-pointer py-2 text-muted-foreground">看原始資料（JSON）</summary>
                <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(draft, null, 2)}</pre>
              </details>
              <Button variant="outline" className="h-11 min-h-11 text-base" onClick={() => setEditing(true)}>
                回去修改
              </Button>
            </div>
          )
        )}
      </div>
    </main>
  )
}
