import { Image as ImageIcon, Layers, Rss, SquarePlay } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { TabNav } from '../../components/ui/TabNav'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { MOOD_ICONS } from '../../lib/moodIcons'

function isHomeTab(value: string | null): value is HomeTab {
  return HOME_TABS.some((tab) => tab.id === value)
}

function isMood(value: string | null): value is MoodId {
  return MOODS.some((mood) => mood.id === value)
}

function chipClass(active: boolean): string {
  return cn(
    'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-meta transition-colors duration-[120ms] ease-out',
    active
      ? 'border-accent bg-accent-soft font-semibold text-accent'
      : 'border-transparent bg-surface-2 font-medium text-text hover:bg-surface-3',
  )
}

export function HomePage() {
  usePageTitle('Home')
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: HomeTab = isHomeTab(tabParam) ? tabParam : 'mix'
  const moodParam = params.get('mood')
  const mood = tab === 'mix' && isMood(moodParam) ? moodParam : null
  const moodMeta = mood ? MOODS.find((item) => item.id === mood) : null

  const tabs = HOME_TABS.map((item) => ({
    label: item.label,
    active: item.id === tab,
    to: item.id === 'mix' ? '/' : `/?tab=${item.id}`,
  }))

  return (
    <section className="mx-auto w-full max-w-[600px]">
      <h1 className="sr-only">Home</h1>
      <header className="sticky top-[calc(52px+env(safe-area-inset-top))] z-20 border-b border-line bg-bg/95 backdrop-blur md:top-14 xl:top-16">
        <div className="px-4 md:px-0">
          <TabNav items={tabs} label="Home feeds" />
        </div>
        {tab === 'mix' ? (
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pb-3 md:px-0">
            <Link to="/" aria-current={mood === null ? 'page' : undefined} className={chipClass(mood === null)}>
              For you
            </Link>
            {MOODS.map((item) => {
              const Icon = MOOD_ICONS[item.id]
              const active = mood === item.id
              return (
                <Link
                  key={item.id}
                  to={`/?tab=mix&mood=${item.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={chipClass(active)}
                >
                  <Icon size={16} strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ) : null}
      </header>

      {tab === 'mix' && moodMeta ? (
        <EmptyState
          icon={MOOD_ICONS[moodMeta.id]}
          title="This mood is quiet"
          help={`Not enough items for ${moodMeta.label} yet. Try another mood.`}
          action={
            <ButtonLink to="/" variant="secondary">
              For you
            </ButtonLink>
          }
        />
      ) : null}
      {tab === 'mix' && !moodMeta ? (
        <EmptyState
          icon={Layers}
          title="No content yet"
          help="The Mix feed will bring shorts, posts and videos together here."
        />
      ) : null}
      {tab === 'posts' ? (
        <EmptyState icon={ImageIcon} title="No posts yet" help="Photo posts and stories will show up here." />
      ) : null}
      {tab === 'videos' ? (
        <EmptyState
          icon={SquarePlay}
          title="No videos yet"
          help="Long videos, channels and playlists will live here."
        />
      ) : null}
      {tab === 'subscribed' ? (
        <EmptyState
          icon={Rss}
          title="No subscriptions yet"
          help="Follow channels to see their newest uploads here."
        />
      ) : null}
    </section>
  )
}
