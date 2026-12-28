import { CheckCircle2, CircleAlert, Clapperboard, Image as ImageIcon, Layers, RefreshCw, Rss, SquarePlay, UserPlus } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { MoodTabs } from '../../components/ui/MoodTabs'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { dayGroupLabel, dayKey } from '../../lib/time'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { getSessionSeed, isFilteredOut, rankForYou, rankPosts, rankSubscribed, rankVideos } from '../../lib/rank'
import { hasShape } from '../../lib/shapes'
import { actions, useAppState } from '../../store/appStore'
import { getAllContent, getFeedSignals, getSessionUser, isStoryExpired } from '../../store/selectors'
import type { ContentItem, ContentShape, Mood } from '../../types/models'
import { ClipCard } from './ClipCard'
import { FeedSkeleton } from './FeedSkeleton'
import { PostCard } from './PostCard'
import { StoriesTray } from './StoriesTray'
import { usePullToRefresh } from './usePullToRefresh'

// The story viewer is its own chunk: it loads the first time a story opens.
const StoryViewer = lazy(() => import('./StoryViewer').then((module) => ({ default: module.StoryViewer })))

/** First paint shows 12 cards, then the next 12 join as the feed scrolls. */
const PAGE_SIZE = 12

type FeedScope = 'foryou' | 'following'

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

function FeedItem({ item, eager, shape }: { item: ContentItem; eager: boolean; shape?: ContentShape }) {
  // A cross-posted upload follows the tab it is in: as a post card in Posts, as a clip in Videos or Shorts.
  const shown = shape ?? item.kind
  if (shown === 'post') return <PostCard item={item} eager={eager} />
  if (shown === 'short' || shown === 'video') return <ClipCard item={item} shape={shown} eager={eager} />
  return null
}

/** Tasteful end of feed: honest "all caught up" with real next steps, no fake urgency. */
function FeedEnd({
  scope,
  tab,
  onSeeForYou,
  onBackToMix,
}: {
  scope: FeedScope
  tab: HomeTab
  onSeeForYou: () => void
  onBackToMix: () => void
}) {
  const toast = useToast()
  if (scope === 'following') {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="You're all caught up"
        help="You have seen every new post from people you follow. Switch to For You for more."
        action={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={onSeeForYou}>
              See For You
            </Button>
            <ButtonLink to="/search" variant="secondary" size="sm">
              Find people
            </ButtonLink>
          </>
        }
      />
    )
  }
  if (tab !== 'mix') {
    const help =
      tab === 'posts'
        ? 'You have seen every post for now.'
        : tab === 'videos'
          ? 'You have seen every video for now.'
          : 'You have seen every short for now.'
    return (
      <EmptyState
        icon={CheckCircle2}
        title="You're all caught up"
        help={help}
        action={
          <Button type="button" variant="secondary" size="sm" onClick={onBackToMix}>
            Back to Mix
          </Button>
        }
      />
    )
  }
  return (
    <EmptyState
      icon={CheckCircle2}
      title="You're all caught up"
      help="That is every new post for now. For You changes when you like, watch or hide things."
      action={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            actions.restartRecommendations()
            toast.show('Recommendations restarted', { tone: 'success' })
          }}
        >
          Restart my recommendations
        </Button>
      }
    />
  )
}

export function HomePage() {
  usePageTitle('Home')
  const state = useAppState()
  const navigate = useNavigate()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const tabParam = params.get('tab')
  // Old links used ?tab=subscribed for the Following feed. Treat it as Following scope on Mix.
  const legacySubscribed = tabParam === 'subscribed'
  const tab: HomeTab = isHomeTab(tabParam) ? tabParam : 'mix'
  const scope: FeedScope = legacySubscribed || state.settings.feedMode === 'following' ? 'following' : 'foryou'
  const moodParam = params.get('mood')
  const mood: MoodId | null = isMood(moodParam) ? moodParam : null
  const moodMeta = mood ? MOODS.find((item) => item.id === mood) : null
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState(false)
  const [storyIndex, setStoryIndex] = useState<number | null>(null)
  const [refreshCount, setRefreshCount] = useState(0)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)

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
      setRefreshCount((count) => count + 1)
      setLoading(false)
    }, 620)
  }

  const pull = usePullToRefresh({ onRefresh: refresh, disabled: loading })

  // Scheduled posts go live on their own: a slow tick lets due posts enter the feed while the app is open.
  const [scheduleTick, setScheduleTick] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setScheduleTick((count) => count + 1), 30000)
    return () => window.clearInterval(timer)
  }, [])

  // getAllContent reads seed content plus this device's uploads only, so likes and views do not rebuild it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => getAllContent(state), [state.uploads, scheduleTick])
  const stories = useMemo(() => {
    const list = items.filter((item) => item.kind === 'story' && !isStoryExpired(state, item))
    return [...list].sort(
      (a, b) => Number(b.authorId === me.id) - Number(a.authorId === me.id) || b.createdAt.localeCompare(a.createdAt),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, me.id, state.storyExpiry])
  // Ranking signals change only when one of these fields changes, not on every view mark or sheet open.
  const signals = useMemo(
    () => getFeedSignals(state),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.follows, state.uploads, state.likes, state.saves, state.comments, state.watchProgress, state.notInterested, state.feedback, state.lessTopics, state.settings.mutedTopics, state.settings.hiddenWords, state.seen],
  )
  const followedIds = signals.followedAuthors
  const ownIds = signals.ownIds

  const feed = useMemo(() => {
    const selectedMood = mood as Mood | null
    const allowed = (item: ContentItem) => !isFilteredOut(item, signals)
    const seed = refreshCount === 0 ? undefined : (getSessionSeed() ^ (refreshCount * 2654435761)) >>> 0
    if (scope === 'following') {
      // Following: newest first from people you follow, inside the chosen shape tab.
      const shape = tab === 'posts' ? 'post' : tab === 'videos' ? 'video' : tab === 'shorts' ? 'short' : null
      const pool = shape ? items.filter((item) => hasShape(item, shape)) : items
      return rankSubscribed(pool, { mood: selectedMood, followedIds, notInterested: state.notInterested })
    }
    if (tab === 'posts') {
      return rankPosts(items, { mood: selectedMood, followedIds, ownIds, notInterested: state.notInterested }).filter(allowed)
    }
    if (tab === 'videos') {
      return rankVideos(items, { mood: selectedMood, ownIds, notInterested: state.notInterested }).filter(allowed)
    }
    if (tab === 'shorts') {
      return rankForYou(
        items.filter((item) => hasShape(item, 'short')),
        signals,
        selectedMood,
        seed,
      )
    }
    // Mix = For You: real signals. A pull to refresh rotates the stable jitter seed, so the order changes.
    return rankForYou(items, signals, selectedMood, seed)
  }, [tab, scope, items, mood, followedIds, ownIds, state.notInterested, signals, refreshCount])

  // Start each new tab, scope or refresh at 12 cards, then load more as the feed is scrolled.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [tab, scope, mood, refreshCount])

  const visibleItems = useMemo(() => feed.slice(0, visibleCount), [feed, visibleCount])

  useEffect(() => {
    if (loading || visibleCount >= feed.length) return
    const node = sentinelRef.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(feed.length)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((count) => Math.min(feed.length, count + PAGE_SIZE))
        }
      },
      { rootMargin: '800px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loading, visibleCount, feed.length])

  const pickTab = useCallback(
    (next: HomeTab) => {
      navigate(homeHref(next, mood))
    },
    [mood, navigate],
  )

  const pickScope = useCallback((next: FeedScope) => {
    actions.updateSettings({ feedMode: next === 'following' ? 'following' : 'foryou' })
  }, [])

  const groups = useMemo(() => {
    if (scope !== 'following') return []
    const map = new Map<string, ContentItem[]>()
    for (const item of visibleItems) {
      const day = dayKey(new Date(item.createdAt))
      const list = map.get(day)
      if (list) list.push(item)
      else map.set(day, [item])
    }
    return Array.from(map.entries()).map(([day, groupItems]) => ({ day, label: dayGroupLabel(day), items: groupItems }))
  }, [scope, visibleItems])

  const tabs = HOME_TABS.map((item) => ({
    id: item.id,
    label: item.label,
    active: item.id === tab,
    to: homeHref(item.id, mood),
  }))

  const empty = (() => {
    const following = scope === 'following'
    if (moodMeta) {
      const copy: Record<HomeTab, string> = {
        mix: following
          ? 'No posts from people you follow in this mood. Try another mood or clear the filter.'
          : 'Nothing in this mood right now. Try another mood or clear the filter.',
        posts: 'No posts in this mood. Try another mood or clear the filter.',
        videos: 'No videos in this mood. Try another mood or clear the filter.',
        shorts: 'No shorts in this mood. Try another mood or clear the filter.',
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
    if (following) {
      if (followedIds.length === 0) {
        return {
          icon: UserPlus,
          title: 'You are not following anyone yet',
          help: 'Follow people and their newest posts show up here, newest first.',
          action: (
            <ButtonLink to="/search" variant="secondary" size="sm">
              Find people
            </ButtonLink>
          ),
        }
      }
      return {
        icon: Rss,
        title: 'Nothing new from people you follow',
        help:
          tab === 'mix'
            ? 'The people you follow have not posted yet. For You has more in the meantime.'
            : tab === 'posts'
              ? 'The people you follow have not posted a post yet. For You has more in the meantime.'
              : tab === 'videos'
                ? 'The people you follow have not posted a video yet. For You has more in the meantime.'
                : 'The people you follow have not posted a short yet. For You has more in the meantime.',
        action: (
          <Button type="button" variant="secondary" size="sm" onClick={() => pickScope('foryou')}>
            See For You
          </Button>
        ),
      }
    }
    if (tab === 'shorts') {
      return { icon: Clapperboard, title: 'No shorts yet', help: 'Short clips will show up here.' }
    }
    if (tab === 'videos') {
      return { icon: SquarePlay, title: 'No videos yet', help: 'Long videos will show up here.' }
    }
    if (tab === 'posts') {
      return { icon: ImageIcon, title: 'No posts yet', help: 'Photo posts will show up here.' }
    }
    if (state.settings.mutedTopics.length > 0 || state.settings.hiddenWords.length > 0) {
      return {
        icon: Layers,
        title: 'Nothing left in For You',
        help: 'Muted topics or hidden words are hiding everything here. You can change them in Settings, Feed.',
        action: (
          <ButtonLink to="/settings/feed" variant="secondary" size="sm">
            Open Feed settings
          </ButtonLink>
        ),
      }
    }
    return { icon: Layers, title: 'No content yet', help: 'Posts, shorts and videos will show up here.' }
  })()

  const shapeForTab: ContentShape | undefined = tab === 'posts' ? 'post' : tab === 'videos' ? 'video' : tab === 'shorts' ? 'short' : undefined
  const hasMore = visibleCount < feed.length

  return (
    <section className="mx-auto w-full max-w-[600px]" {...pull.handlers}>
      <h1 className="sr-only">Home</h1>
      <header className="border-b border-line bg-bg">
        <div className="px-2 md:px-0">
          <Tabs items={tabs} label="Home feeds" />
        </div>
        {/* For You / Following is a quiet switch under the tabs, so the big row stays Mix, Posts, Videos, Shorts. */}
        <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-2 md:px-0">
          <div role="group" aria-label="Feed choice" className="inline-flex shrink-0 items-center rounded-full bg-surface-2 p-[3px]">
            {(['foryou', 'following'] as const).map((entry) => (
              <button
                key={entry}
                type="button"
                aria-pressed={scope === entry}
                onClick={() => pickScope(entry)}
                className={cn(
                  'h-7 rounded-full px-3 text-[12px] leading-4 transition-colors duration-[120ms] ease-out',
                  scope === entry ? 'bg-bg font-semibold text-text' : 'font-medium text-text-2 hover:text-text',
                )}
              >
                {entry === 'foryou' ? 'For You' : 'Following'}
              </button>
            ))}
          </div>
          {scope === 'following' ? <span className="truncate text-meta text-text-3">Newest from people you follow</span> : null}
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
          ) : (
            <>
              {scope === 'following' ? (
                groups.map((group) => (
                  <section key={group.day} aria-label={group.label}>
                    <h2 className="px-4 pb-1 pt-4 text-meta font-semibold uppercase tracking-wide text-text-3 md:px-0">{group.label}</h2>
                    {group.items.map((item, index) => (
                      <FeedItem key={item.id} item={item} eager={index === 0} shape={tab === 'mix' ? undefined : shapeForTab} />
                    ))}
                  </section>
                ))
              ) : (
                visibleItems.map((item, index) => (
                  <FeedItem key={item.id} item={item} eager={index === 0} shape={shapeForTab} />
                ))
              )}

              {hasMore ? (
                <div ref={sentinelRef} aria-hidden="true" className="h-4" />
              ) : !moodMeta ? (
                <FeedEnd scope={scope} tab={tab} onSeeForYou={() => pickScope('foryou')} onBackToMix={() => pickTab('mix')} />
              ) : null}
            </>
          )}
        </>
      )}

      {storyIndex !== null ? (
        <Suspense fallback={null}>
          <StoryViewer stories={stories} startIndex={storyIndex} onClose={() => setStoryIndex(null)} />
        </Suspense>
      ) : null}
    </section>
  )
}
