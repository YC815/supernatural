'use client'

import { Download, Loader2, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; file: File; url: string }
  | { status: 'error'; message: string }

const canShareFile = (file: File) =>
  typeof navigator !== 'undefined' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

function download(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/**
 * 一鍵做分享圖：按鈕 → build()（LLM 濃縮＋畫圖）→ 預覽。
 * 分享要在預覽裡再按一次：等 LLM 的幾秒會讓瀏覽器的「使用者手勢」過期，直接呼叫 navigator.share 會被擋。
 * 要讓舊圖作廢（例如重新整合），由外層換 key。
 */
export function ShareDialogButton({
  label,
  title,
  description,
  alt,
  shareTitle,
  disabledReason,
  build,
}: {
  label: string
  title: string
  description: string
  alt: string
  shareTitle: string
  /** 有值就停用按鈕，並用這句說明 */
  disabledReason?: string
  build: () => Promise<File>
}) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const [open, setOpen] = useState(false)
  const url = state.status === 'ready' ? state.url : null

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  const run = async () => {
    setState({ status: 'loading' })
    try {
      const file = await build()
      setState({ status: 'ready', file, url: URL.createObjectURL(file) })
    } catch (err) {
      setState({ status: 'error', message: err instanceof Error ? err.message : '做圖失敗' })
    }
  }

  // 每次打開都重畫：摘要伺服器端有快取，重畫只花畫布時間；留舊圖會讓名字、日期等頁面資料過期
  const make = () => {
    setOpen(true)
    if (state.status !== 'loading') void run()
  }

  const share = async (file: File) => {
    try {
      await navigator.share({ files: [file], title: shareTitle })
    } catch (err) {
      // 使用者自己取消不算錯；其他失敗退回下載
      if (err instanceof DOMException && err.name === 'AbortError') return
      download(file)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 min-h-11 text-base"
        disabled={Boolean(disabledReason)}
        title={disabledReason}
        onClick={make}
      >
        <Share2 aria-hidden />
        {label}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <div className="mx-auto aspect-[9/16] w-full max-w-[min(100%,calc((100dvh-16rem)*9/16))] overflow-hidden rounded-sm border border-border bg-background">
            {state.status === 'ready' && (
              // eslint-disable-next-line @next/next/no-img-element -- blob URL，next/image 用不上
              <img src={state.url} alt={alt} className="size-full object-contain" />
            )}
            {state.status === 'loading' && (
              <p role="status" className="flex size-full items-center justify-center gap-2 p-6 text-center text-base text-muted-foreground">
                <Loader2 aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
                在把結果濃縮成一張圖
              </p>
            )}
            {state.status === 'error' && (
              <div role="alert" className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-base">{state.message}</p>
                <Button type="button" variant="outline" onClick={run} className="h-11 min-h-11">
                  再試一次
                </Button>
              </div>
            )}
          </div>
          {state.status === 'ready' && (
            <DialogFooter>
              <Button type="button" variant="outline" className="h-11 min-h-11 text-base" onClick={() => download(state.file)}>
                <Download aria-hidden />
                下載圖片
              </Button>
              {canShareFile(state.file) && (
                <Button type="button" className="h-11 min-h-11 text-base" onClick={() => share(state.file)}>
                  <Share2 aria-hidden />
                  分享
                </Button>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
