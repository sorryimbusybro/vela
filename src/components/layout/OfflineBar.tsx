import { useOnline } from '../../hooks/useOnline'

export function OfflineBar() {
  const online = useOnline()

  if (online) return null

  return (
    <div role="status" className="flex h-8 items-center justify-center border-b border-line bg-surface-2 px-4 text-meta text-text-2">
      You are offline. Saved items still open.
    </div>
  )
}
