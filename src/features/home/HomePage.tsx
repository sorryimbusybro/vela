import { CheckCircle2, CircleAlert, Image as ImageIcon, Layers, RefreshCw, Rss, SquarePlay, UserPlus } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { MoodTabs } from '../../components/ui/MoodTabs'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { dayGroupLabel, dayKey } from '../../lib/time'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { getSessionSeed, isFilteredOut, rankForYou, rankPosts, rankSubscribed, rankVideos } from '../../lib/rank'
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
  // A cross-posted upload follows the tab it is in: as a post card in Posts, as a clip in Videos.
  const shown = shape ?? item.kind
  if (shown === 'post') return <PostCard item={item} eager={eager} />
  if (shown === 'short' || shown === 'video') return <ClipCard item={item} shape={shown} eager={eager} />
  return null
}

/** Tasteful end of feed: honest "all caught up" with real next steps, no fake urgency. */
function FeedEnd({ tab, onSwitch }: { tab: HomeTab; onSwitch: (tab: HomeTab) => void }) {
  const toast = useToast()
  if (tab === 'subscribed') {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="You're all caught up"
        help="You have seen every new post from people you follow. Switch to For You for more."
        action={
          <>
            <Button type="button" variant="secondary" size="sm" onClick={() => onSwitch('mix')}>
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
  if (tab === 'posts' || tab === 'videos') {
    return (
      <EmptyState
        icon={CheckCircle2}
        title="You're all caught up"
        help={tab === 'posts' ? 'You have seen every post for now.' : 'You have seen every video for now.'}
        action={
          <Button type="button" variant="secondary" size="sm" onClick={() => onSwitch('mix')}>
            Back to For You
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
  // No tab in the URL: use the remembered For You / Following choice, so a reload keeps it.
  const tab: HomeTab = isHomeTab(tabParam) ? tabParam : state.settings.feedMode === 'following' ? 'subscribed' : 'mix'
  const moodParam = params.get('mood')
  const mood: MoodId | null = isMood(moodParam) ? moodParam : null
  const moodMeta = mood ? MOODS.find((item) => item.id === mood) : null
  const [loading, setLoading] = useState(true)
  const [feedError, setFeedError] = useState(false)
  const [storyIndex, setStoryIndex] = useState<number | null>(null)
  const [refreshCount, setRefreshCount] = useState(0)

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

  // getAllContent reads seed content plus this device's uploads only, so likes and views do not rebuild it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => getAllContent(state), [state.uploads])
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
    if (tab === 'posts') {
      return rankPosts(items, { mood: selectedMood, followedIds, ownIds, notInterested: state.notInterested }).filter(allowed)
    }
    if (tab === 'videos') {
      return rankVideos(items, { mood: selectedMood, ownIds, notInterested: state.notInterested }).filter(allowed)
    }
    if (tab === 'subscribed') {
      return rankSubscribed(items, { mood: selectedMood, followedIds, notInterested: state.notInterested }).filter(allowed)
    }
    // For You: real signals. A pull to refresh rotates the stable jitter seed, so the order changes.
    const seed = refreshCount === 0 ? undefined : (getSessionSeed() ^ (refreshCount * 2654435761)) >>> 0
    return rankForYou(items, signals, selectedMood, seed)
  }, [tab, items, mood, followedIds, ownIds, state.notInterested, signals, refreshCount])

  const pickTab = useCallback(
    (next: HomeTab) => {
      if (next === 'mix' || next === 'subscribed') {
        actions.updateSettings({ feedMode: next === 'subscribed' ? 'following' : 'foryou' })
      }
      navigate(homeHref(next, mood))
    },
    [mood, navigate],
  )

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
    ...(item.id === 'mix' || item.id === 'subscribed'
      ? { onClick: () => pickTab(item.id as HomeTab) }
      : { to: homeHref(item.id, mood) }),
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
        title: 'No posts from people you follow',
        help: 'The people you follow have not posted yet. For You has more in the meantime.',
        action: (
          <Button type="button" variant="secondary" size="sm" onClick={() => pickTab('mix')}>
            See For You
          </Button>
        ),
      }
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

  return (
    <section className="mx-auto w-full max-w-[600px]" {...pull.handlers}>
      <h1 className="sr-only">Home</h1>
      <header className="border-b border-line bg-bg">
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
            feed.map((item, index) => (
              <FeedItem
                key={item.id}
                item={item}
                eager={index === 0}
                shape={tab === 'posts' ? 'post' : tab === 'videos' ? 'video' : undefined}
              />
            ))
          )}

          {feed.length > 0 && !moodMeta ? <FeedEnd tab={tab} onSwitch={pickTab} /> : null}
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
