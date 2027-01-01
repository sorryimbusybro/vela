import { ChevronRight, CircleAlert, Compass, FileText, Hash, Music2, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet'
import { repository } from '../../data/repository'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { getTrending, type TrendBoard, type TrendEntry } from '../../lib/discovery'
import { formatDate } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import { getAllContent, getUser } from '../../store/selectors'

const WINDOWS = [
  { id: 'week', label: 'This week' },
  { id: 'today', label: 'Today' },
  { id: 'rising', label: 'Rising' },
] as const
type WindowId = (typeof WINDOWS)[number]['id']


const GROUPS: Array<{ key: keyof Pick<TrendBoard, 'hashtags' | 'sounds' | 'creators' | 'posts'>; title: string; empty: string; icon: typeof Hash }> = [
  { key: 'hashtags', title: 'Hashtags', empty: 'No hashtags have posts in this window.', icon: Hash },
  { key: 'sounds', title: 'Sounds', empty: 'No sounds have posts in this window.', icon: Music2 },
  { key: 'creators', title: 'Creators', empty: 'No creators posted in this window.', icon: FileText },
  { key: 'posts', title: 'Posts', empty: 'No posts in this window.', icon: FileText },
]

function TrendThumb({ entry }: { entry: TrendEntry }) {
  const [failed, setFailed] = useState(false)
  const Icon = entry.kind === 'tag' ? Hash : entry.kind === 'sound' ? Music2 : FileText
  if (entry.kind === 'user') {
    return <Avatar name={entry.label} src={entry.avatarUrl} size={40} alt="" />
  }
  if (entry.image && !failed) {
    return (
      <img
        src={entry.image}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="size-10 shrink-0 rounded-sm border border-line bg-surface-2 object-cover"
      />
    )
  }
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-text-2">
      <Icon size={18} strokeWidth={1.8} />
    </span>
  )
}

function TrendRow({ entry, rank }: { entry: TrendEntry; rank: number }) {
  const top = rank <= 3
  return (
    <li>
      <Link to={entry.to} className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-6">
        <span
          aria-label={`Rank ${rank}${top ? ', top 3' : ''}`}
          className={cn(
            'grid size-6 shrink-0 place-items-center rounded-sm text-meta font-semibold tabular-nums',
            top ? 'bg-accent-soft text-accent' : 'text-text-3',
          )}
        >
          {rank}
        </span>
        <TrendThumb entry={entry} />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-body-sm font-semibold text-text">{entry.label}</span>
          <span className="block truncate text-meta text-text-3">{entry.sub}</span>
          <span className="mt-0.5 block text-meta text-text-2">{entry.why}</span>
        </span>
        <ChevronRight size={18} strokeWidth={1.8} className="shrink-0 text-text-3" aria-hidden="true" />
      </Link>
    </li>
  )
}

/**
 * Trending: This week, Today and Rising boards for hashtags, sounds, creators and posts.
 * Every number is local: the window ends at the newest post on this device, and change compares
 * against the window of equal length before it. Nothing is estimated or fetched.
 */
export function TrendingPage() {
  usePageTitle('Trending')
  const state = useAppState()
  const [params, setParams] = useSearchParams()
  const windowParam = params.get('window')
  const win: WindowId = WINDOWS.some((entry) => entry.id === windowParam) ? (windowParam as WindowId) : 'week'
  const [busy, setBusy] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sort, setSort] = useState<'trending' | 'views' | 'posts'>('trending')

  const items = useMemo(() => getAllContent(state), [state])
  const users = useMemo(() => repository.getUsers().map((user) => getUser(state, user.id) ?? user), [state])
  const data = useMemo(() => getTrending(items, state, users), [items, state, users])
  const board: TrendBoard = win === 'today' ? data.today : win === 'rising' ? data.rising : data.week

  useEffect(() => {
    setBusy(true)
    const raf = window.requestAnimationFrame(() => setBusy(false))
    return () => window.cancelAnimationFrame(raf)
  }, [win])

  const pickWindow = (id: WindowId) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (id === 'week') next.delete('window')
        else next.set('window', id)
        return next
      },
      { replace: false },
    )
  }

  const anchorDate = formatDate(new Date(data.anchor).toISOString())
  const windowRange =
    win === 'today'
      ? `Today counts posts from ${formatDate(new Date(board.start).toISOString())}.`
      : `This window covers ${formatDate(new Date(board.start).toISOString())} to ${formatDate(new Date(board.end - 1).toISOString())}.`
  const isEmptyBoard = board.hashtags.length === 0 && board.sounds.length === 0 && board.creators.length === 0 && board.posts.length === 0

  return (
    <div className="mx-auto w-full max-w-[760px] pb-16">
      <header className="px-4 pt-3 md:px-4">
        <div className="flex items-center gap-2">
          <h1 className="text-title-1 text-text md:text-display">Trending</h1>
          <span className="min-w-0 flex-1 text-meta tabular-nums text-text-3">{board.posts.length} posts</span>
          <FilterButton label="Sort Trending" active={sort !== 'trending'} onClick={() => setSheetOpen(true)} />
        </div>
        <p role="status" aria-live="polite" className="mt-0.5 text-meta text-text-3">
          {busy ? 'Updating…' : windowRange} Windows end at the newest post on this device ({anchorDate}).
        </p>
      </header>

      {/* Window switch: plain text with an underline, like the Home Mix row. */}
      <nav aria-label="Trending window" className="no-scrollbar mt-2 flex h-10 items-stretch overflow-x-auto border-b border-line px-4 md:px-4">
        {WINDOWS.map((entry) => {
          const selected = entry.id === win
          return (
            <button
              key={entry.id}
              type="button"
              aria-pressed={selected}
              onClick={() => pickWindow(entry.id)}
              className={cn(
                'relative flex h-full shrink-0 items-center gap-1 whitespace-nowrap px-2.5 text-body-sm transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                selected
                  ? 'font-semibold text-text after:absolute after:bottom-0 after:left-2.5 after:right-2.5 after:h-[2px] after:rounded-full after:bg-accent'
                  : 'font-medium text-text-2 hover:text-text',
              )}
            >
              {entry.id === 'rising' ? <TrendingUp size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
              {entry.label}
            </button>
          )
        })}
      </nav>

      {items.length === 0 ? (
        <EmptyState
          icon={CircleAlert}
          title="Trending could not load"
          help="The local content could not be read. Reload the app to try again."
          action={
            <Button type="button" variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          }
        />
      ) : isEmptyBoard ? (
        <EmptyState
          icon={Compass}
          title="Nothing trending in this window"
          help="No posts fall inside this window yet. Try This week, or post something to start a trend."
          action={
            win !== 'week' ? (
              <Button type="button" variant="secondary" size="sm" onClick={() => pickWindow('week')}>
                See This week
              </Button>
            ) : undefined
          }
        />
      ) : (
        GROUPS.map((group) => {
          const raw = board[group.key]
          const entries =
            sort === 'trending'
              ? raw
              : [...raw].sort((a, b) => (sort === 'views' ? b.views - a.views : b.posts - a.posts) || a.label.localeCompare(b.label))
          return (
            <section key={group.key} aria-label={`${group.title} trending`} className="mt-3">
              <h2 className="flex items-center gap-1.5 border-b border-line px-4 pb-1.5 pt-2 text-title-2 text-text md:px-4">
                <group.icon size={18} strokeWidth={1.8} className="text-text-3" aria-hidden="true" />
                {group.title}
                <span className="text-meta font-normal tabular-nums text-text-3">{entries.length}</span>
              </h2>
              {entries.length > 0 ? (
                <ol>
                  {entries.map((entry, index) => (
                    <TrendRow key={entry.id} entry={entry} rank={index + 1} />
                  ))}
                </ol>
              ) : (
                <p className="px-4 py-3 text-body-sm text-text-2 md:px-4">{group.empty}</p>
              )}
            </section>
          )
        })
      )}

      <p className="mt-6 border-t border-line px-4 pt-3 text-meta text-text-3 md:px-4">
        Why these numbers: views are the bundled demo views plus views on this device, and likes work the same way. “Posts” counts posts, shorts and
        videos created in the window. Change compares the window with the same length right before it; “new” means nothing matched in that earlier
        window. Rising lists entries that are up at least 10% or are new with real posts. Nothing here is estimated.
      </p>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sort Trending"
        description="Each board is sorted on its own"
        groups={[
          {
            id: 'sort',
            label: 'Sort boards by',
            options: [
              { id: 'trending', label: 'Trending (default order)' },
              { id: 'views', label: 'Most views' },
              { id: 'posts', label: 'Most posts' },
            ],
            value: sort,
            onChange: (id) => setSort(id as 'trending' | 'views' | 'posts'),
          },
        ]}
      />
    </div>
  )
}
