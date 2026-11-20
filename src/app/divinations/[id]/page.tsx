import type { Metadata } from 'next'
import { Suspense } from 'react'
import { DivinationView } from '@/components/reading/divination-view'

export const metadata: Metadata = {
  title: '占卜結果',
}

function Fallback() {
  return (
    <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-8">
      <p role="status" className="text-base text-muted-foreground">
        在翻你的紀錄，等我一下
      </p>
    </main>
  )
}

// cacheComponents：params 在 prerender 時未知，必須包在 Suspense 內再 await。
export default function DivinationPage({ params }: PageProps<'/divinations/[id]'>) {
  return (
    <Suspense fallback={<Fallback />}>
      {params.then(({ id }) => (
        <DivinationView id={id} />
      ))}
    </Suspense>
  )
}
