import { PageHeader } from '../../components/ui/PageHeader'
import { CatchUpEmpty } from './CatchUpEmpty'

export function CatchUpPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Catch-up" />
      <CatchUpEmpty />
    </div>
  )
}
