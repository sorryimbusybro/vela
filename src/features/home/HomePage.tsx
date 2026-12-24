import { CircleAlert, Image as ImageIcon, Layers, RefreshCw, Rss, SquarePlay } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { MoodTabs } from '../../components/ui/MoodTabs'
import { Tabs } from '../../components/ui/Tabs'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { dayGroupLabel, dayKey } from '../../lib/time'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { showChrome, useChromeHidden } from '../../lib/scrollChrome'
import { rankMix, rankPosts, rankSubscribed, rankVideos } from '../../lib/rank'
import { useAppState } from '../../store/appStore'
import { getAllContent, getSessionUser, isStoryExpired } from '../../store/selectors'
import type { ContentItem, Mood } from '../../types/models'
import { ClipCard } from './ClipCard'
import { FeedSkeleton } from './FeedSkeleton'
import { PostCard } from './PostCard'
import { StoriesTray } from './StoriesTray'
import { StoryViewer } from './StoryViewer'
import { usePullToRefresh } from './usePullToRefresh'

function isHomeTab(value: string | null): value is HomeTab {
  return HOME_TABS.some((tab) => tab.id === value)
}

function isMood(value: string | null): value is MoodId {
  return MOODS.some((mood) => mood.id === value)
}

function homeHref(tab: HomeTab, mood: MoodId | null): string {
  const query = new URLSearchParams()
  if (tab !== 'mix') query.set('tab', tab)
  if (mood) query.set('mood', mood)
  const search = query.toString()
  return search ? `/?${search}` : '/'
}

function FeedItem({ item, eager }: { item: ContentItem; eager: boolean }) {
  if (item.kind === 'post') return <PostCard item={item} eager={eager} />
  if (item.kind === 'short' || item.kind === 'video') return <ClipCard item={item} />
  return null
}

export function HomePage() {
  usePageTitle('Home')
  const state = useAppState()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: HomeTab = isHomeTab(tabParam) ? tabParam : 'mix'
  const moodParam = params.get('mood')
  const mood: MoodId | null = isMood(moodParam) ? moodParam : null
  const moodMeta = mood ? MOODS.find((item) => item.id === mood) : null
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState(false)
  const [storyIndex, setStoryIndex] = useState<number | null>(null)
  const chromeHidden = useChromeHidden()

  // The feed data lives on this device, so a first load works offline too. The offline bar
  // explains the state; only a manual refresh while offline shows the error and Retry state.
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 420)
    return () => window.clearTimeout(timer)
  }, [])

  const retry = useCallback(() => {
    setFeedError(false)
    setLoading(true)
    window.setTimeout(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) setFeedError(true)
      setLoading(false)
    }, 420)
  }, [])

  const refresh = () => {
    setLoading(true)
    window.setTimeout(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) setFeedError(true)
      setLoading(false)
    }, 620)
  }

  const pull = usePullToRefresh({ onRefresh: refresh, disabled: loading })

  const items = useMemo(() => getAllContent(state), [state])
  const stories = useMemo(() => {
    const list = items.filter((item) => item.kind === 'story' && !isStoryExpired(state, item))
    return [...list].sort(
      (a, b) => Number(b.authorId === me.id) - Number(a.authorId === me.id) || b.createdAt.localeCompare(a.createdAt),
    )
  }, [items, me.id, state])
  const followedIds = useMemo(
    () => state.follows.filter((follow) => follow.userId === me.id).map((follow) => follow.targetId),
    [state.follows, me.id],
  )
  const ownIds = useMemo(() => state.uploads.map((item) => item.id), [state.uploads])

  const feed = useMemo(() => {
    const selectedMood = mood as Mood | null
    if (tab === 'posts') return rankPosts(items, { mood: selectedMood, followedIds, ownIds, notInterested: state.notInterested })
    if (tab === 'videos') return rankVideos(items, { mood: selectedMood, ownIds, notInterested: state.notInterested })
    if (tab === 'subscribed') return rankSubscribed(items, { mood: selectedMood, followedIds, notInterested: state.notInterested })
    return rankMix(items, {
      mood: selectedMood,
      followedIds,
      seen: state.seen,
      notInterested: state.notInterested,
      ownIds,
    })
  }, [tab, items, mood, followedIds, ownIds, state.seen, state.notInterested])

  const groups = useMemo(() => {
    if (tab !== 'subscribed') return []
    const map = new Map<string, ContentItem[]>()
    for (const item of feed) {
      const day = dayKey(new Date(item.createdAt))
      const list = map.get(day)
      if (list) list.push(item)
      else map.set(day, [item])
    }
    return Array.from(map.entries()).map(([day, groupItems]) => ({ day, label: dayGroupLabel(day), items: groupItems }))
  }, [tab, feed])

  const tabs = HOME_TABS.map((item) => ({
    id: item.id,
    label: item.label,
    active: item.id === tab,
    to: homeHref(item.id, mood),
  }))

  const empty = (() => {
    if (moodMeta) {
      const copy: Record<HomeTab, string> = {
        mix: 'Nothing in this mood right now. Try another mood or clear the filter.',
        posts: 'No posts in this mood. Try another mood or clear the filter.',
        videos: 'No videos in this mood. Try another mood or clear the filter.',
        subscribed: 'No posts from people you follow in this mood. Try another mood or another tab.',
      }
      return {
        icon: MOOD_ICONS[moodMeta.id],
        title: `${moodMeta.label} is quiet here`,
        help: copy[tab],
        action: (
          <ButtonLink to={homeHref(tab, null)} variant="secondary" size="sm">
            Clear mood
          </ButtonLink>
        ),
      }
    }
    if (tab === 'subscribed') {
      return {
        icon: Rss,
        title: 'No subscriptions yet',
        help: 'Follow people to see their newest posts here.',
        action: (
          <ButtonLink to="/" variant="secondary" size="sm">
            Back to Mix
          </ButtonLink>
        ),
      }
    }
    if (tab === 'videos') {
      return { icon: SquarePlay, title: 'No videos yet', help: 'Long videos will show up here.' }
    }
    if (tab === 'posts') {
      return { icon: ImageIcon, title: 'No posts yet', help: 'Photo posts will show up here.' }
    }
    return { icon: Layers, title: 'No content yet', help: 'Posts, shorts and videos will show up here.' }
  })()

  return (
    <section className="mx-auto w-full max-w-[600px]" {...pull.handlers}>
      <h1 className="sr-only">Home</h1>
      <header
        onFocusCapture={showChrome}
        style={{ transform: chromeHidden ? 'translateY(calc(-100% - var(--topbar-h)))' : 'translateY(0)' }}
        className={cn(
          'sticky top-[var(--topbar-h)] z-20 border-b border-line bg-bg transition-transform duration-200 ease-out will-change-transform',
          chromeHidden && 'pointer-events-none',
        )}
      >
        <div className="px-2 md:px-0">
          <Tabs items={tabs} label="Home feeds" />
        </div>
        <MoodTabs active={mood} hrefFor={(next) => homeHref(tab, next)} className="pb-1 md:px-0" />
      </header>

      <div
        aria-live="polite"
        className="flex items-center justify-center overflow-hidden text-meta text-text-2"
        style={{ height: pull.distance, transition: pull.distance === 0 ? 'height 160ms ease-out' : undefined }}
      >
        {pull.distance > 0 ? (
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={pull.refreshing ? 'animate-spin-slow' : undefined}
              style={pull.refreshing ? undefined : { transform: `rotate(${Math.min(180, (pull.distance / 64) * 180)}deg)` }}
            />
            {pull.refreshing ? 'Refreshing…' : pull.ready ? 'Release to refresh' : 'Pull to refresh'}
          </span>
        ) : null}
      </div>

      {loading ? (
        <div aria-busy="true">
          <span className="sr-only" role="status">
            Loading feed
          </span>
          <FeedSkeleton />
        </div>
      ) : feedError ? (
        <EmptyState
          icon={CircleAlert}
          title="Could not load the feed"
          help="Check your connection and try again."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={retry}>
              Try again
            </Button>
          }
        />
      ) : (
        <>
          <StoriesTray stories={stories} onOpen={(index) => setStoryIndex(index)} />

          {feed.length === 0 ? (
            <EmptyState icon={empty.icon} title={empty.title} help={empty.help} action={empty.action} />
          ) : tab === 'subscribed' ? (
            groups.map((group) => (
              <section key={group.day} aria-label={group.label}>
                <h2 className="px-4 pb-1 pt-4 text-meta font-semibold uppercase tracking-wide text-text-3 md:px-0">{group.label}</h2>
                {group.items.map((item, index) => (
                  <FeedItem key={item.id} item={item} eager={index === 0} />
                ))}
              </section>
            ))
          ) : (
            feed.map((item, index) => <FeedItem key={item.id} item={item} eager={index === 0} />)
          )}

          {tab === 'subscribed' && feed.length > 0 ? (
            <p className="px-4 py-6 text-center text-meta text-text-2 md:px-0">You are all caught up from the people you follow.</p>
          ) : null}
        </>
      )}

      {storyIndex !== null ? <StoryViewer stories={stories} startIndex={storyIndex} onClose={() => setStoryIndex(null)} /> : null}
    </section>
  )
}
