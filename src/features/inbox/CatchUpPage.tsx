import { PageHeader } from '../../components/ui/PageHeader'
import { CatchUpList } from './CatchUpList'

/** /catchup: full page view of new uploads from the people you follow. */
export function CatchUpPage() {
  return (
    <div className="mx-auto w-full max-w-[680px] pb-8">
      <PageHeader
        title="Catch-up"
        description="New uploads from people you follow. Opening one marks it seen, so the count goes down as you go."
      />
      <CatchUpList />
    </div>
  )
}
