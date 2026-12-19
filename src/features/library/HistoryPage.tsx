import { History } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function HistoryPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="History" />
      <EmptyState icon={History} title="No history yet" help="Videos you watch will be listed here." />
    </div>
  )
}
