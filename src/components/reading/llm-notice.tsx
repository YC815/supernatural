/** 後端回 503（沒設定 LLM）時，解讀區顯示的降級說明。盤面與原典照常。 */
export function LlmNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="note"
      className="rounded-lg border border-dashed border-border bg-muted/40 p-3 text-sm text-muted-foreground"
    >
      <p className="font-medium text-foreground">尚未設定 LLM，以下只顯示排盤與原典。</p>
      {!compact && (
        <p className="mt-1">
          在專案根目錄建立 <code className="rounded bg-muted px-1">.env.local</code>，填入{' '}
          <code className="rounded bg-muted px-1">LLM_PROVIDER</code> 與對應的 key，重啟後重新整理本頁即可。
          欄位說明見 README「設定 LLM」。
        </p>
      )}
    </div>
  )
}
