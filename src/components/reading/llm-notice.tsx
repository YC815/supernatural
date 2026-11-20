/** 後端回 503（沒設定 LLM）時，解讀區顯示的降級說明。盤面與原典照常。 */
export function LlmNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div role="note" className="flex flex-col gap-1 text-base leading-relaxed text-muted-foreground">
      <p className="font-medium text-foreground">這次的白話解讀沒做出來，盤面和原典都還在。</p>
      {!compact && process.env.NODE_ENV === 'development' && (
        <p className="text-sm">
          開發提示：在專案根目錄的 <code>.env.local</code> 填入 <code>LLM_PROVIDER</code> 與對應的 key，重啟後重新整理。
          說明見 README「設定 LLM」。
        </p>
      )}
    </div>
  )
}
