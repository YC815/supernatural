import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-8 px-5 py-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Supernatural</h1>
        <p className="text-muted-foreground">
          排盤由程式算，原典照原文呈現。先從易經三錢起卦開始。
        </p>
      </div>
      <Link href="/iching" className={cn(buttonVariants(), 'h-11 min-h-11 w-fit px-6 text-base')}>
        起一卦
      </Link>
    </main>
  )
}
