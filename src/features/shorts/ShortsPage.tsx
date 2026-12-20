import { ArrowLeft, Clapperboard, Search } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconLink } from '../../components/ui/IconButton'
import { Tabs } from '../../components/ui/Tabs'
import { SHORTS_TABS, type ShortsTab } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'

function isShortsTab(value: string | null): value is ShortsTab {
  return SHORTS_TABS.some((tab) => tab.id === value)
}

export function ShortsPage() {
  usePageTitle('Shorts')
  const { id } = useParams()
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: ShortsTab = isShortsTab(tabParam) ? tabParam : 'foryou'
  const tabs = SHORTS_TABS.map((item) => ({
    id: item.id,
    label: item.label,
    active: item.id === tab,
    to: item.id === 'foryou' ? '/shorts' : `/shorts?tab=${item.id}`,
  }))

  return (
    <section className="relative flex min-h-dvh flex-col md:min-h-[calc(100dvh-56px)] xl:min-h-[calc(100dvh-64px)]">
      <div className="absolute inset-x-0 top-0 z-20 grid grid-cols-[44px_1fr_44px] items-center px-2 pt-[calc(env(safe-area-inset-top)+8px)] md:hidden">
        <IconLink to="/" label="Back to Home">
          <ArrowLeft size={24} aria-hidden="true" />
        </IconLink>
        <Tabs items={tabs} label="Shorts feeds" variant="inline" equal={false} className="justify-center border-b-0" />
        <IconLink to="/search" label="Search">
          <Search size={24} aria-hidden="true" />
        </IconLink>
      </div>

      <div className="hidden justify-center border-b border-line px-4 py-1 md:flex">
        <Tabs items={tabs} label="Shorts feeds" variant="inline" equal={false} className="justify-center border-b-0" />
      </div>

      <div className="flex flex-1 items-center justify-center">
        {id ? (
          <EmptyState
            icon={Clapperboard}
            title="This short is not here yet"
            help="The Shorts feed is not built yet. When it lands, this link will open the video."
            action={<ButtonLink to="/shorts">Go to Shorts</ButtonLink>}
          />
        ) : (
          <EmptyState
            icon={Clapperboard}
            title="No shorts yet"
            help="The swipe feed is not built yet. Vertical videos will play here, one per screen."
          />
        )}
      </div>
    </section>
  )
}
