import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Stage1 } from '@/llm/schemas'
import type { InterpretState } from './use-natal'

function Result({ stage }: { stage: Stage1 }) {
  return (
    <div className="flex flex-col gap-5">
      <p className="reading font-medium">{stage.verdict}</p>
      <ul className="flex flex-col gap-4">
        {stage.points.map((point, i) => (
          <li key={i} className="reading">
            {point.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Loading() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-base text-muted-foreground">解讀產生中，通常要十幾秒…</p>
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  )
}

function Unconfigured() {
  return (
    <Alert role="status">
      <AlertTitle>這裡暫時沒有白話解讀</AlertTitle>
      <AlertDescription>
        <p>先看下面的盤面和原典斷語就好。</p>
        {process.env.NODE_ENV === 'development' && <p>開發者：尚未設定 LLM，見 README「設定 LLM」。</p>}
      </AlertDescription>
    </Alert>
  )
}

function Failed({ message, onRetry }: { message: string; onRetry(): void }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>解讀失敗</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
          重試
        </Button>
      </AlertDescription>
    </Alert>
  )
}

/**
 * 白話解讀區。固定最小高度，從「產生中」換成結果時版面不跳；
 * aria-live 讓螢幕閱讀器在狀態改變時播報。
 */
export function Interpretation({
  state,
  onRetry,
}: {
  state: InterpretState
  onRetry(): void
}) {
  return (
    <div aria-live="polite" aria-busy={state.status === 'loading'} className="min-h-44">
      {state.status === 'loading' && <Loading />}
      {state.status === 'unconfigured' && <Unconfigured />}
      {state.status === 'error' && <Failed message={state.message} onRetry={onRetry} />}
      {state.status === 'ready' && <Result stage={state.stage} />}
    </div>
  )
}
