import { Badge } from '@/components/ui/badge'
import type { Fact } from '@/core/types'
import { translateFact } from '@/data/translations'
import { cn } from '@/lib/utils'

/** DOM id，讓解讀裡的引用可以捲到對應的原典。 */
export const factDomId = (id: string) => `fact-${id}`

/** 原典斷語清單：出處、吉凶、原文、白話譯文（LLM 譯，標示之）。 */
export function FactList({ facts, highlight }: { facts: Fact[]; highlight?: string | null }) {
  return (
    <ol className="flex flex-col gap-7">
      {facts.map((fact) => {
        const translation = translateFact(fact.id)
        return (
          <li
            key={fact.id}
            id={factDomId(fact.id)}
            tabIndex={-1}
            className={cn(
              'flex scroll-mt-24 flex-col gap-2 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-primary',
              highlight === fact.id && 'bg-primary/10 outline-2 outline-offset-8 outline-primary/40',
            )}
          >
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>{fact.source}</span>
              {fact.polarity && <Badge variant="outline">{fact.polarity}</Badge>}
            </div>
            <p className="font-serif max-w-prose text-lg leading-8 tracking-wide whitespace-pre-line text-foreground/90">
              {fact.statement}
            </p>
            {translation && (
              <p className="max-w-prose text-sm leading-7 whitespace-pre-line text-muted-foreground">
                <span className="mr-2 text-xs">白話譯文</span>
                {translation}
              </p>
            )}
          </li>
        )
      })}
    </ol>
  )
}
