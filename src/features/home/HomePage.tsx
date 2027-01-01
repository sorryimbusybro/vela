import { ArrowUp, CheckCircle2, CircleAlert, Clapperboard, EyeOff, Image as ImageIcon, Layers, MoreHorizontal, RefreshCw, SquarePlay, TrendingUp, UsersRound, X } from 'lucide-react'
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { MoodTabs } from '../../components/ui/MoodTabs'
import { Sheet } from '../../components/ui/Sheet'
import { Tabs } from '../../components/ui/Tabs'
import { useToast } from '../../components/ui/Toast'
import { HOME_TABS, MOODS, type HomeTab, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { topTrendingTags, youMightLike } from '../../lib/homeDiscovery'
import { contentPath } from '../../lib/links'
import { isMediaMissing } from '../../lib/mediaState'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { getSessionSeed, isFilteredOut, rankForYou, rankPosts, rankVideos } from '../../lib/rank'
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

/**
 * Home remembers the card order and how many cards were loaded while this tab lives in memory.
 * Back from a post, a short, Explore, a profile or a search result therefore lands on the exact
 * same list with the same cards, the same scroll spot and the same scrolled-in page count.
 * It resets on a pull to refresh, a tab or mood change, and on a new upload. A reload starts fresh.
 */
interface HomeMemory {
  baseKey: string
  uploadsCount: number
  refreshCount: number
  order: string[]
  visibleCount: number
}
let homeMemory: HomeMemory | null = null

function isHomeTab(value: string | null): value is HomeTab {
  return HOME_TABS.some((tab) => tab.id === value)
}

function isMood(value: string | null): value is MoodId {
  return MOODS.some((mood) => mood.id === value)
}

function homeHref(tab: HomeTab, mood: MoodId | null, following = false): string {
  const query = new URLSearchParams()
  if (tab !== 'mix') query.set('tab', tab)
  if (mood) query.set('mood', mood)
  if (following) query.set('following', '1')
  const search = query.toString()
  return search ? `/?${search}` : '/'
}

function FeedItem({ item, eager, shape, isNew = false }: { item: ContentItem; eager: boolean; shape?: ContentShape; isNew?: boolean }) {
  // A cross-posted upload follows the tab it is in: as a post card in Posts, as a clip in Videos or Shorts.
  const shown = shape ?? item.kind
  if (shown === 'post') return <PostCard item={item} eager={eager} isNew={isNew} />
  if (shown === 'short' || shown === 'video') return <ClipCard item={item} shape={shown} eager={eager} isNew={isNew} />
  return null
}

/**
 * "You might like": a quiet shelf after the 12th Mix card, built from tags the person follows,
 * likes or has watched. Heading at 15px with a See all link, a horizontal row of 2:3 covers
 * (116px wide on phone, 8px gap), one 14px two-line title each. No box, no panel, no dividers.
 * The three-dot menu on each cover holds "Not interested" for that post and "Hide this shelf".
 */
function YouMightLike({
  items,
  onHide,
  onNotInterested,
}: {
  items: ContentItem[]
  onHide: () => void
  onNotInterested: (item: ContentItem) => void
}) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const [menuItem, setMenuItem] = useState<ContentItem | null>(null)
  const shown = items.filter((item) => !hidden.has(item.id) && item.media[0]).slice(0, 8)
  if (shown.length === 0) return null
  return (
    <section aria-label="You might like" className="py-3">
      <div className="flex items-baseline justify-between gap-2 px-4 md:px-0">
        <h2 className="text-body font-semibold text-text">You might like</h2>
        <Link
          to="/explore"
          className="-mr-2 inline-flex h-11 items-center rounded-sm px-2 text-meta font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          See all
        </Link>
      </div>
      <ul className="scroll-row -mt-1 flex gap-2 px-4 pb-1 md:px-0" aria-label="Recommended posts">
        {shown.map((item) => {
          const media = item.media[0]
          return (
            <li key={item.id} className="relative w-[116px] shrink-0">
              <Link
                to={contentPath(item)}
                className="group block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className="relative block aspect-[2/3] overflow-hidden rounded-md bg-surface-2">
                  {isMediaMissing(media) ? (
                    <MissingMedia type={media.type} compact />
                  ) : (
                    <img
                      src={media.posterUrl ?? media.url}
                      alt={media.alt}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-[300ms] ease-out group-hover:scale-[1.02]"
                    />
                  )}
                </span>
                <span className="mt-1.5 line-clamp-2 text-body-sm leading-[18px] text-text">
                  {(item.title ?? item.caption).trim() || 'Untitled'}
                </span>
              </Link>
              <button
                type="button"
                aria-label={`More options for ${(item.caption || 'this post').trim().slice(0, 40)}`}
                aria-haspopup="dialog"
                onClick={() => setMenuItem(item)}
                className="absolute -right-2.5 -top-2.5 grid size-11 place-items-center rounded-full"
              >
                <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-scrim-strong text-on-accent">
                  <MoreHorizontal size={16} strokeWidth={2} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <Sheet
        open={menuItem !== null}
        onClose={() => setMenuItem(null)}
        title="Not interested?"
        description={menuItem ? menuItem.caption.trim().slice(0, 60) || 'This post' : undefined}
      >
        <div className="flex flex-col pb-1">
          <button
            type="button"
            className="flex min-h-11 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors hover:bg-surface-2"
            onClick={() => {
              if (menuItem) {
                const id = menuItem.id
                setHidden((prev) => new Set(prev).add(id))
                onNotInterested(menuItem)
              }
              setMenuItem(null)
            }}
          >
            <EyeOff size={18} strokeWidth={1.8} aria-hidden="true" />
            Not interested in this post
          </button>
          <button
            type="button"
            className="flex min-h-11 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors hover:bg-surface-2"
            onClick={() => {
              setMenuItem(null)
              onHide()
            }}
          >
            <EyeOff size={18} strokeWidth={1.8} aria-hidden="true" />
            Hide this shelf for a week
          </button>
        </div>
      </Sheet>
    </section>
  )
}

/** Tasteful end of feed: honest "all caught up" with real next steps, no fake urgency. */
function FeedEnd({ tab, onBackToMix }: { tab: HomeTab; onBackToMix: () => void }) {
  const toast = useToast()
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
      help="That is every new post for now. For you changes when you like, watch or hide things."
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
  const toast = useToast()
  const navigate = useNavigate()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const tab: HomeTab = isHomeTab(params.get('tab')) ? (params.get('tab') as HomeTab) : 'mix'
  const moodParam = params.get('mood')
  const mood: MoodId | null = isMood(moodParam) ? moodParam : null
  // The "Following" chip at the end of the mood row filters the feed to accounts you follow.
  const following = params.get('following') === '1'
  const moodMeta = mood ? MOODS.find((item) => item.id === mood) : null
  const baseKey = `${tab}|${mood ?? ''}|${following ? 'following' : ''}`
  const uploadsCount = state.uploads.length
  const restored =
    homeMemory && homeMemory.baseKey === baseKey && homeMemory.uploadsCount === uploadsCount ? homeMemory : null
  const [loading, setLoading] = useState(!restored)
  const [feedError, setFeedError] = useState(false)
  const [storyIndex, setStoryIndex] = useState<number | null>(null)
  const [refreshCount, setRefreshCount] = useState(restored?.refreshCount ?? 0)
  const [visibleCount, setVisibleCount] = useState(restored?.visibleCount ?? PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)
  // Which tab/mood/refresh the loaded count belongs to. Idempotent, so a double effect run
  // in development never resets a restored count back to 12.
  const resetKeyRef = useRef(`${baseKey}|${refreshCount}|${uploadsCount}`)

  // The feed data lives on this device, so a first load works offline too. The offline bar
  // explains the state; only a manual refresh while offline shows the error and Retry state.
  // A return visit (Back) skips the skeleton so the saved scroll position lands on real cards.
  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => setLoading(false), 420)
    return () => window.clearTimeout(timer)
  }, [loading])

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
    [state.follows, state.followedTags, state.uploads, state.likes, state.saves, state.comments, state.watchProgress, state.notInterested, state.feedback, state.lessTopics, state.settings.mutedTopics, state.settings.hiddenWords, state.seen],
  )
  const followedIds = signals.followedAuthors
  const ownIds = signals.ownIds

  const feed = useMemo(() => {
    const selectedMood = mood as Mood | null
    const allowed = (item: ContentItem) => !isFilteredOut(item, signals)
    const seed = refreshCount === 0 ? undefined : (getSessionSeed() ^ (refreshCount * 2654435761)) >>> 0
    let fresh: ContentItem[]
    if (tab === 'posts') {
      fresh = rankPosts(items, { mood: selectedMood, followedIds, ownIds, notInterested: state.notInterested }).filter(allowed)
    } else if (tab === 'videos') {
      fresh = rankVideos(items, { mood: selectedMood, ownIds, notInterested: state.notInterested }).filter(allowed)
    } else if (tab === 'shorts') {
      fresh = rankForYou(
        items.filter((item) => hasShape(item, 'short')),
        signals,
        selectedMood,
        seed,
      )
    } else {
      // Mix = For you: real signals. A pull to refresh rotates the stable jitter seed, so the order changes.
      fresh = rankForYou(items, signals, selectedMood, seed)
    }
    if (following) fresh = fresh.filter((item) => followedIds.includes(item.authorId))
    // Same tab, same mood, same uploads and same refresh: keep the order the person left.
    const memory = homeMemory
    if (memory && memory.baseKey === baseKey && memory.uploadsCount === uploadsCount && memory.refreshCount === refreshCount) {
      const byId = new Map(fresh.map((item) => [item.id, item]))
      const ordered = memory.order.map((id) => byId.get(id)).filter((item): item is ContentItem => Boolean(item))
      const present = new Set(ordered.map((item) => item.id))
      const added = fresh.filter((item) => !present.has(item.id))
      return [...added, ...ordered]
    }
    return fresh
  }, [tab, baseKey, uploadsCount, items, mood, following, followedIds, ownIds, state.notInterested, signals, refreshCount])

  // Start each new tab, mood or refresh at 12 cards, then load more as the feed is scrolled.
  useEffect(() => {
    const key = `${baseKey}|${refreshCount}|${uploadsCount}`
    if (resetKeyRef.current === key) return
    resetKeyRef.current = key
    setVisibleCount(PAGE_SIZE)
  }, [baseKey, refreshCount, uploadsCount])

  // Remember the order and the loaded count for the next visit to this tab in this session.
  useEffect(() => {
    if (loading) return
    homeMemory = { baseKey, uploadsCount, refreshCount, order: feed.map((item) => item.id), visibleCount }
  }, [loading, baseKey, uploadsCount, refreshCount, feed, visibleCount])

  const visibleItems = useMemo(() => feed.slice(0, visibleCount), [feed, visibleCount])

  // Items that arrived after the feed first opened get a small "New" dot. When any exist, a
  // "New posts" chip sits under the top bar and scrolls straight back up.
  const knownIdsRef = useRef<Set<string> | null>(null)
  const [newIds, setNewIds] = useState<Set<string>>(() => new Set())
  useEffect(() => {
    if (loading) return
    const ids = feed.map((item) => item.id)
    if (knownIdsRef.current === null) {
      knownIdsRef.current = new Set(ids)
      return
    }
    const known = knownIdsRef.current
    const fresh = ids.filter((id) => !known.has(id))
    if (fresh.length === 0) return
    fresh.forEach((id) => known.add(id))
    setNewIds((prev) => new Set([...prev, ...fresh]))
  }, [feed, loading])

  // Discovery touches on Mix: 6 trending tags under the mood row, and "You might like" after card 12.
  const trendingTags = useMemo(() => topTrendingTags(items, state, 6), [items, state])
  const youMightHidden = state.youMightLikeHiddenUntil !== null && new Date(state.youMightLikeHiddenUntil).getTime() > Date.now()
  const youMight = useMemo(() => {
    if (tab !== 'mix' || youMightHidden) return []
    return youMightLike(items, state, new Set(feed.slice(0, PAGE_SIZE).map((item) => item.id)), 8)
  }, [tab, youMightHidden, items, state, feed])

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
      navigate(homeHref(next, mood, following))
    },
    [following, mood, navigate],
  )

  const tabs = HOME_TABS.map((item) => ({
    id: item.id,
    label: item.label,
    active: item.id === tab,
    to: homeHref(item.id, mood, following),
  }))

  const empty = (() => {
    if (following && feed.length === 0) {
      return {
        icon: UsersRound,
        title: 'Nothing from people you follow yet',
        help: 'Follow a few accounts and their posts, shorts and videos will show up here.',
        action: (
          <ButtonLink to={homeHref(tab, mood)} variant="secondary" size="sm">
            Back to For you
          </ButtonLink>
        ),
      }
    }
    if (moodMeta) {
      const copy: Record<HomeTab, string> = {
        mix: 'Nothing in this mood right now. Try another mood or clear the filter.',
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
        title: 'Nothing left in For you',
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
        {/* Row 2 is the mood row: "For you" first, then the moods, then "Following" as the last chip. */}
        <MoodTabs
          active={mood}
          hrefFor={(next) => homeHref(tab, next)}
          firstLabel="For you"
          following={following}
          followingHref={homeHref(tab, mood, true)}
          className="pb-1 md:px-0"
        />
        {tab === 'mix' && !state.trendingStripDismissed && trendingTags.length > 0 ? (
          <div className="border-t border-line px-4 pb-0.5 pt-0.5 md:px-0">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 text-body-sm font-semibold text-text">
                <TrendingUp size={16} strokeWidth={1.8} className="text-accent" aria-hidden="true" />
                Trending now
              </p>
              <button
                type="button"
                aria-label="Dismiss Trending now"
                onClick={() => {
                  actions.dismissTrendingStrip()
                  toast.show('Trending now hidden. It will not show again.', { tone: 'success' })
                }}
                className="-mr-2 grid size-11 place-items-center rounded-sm text-text-3 transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
              >
                <X size={16} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
            <div className="chip-row -mx-4 items-center px-4 md:mx-0 md:px-0" role="group" aria-label="Trending tags">
              {trendingTags.map((tag) => (
                <Link
                  key={tag}
                  to={`/tag/${encodeURIComponent(tag)}`}
                  className="inline-flex h-11 shrink-0 snap-chip items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <span className="inline-flex h-8 items-center rounded-sm border border-line bg-surface px-3 text-body-sm font-medium text-text">#{tag}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      {newIds.size > 0 ? (
        <div className="pointer-events-none sticky top-12 z-20 flex justify-center md:top-12">
          <button
            type="button"
            onClick={() => {
              setNewIds(new Set())
              const reduce = document.documentElement.classList.contains('reduce-motion')
              window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
            }}
            className="animate-chip-in pointer-events-auto mt-2 inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-surface px-3 text-meta font-semibold text-text"
          >
            <ArrowUp size={14} strokeWidth={2} aria-hidden="true" className="text-accent" />
            New posts
          </button>
        </div>
      ) : null}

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
              {visibleItems.map((item, index) => (
                <Fragment key={item.id}>
                  <FeedItem item={item} eager={index === 0} shape={shapeForTab} isNew={newIds.has(item.id)} />
                  {youMight.length > 0 && index === PAGE_SIZE - 1 ? (
                    <YouMightLike
                      items={youMight}
                      onHide={() => {
                        actions.hideYouMightLikeForWeek()
                        toast.show('Hidden for a week. It comes back after 7 days.', { tone: 'success' })
                      }}
                      onNotInterested={(item) => {
                        actions.markNotInterested(item.id, 'not_for_me')
                        toast.show('Hidden. You will see fewer posts like this.', { tone: 'success' })
                      }}
                    />
                  ) : null}
                </Fragment>
              ))}

              {hasMore ? (
                <div ref={sentinelRef} aria-hidden="true" className="h-4" />
              ) : !moodMeta ? (
                <FeedEnd tab={tab} onBackToMix={() => pickTab('mix')} />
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
