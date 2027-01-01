import { CircleAlert, Compass, Eye, Hash, Play, Sparkles, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ChipLink } from '../../components/ui/Chip'
import { EmptyState } from '../../components/ui/EmptyState'
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { MOODS, type MoodId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { suggestedCommunities } from '../../lib/communities'
import { exploreFeed, type ExploreTopic } from '../../lib/discovery'
import { formatCount } from '../../lib/format'
import { contentPath } from '../../lib/links'
import { isMediaMissing } from '../../lib/mediaState'
import { MOOD_ICONS } from '../../lib/moodIcons'
import { getTagCounts } from '../../lib/search'
import { useAppState } from '../../store/appStore'
import { getAllContent, getFeedSignals, getViewCount } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { CommunityRow } from '../communities/communityUi'

/** First paint shows 12 tiles, then the next 12 join as the grid scrolls. */
const PAGE_SIZE = 12
/**
 * Tiles already loaded per topic, kept for this session. Back from a post, video or short
 * remounts Explore; without this the grid would shrink to 12 and the restored scroll would clamp.
 */
const savedPages = new Map<string, number>()

function isMoodId(value: string | null): value is MoodId {
  return MOODS.some((mood) => mood.id === value)
}

function Tile({ item, index }: { item: ContentItem; index: number }) {
  const state = useAppState()
  const media = item.media[0]
  if (!media) return null
  const missing = isMediaMissing(media)
  const ratio = missing ? '4 / 5' : media.width > 0 && media.height > 0 ? `${media.width} / ${media.height}` : '4 / 5'
  const isClip = item.kind === 'video' || item.kind === 'short'
  const title = item.kind === 'video' ? `Video: ${item.title ?? item.caption}` : item.kind === 'short' ? `Short: ${item.caption}` : `Post: ${item.caption}`
  return (
    <li className="mb-[2px] break-inside-avoid">
      <Link
        to={contentPath(item)}
        aria-label={`${title}, ${formatCount(getViewCount(state, item.id))} views`}
        className="group relative block w-full overflow-hidden bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <span className="block w-full" style={{ aspectRatio: ratio }}>
          {missing ? (
            <MissingMedia type={media.type} compact />
          ) : (
            <img
              src={media.posterUrl ?? media.url}
              alt={media.alt}
              loading={index < 3 ? 'eager' : 'lazy'}
              decoding="async"
              className="size-full object-cover"
            />
          )}
        </span>
        <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
          {isClip ? <Play size={11} fill="currentColor" aria-hidden="true" /> : <Eye size={11} strokeWidth={2} aria-hidden="true" />}
          {formatCount(getViewCount(state, item.id))}
        </span>
      </Link>
    </li>
  )
}

/**
 * Explore: a masonry grid of posts, videos and shorts with topic chips. The For you order uses
 * the same taste signals as Home, Trending uses local heat, and moods and tags narrow the pool.
 * Tiles are plain links, so Back from a post, video or short returns to the same scroll spot.
 */
export function ExplorePage() {
  usePageTitle('Explore')
  const state = useAppState()
  const [params] = useSearchParams()
  const moodParam = params.get('mood')
  const tagParam = params.get('tag')
  const topic: ExploreTopic = tagParam
    ? { kind: 'tag', tag: tagParam.toLowerCase() }
    : isMoodId(moodParam)
      ? { kind: 'mood', mood: moodParam }
      : { kind: 'foryou' }

  const items = useMemo(() => getAllContent(state), [state])
  const signals = useMemo(() => getFeedSignals(state), [state])
  const topTags = useMemo(
    () =>
      getTagCounts(items)
        .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
        .slice(0, 8)
        .map((entry) => entry.tag),
    [items],
  )

  const baseFeed = useMemo(() => exploreFeed(items, state, signals, topic), [items, state, signals, topic.kind, topic.kind === 'mood' ? topic.mood : '', topic.kind === 'tag' ? topic.tag : '']) // eslint-disable-line react-hooks/exhaustive-deps

  // The filter icon opens a small sheet: sort (For you, Most viewed, Newest) and type (All, Videos, Shorts, Posts).
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sort, setSort] = useState<'foryou' | 'viewed' | 'new'>('foryou')
  const [typeFilter, setTypeFilter] = useState<'all' | 'video' | 'short' | 'post'>('all')
  const feed = useMemo(() => {
    const filtered = typeFilter === 'all' ? baseFeed : baseFeed.filter((item) => item.kind === typeFilter)
    if (sort === 'viewed') return [...filtered].sort((a, b) => getViewCount(state, b.id) - getViewCount(state, a.id) || b.createdAt.localeCompare(a.createdAt))
    if (sort === 'new') return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return filtered
  }, [baseFeed, typeFilter, sort, state])

  const topicKey = `${moodParam ?? ''}|${tagParam ?? ''}`
  const [visibleCount, setVisibleCount] = useState(() => savedPages.get(topicKey) ?? PAGE_SIZE)
  const [loadingMore, setLoadingMore] = useState(false)
  // Loading more starts after the first scroll, so a fresh topic (and the first paint) is 12 tiles.
  const [armed, setArmed] = useState(() => (savedPages.get(topicKey) ?? PAGE_SIZE) > PAGE_SIZE)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)
  const lastTopic = useRef(topicKey)

  // A new chip starts again at 12 tiles.
  useEffect(() => {
    if (lastTopic.current === topicKey) return
    lastTopic.current = topicKey
    setVisibleCount(PAGE_SIZE)
    setLoadingMore(false)
    setArmed(false)
  }, [topicKey])

  useEffect(() => {
    savedPages.set(topicKey, visibleCount)
  }, [topicKey, visibleCount])

  useEffect(() => {
    if (armed) return
    const onScroll = () => {
      if (window.scrollY > 120) setArmed(true)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [armed])

  useEffect(() => {
    if (!armed || visibleCount >= feed.length) return
    const node = sentinelRef.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisibleCount(feed.length)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setLoadingMore(true)
        if (timerRef.current) window.clearTimeout(timerRef.current)
        // A short, visible beat so the "Loading more" state is honest on a slow phone.
        timerRef.current = window.setTimeout(() => {
          setVisibleCount((count) => Math.min(feed.length, count + PAGE_SIZE))
          setLoadingMore(false)
        }, 140)
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [armed, feed.length, visibleCount])

  const visible = useMemo(() => feed.slice(0, visibleCount), [feed, visibleCount])
  const topicLabel = topic.kind === 'tag' ? `#${topic.tag}` : topic.kind === 'mood' ? (MOODS.find((mood) => mood.id === topic.mood)?.label ?? 'Mood') : 'For you'

  return (
    <div className="mx-auto w-full max-w-[1100px] pb-16">
      <header className="px-4 pb-1 pt-3 md:px-6">
        <div className="flex items-center gap-2">
          <h1 className="text-title-1 text-text md:text-display">Explore</h1>
          <span role="status" aria-live="polite" className="min-w-0 flex-1 text-meta text-text-3">
            {topicLabel} · {feed.length} {feed.length === 1 ? 'post' : 'posts'} and clips
          </span>
          <FilterButton
            label="Sort and filter Explore"
            active={sort !== 'foryou' || typeFilter !== 'all'}
            onClick={() => setSheetOpen(true)}
          />
        </div>
      </header>
      <nav aria-label="Explore topics" className="chip-row px-4 pb-2 pt-1.5 md:px-6">
        <ChipLink to="/trending" icon={TrendingUp}>
          Trending
        </ChipLink>
        <ChipLink to="/explore" selected={topic.kind === 'foryou'} icon={Sparkles}>
          For you
        </ChipLink>
        {MOODS.map((mood) => (
          <ChipLink
            key={mood.id}
            to={`/explore?mood=${mood.id}`}
            selected={topic.kind === 'mood' && topic.mood === mood.id}
            icon={MOOD_ICONS[mood.id]}
          >
            {mood.label}
          </ChipLink>
        ))}
        {topTags.map((tag) => (
          <ChipLink
            key={tag}
            to={`/explore?tag=${encodeURIComponent(tag)}`}
            selected={topic.kind === 'tag' && topic.tag === tag}
            icon={Hash}
          >
            #{tag}
          </ChipLink>
        ))}
      </nav>

      {topic.kind === 'foryou' && suggestedCommunities(state, 3).length > 0 ? (
        <section aria-label="Suggested communities" className="px-4 pb-2 md:px-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-title-2 text-text">Communities for you</h2>
            <Link to="/communities" className="inline-flex h-11 items-center text-meta font-medium text-accent hover:underline">
              See all communities
            </Link>
          </div>
          <ul className="mt-1 flex flex-col divide-y divide-line rounded-md border border-line px-3">
            {suggestedCommunities(state, 3).map((community) => (
              <CommunityRow key={community.id} community={community} />
            ))}
          </ul>
        </section>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={CircleAlert}
          title="Explore could not load"
          help="The local content could not be read. Reload the app to try again."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        />
      ) : feed.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="Nothing here yet"
          help={
            topic.kind === 'tag'
              ? `No posts use #${topic.tag} yet. Try For you for a mix of everything.`
              : topic.kind === 'mood'
                ? `No posts in ${topicLabel} right now. Try another mood or For you.`
                : 'No posts to explore yet. Post something and it shows up here.'
          }
          action={
            topic.kind !== 'foryou' ? (
              <ButtonLink to="/explore" variant="secondary" size="sm">
                Try For you
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <>
          <ul className="columns-3 gap-[2px] px-[2px] md:columns-4 md:px-3 xl:columns-5" aria-label={`Explore grid, ${topicLabel}`}>
            {visible.map((item, index) => (
              <Tile key={item.id} item={item} index={index} />
            ))}
          </ul>
          {visibleCount < feed.length ? (
            <div ref={sentinelRef} className="flex h-10 items-center justify-center px-4 text-meta text-text-3" role="status" aria-live="polite">
              {loadingMore ? 'Loading more…' : `Showing ${visible.length} of ${feed.length}`}
            </div>
          ) : (
            <p className="px-4 py-6 text-center text-meta text-text-3">That is everything for {topicLabel}.</p>
          )}
        </>
      )}

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sort and filter Explore"
        groups={[
          {
            id: 'sort',
            label: 'Sort by',
            options: [
              { id: 'foryou', label: 'For you' },
              { id: 'viewed', label: 'Most viewed' },
              { id: 'new', label: 'Newest' },
            ],
            value: sort,
            onChange: (id) => setSort(id as 'foryou' | 'viewed' | 'new'),
          },
          {
            id: 'type',
            label: 'Type',
            options: [
              { id: 'all', label: 'All posts and clips' },
              { id: 'video', label: 'Videos' },
              { id: 'short', label: 'Shorts' },
              { id: 'post', label: 'Posts' },
            ],
            value: typeFilter,
            onChange: (id) => setTypeFilter(id as 'all' | 'video' | 'short' | 'post'),
          },
        ]}
      />
    </div>
  )
}
