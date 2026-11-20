import { cn } from '@/lib/utils'

/** 首頁與歷史共用的空狀態容器。 */
export function EmptyState({
  heading,
  description,
  children,
  className,
}: {
  heading: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-start gap-4', className)}>
      {heading}
      {description && <p className="leading-8 text-muted-foreground">{description}</p>}
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  )
}
