import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { Fact } from '@/core/types'
import type { Stage1 } from '@/llm/schemas'
import type { InterpretState } from './use-natal'

function CitationButton({ factId, source, onCite }: { factId: string; source: string | undefined; onCite(id: string): void }) {
  if (!source) return <span className="text-xs text-muted-foreground">[{factId}]</span>
  return (
    <Button
      variant="outline"
      size="xs"
      className="max-w-[14rem] min-w-0 justify-start"
      aria-label={`查看原典：${source}`}
      onClick={() => onCite(factId)}
    >
      <span className="truncate">{source}</span>
    </Button>
  )
}

function Result({ stage, facts, onCite }: { stage: Stage1; facts: Fact[]; onCite(id: string): void }) {
  const sourceOf = (id: string) => facts.find((f) => f.id === id)?.source
  return (
    <div className="flex flex-col gap-5">
      <p className="text-base leading-8 font-medium">{stage.verdict}</p>
      <ul className="flex flex-col gap-4">
        {stage.points.map((point, i) => (
          <li key={i} className="flex flex-col gap-2">
            <p className="text-sm leading-7">{point.text}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="引用的原典">
              {point.factIds.map((id) => (
                <CitationButton key={id} factId={id} source={sourceOf(id)} onCite={onCite} />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Loading() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">解讀產生中，通常要十幾秒…</p>
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-4/6" />
    </div>
  )
}

function Unconfigured() {
  return (
    <Alert role="status">
      <AlertTitle>尚未設定 LLM</AlertTitle>
      <AlertDescription>尚未設定 LLM，以下只顯示排盤與原典。設定方式見 README「設定 LLM」。</AlertDescription>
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
  facts,
  onCite,
  onRetry,
}: {
  state: InterpretState
  facts: Fact[]
  onCite(id: string): void
  onRetry(): void
}) {
  return (
    <div aria-live="polite" aria-busy={state.status === 'loading'} className="min-h-44">
      {state.status === 'loading' && <Loading />}
      {state.status === 'unconfigured' && <Unconfigured />}
      {state.status === 'error' && <Failed message={state.message} onRetry={onRetry} />}
      {state.status === 'ready' && <Result stage={state.stage} facts={facts} onCite={onCite} />}
    </div>
  )
}
