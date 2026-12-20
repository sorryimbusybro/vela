import { Image as ImageIcon, Layers, Rss, Sparkles, SquarePlay } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { ChipLink, ChipRow } from '../../components/ui/Chip'
import { EmptyState } from '../../components/ui/EmptyState'
import { Tabs } from '../../components/ui/Tabs'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { MOOD_ICONS } from '../../lib/moodIcons'

function isHomeTab(value: string | null): value is HomeTab {
  return HOME_TABS.some((tab) => tab.id === value)
}

function isMood(value: string | null): value is MoodId {
  return MOODS.some((mood) => mood.id === value)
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
    id: item.id,
    label: item.label,
    active: item.id === tab,
    to: item.id === 'mix' ? '/' : `/?tab=${item.id}`,
  }))

  return (
    <section className="mx-auto w-full max-w-[600px]">
      <h1 className="sr-only">Home</h1>
      <header className="sticky top-[calc(56px+env(safe-area-inset-top))] z-20 border-b border-line bg-bg/95 backdrop-blur-md md:top-14 xl:top-16">
        <div className="px-2 md:px-0">
          <Tabs items={tabs} label="Home feeds" />
        </div>
        {tab === 'mix' ? (
          <ChipRow label="Moods" className="pt-1 md:px-0 md:pb-3">
            <ChipLink to="/" selected={mood === null} icon={Sparkles}>
              For you
            </ChipLink>
            {MOODS.map((item) => (
              <ChipLink
                key={item.id}
                to={`/?tab=mix&mood=${item.id}`}
                selected={mood === item.id}
                icon={MOOD_ICONS[item.id]}
              >
                {item.label}
              </ChipLink>
            ))}
          </ChipRow>
        ) : null}
      </header>

      {tab === 'mix' && moodMeta ? (
        <EmptyState
          icon={MOOD_ICONS[moodMeta.id]}
          title="This mood is quiet"
          help={`Not enough items for ${moodMeta.label} yet. Try another mood.`}
          action={
            <ButtonLink to="/" variant="secondary" size="sm">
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
