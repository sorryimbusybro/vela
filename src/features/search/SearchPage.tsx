import { ArrowLeft, CircleAlert, Clock, Hash, Music2, Search, SearchX, TrendingUp, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { chipClass } from '../../components/ui/Chip'
import { EmptyState } from '../../components/ui/EmptyState'
import { FilterButton, FilterSheet } from '../../components/ui/FilterSheet'
import { iconButtonClass } from '../../components/ui/IconButton'
import { repository } from '../../data/repository'
import { TRENDING_SEARCHES } from '../../data/seed/search'
import { SOUNDS } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import {
  applyFilters,
  buildSuggestions,
  buildVocabulary,
  DEFAULT_FILTERS,
  discoveryAnchor,
  getItemStats,
  keywordCounts,
  rankPeople,
  rankSearch,
  rankSounds,
  rankTags,
  resolveQuery,
  sortRanked,
  topicSuggestions,
  type LengthFilter,
  type RankedItem,
  type SearchFilters,
  type SearchSort,
  type ShapeFilter,
  type Suggestion,
} from '../../lib/discovery'
import { searchCommunities, suggestedCommunities } from '../../lib/communities'
import { getTagCounts } from '../../lib/search'
import { hasShape } from '../../lib/shapes'
import { actions, useAppState } from '../../store/appStore'
import { getAllContent, getUser } from '../../store/selectors'
import type { ReactNode } from 'react'
import { CommunityRow } from '../communities/communityUi'
import { HashtagCard, PersonResult, PostRow, ShortRow, SoundRow, VideoRow } from './SearchRows'

const TABS = [
  { id: 'top', label: 'All' },
  { id: 'videos', label: 'Videos' },
  { id: 'posts', label: 'Posts' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'people', label: 'People' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'hashtags', label: 'Hashtags' },
] as const
type TabId = (typeof TABS)[number]['id']
const CONTENT_TABS: TabId[] = ['top', 'videos', 'posts', 'shorts']
/** Scroll spots per history entry, so Back from a result lands on the same rows. */
const savedScroll = new Map<string, number>()

const SORTS: Array<{ id: SearchSort; label: string }> = [
  { id: 'relevance', label: 'Relevance' },
  { id: 'newest', label: 'Newest' },
  { id: 'liked', label: 'Most liked' },
  { id: 'viewed', label: 'Most viewed' },
]

const SHAPES: Array<{ id: ShapeFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Videos' },
  { id: 'photo', label: 'Photos' },
  { id: 'short', label: 'Shorts' },
]

const LENGTHS: Array<{ id: Exclude<LengthFilter, 'any'>; label: string }> = [
  { id: 'under1', label: 'Under 1 min' },
  { id: 'oneToThree', label: '1–3 min' },
  { id: 'over3', label: 'Over 3 min' },
]

/** Small text action, like the "See all" links on the older Home rows. */
const TEXT_ACTION =
  '-mr-2 inline-flex h-11 items-center rounded-sm px-2 text-meta font-semibold text-accent md:mr-0 transition-colors duration-[120ms] hover:bg-surface-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

function SectionRow({ title, count, action }: { title: string; count?: number; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-3 md:px-0">
      <h2 className="text-title-2 text-text">
        {title}
        {count !== undefined ? <span className="ml-1.5 text-meta font-normal tabular-nums text-text-3">{count}</span> : null}
      </h2>
      {action}
    </div>
  )
}

/**
 * Search: typeahead, recent searches, capsule tabs with counts, typo correction, sort and filter
 * capsules, and People, Sounds and Hashtags results. Everything reads local data, so results
 * appear at once and the page works offline.
 */
export function SearchPage() {
  usePageTitle('Search')
  const state = useAppState()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const q = (params.get('q') ?? '').trim()
  const tabParam = params.get('tab')
  const tab: TabId = TABS.some((entry) => entry.id === tabParam) ? (tabParam as TabId) : 'top'
  const sortParam = params.get('sort')
  const sort: SearchSort = SORTS.some((entry) => entry.id === sortParam) ? (sortParam as SearchSort) : 'relevance'
  const exact = params.get('exact') === '1'

  const inputRef = useRef<HTMLInputElement>(null)
  const [input, setInput] = useState(q)
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS)
  const [busy, setBusy] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  // Text inputs match :focus-visible even after a tap. This flag removes the ring for taps
  // and puts the 2px keyboard ring back as soon as a key is used.
  const [tapFocus, setTapFocus] = useState(false)

  // Local data is read once per state change; there is no network call anywhere on this page.
  const items = useMemo(() => getAllContent(state), [state])
  const users = useMemo(() => repository.getUsers().map((user) => getUser(state, user.id) ?? user), [state])
  const tagCounts = useMemo(() => getTagCounts(items), [items])
  const keywords = useMemo(() => keywordCounts(items, users), [items, users])
  const vocabulary = useMemo(() => buildVocabulary(items, users, SOUNDS), [items, users])
  const stats = useMemo(() => getItemStats(items, state), [items, state])
  const anchor = useMemo(() => discoveryAnchor(items), [items])

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'ArrowUp' || event.key === 'ArrowDown') setTapFocus(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // The page is a lazy chunk, so the shell's ScrollRestoration can run before the rows exist.
  // Save the spot per history entry here and put it back after the first real render.
  useEffect(() => {
    const key = location.key
    // Ignore a zero: leaving the page resets the window scroll before this listener is removed.
    const onScroll = () => {
      if (window.scrollY > 0) savedScroll.set(key, window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.key])

  // Keyed by history entry, so a second effect run in development is a no-op and the frame
  // callbacks below are never cancelled before they land.
  const restoredKeyRef = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (restoredKeyRef.current === location.key) return
    restoredKeyRef.current = location.key
    const y = savedScroll.get(location.key)
    if (!y) return
    const here = window.location.pathname + window.location.search
    const apply = () => {
      if (window.location.pathname + window.location.search === here) window.scrollTo(0, y)
    }
    apply()
    window.requestAnimationFrame(() => {
      apply()
      window.setTimeout(apply, 60)
    })
  }, [location.key])

  // A new query starts from a clean filter set; the URL query is the single source for results.
  useEffect(() => {
    setInput(q)
  }, [q])
  useEffect(() => {
    setFilters(DEFAULT_FILTERS)
  }, [q])

  // Keep the active result-type chip in view (the row scrolls sideways on phones).
  useEffect(() => {
    if (!q) return
    const el = chipRefs.current[tab]
    if (!el) return
    const reduce = document.documentElement.classList.contains('reduce-motion')
    el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [tab, q])

  // Short, honest status: 'Searching…' is shown for the frame the new results are computed.
  useEffect(() => {
    if (!q) {
      setBusy(false)
      return
    }
    setBusy(true)
    const raf = window.requestAnimationFrame(() => setBusy(false))
    return () => window.cancelAnimationFrame(raf)
  }, [q, tab, sort])

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          for (const [key, value] of Object.entries(changes)) {
            if (value === null) next.delete(key)
            else next.set(key, value)
          }
          return next
        },
        { replace: false },
      )
    },
    [setParams],
  )

  const submit = useCallback(
    (raw: string) => {
      const text = raw.trim()
      if (!text) return
      actions.addRecentSearch(text)
      setFocused(false)
      setActive(-1)
      inputRef.current?.blur()
      setInput(text)
      updateParams({ q: text, exact: null })
    },
    [updateParams],
  )

  const goBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  const clearInput = () => {
    setInput('')
    setActive(-1)
    setFocused(false)
    inputRef.current?.focus()
    if (q) updateParams({ q: null, exact: null, tab: null, sort: null })
  }

  // Typeahead: built from the typed text while the box is focused.
  const trimmedInput = input.trim()
  const suggestions = useMemo<Suggestion[]>(
    () =>
      focused && trimmedInput.length > 0
        ? buildSuggestions(trimmedInput, { items, users, sounds: SOUNDS, tagCounts, keywords })
        : [],
    [focused, trimmedInput, items, users, tagCounts, keywords],
  )
  const showSuggestions = focused && trimmedInput.length > 0 && (trimmedInput !== q || active >= 0)

  const choose = (suggestion: Suggestion) => {
    if (suggestion.to) {
      setFocused(false)
      setActive(-1)
      inputRef.current?.blur()
      navigate(suggestion.to)
      return
    }
    submit(suggestion.submit ?? suggestion.label)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (suggestions.length === 0) return
      event.preventDefault()
      setFocused(true)
      setActive((index) => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      if (suggestions.length === 0) return
      event.preventDefault()
      setActive((index) => (index <= 0 ? suggestions.length - 1 : index - 1))
    } else if (event.key === 'Escape' && showSuggestions) {
      event.preventDefault()
      setFocused(false)
      setActive(-1)
      inputRef.current?.blur()
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const picked = active >= 0 ? suggestions[active] : undefined
    if (picked) choose(picked)
    else submit(input)
  }

  // Results for the submitted query.
  const resolved = useMemo(() => resolveQuery(q, vocabulary, exact), [q, vocabulary, exact])
  const ranked = useMemo(
    () => (q ? sortRanked(rankSearch(items, resolved, { users, state, stats }), sort) : []),
    [q, items, resolved, users, state, stats, sort],
  )
  // Tab counts ignore the shape chip so every tab keeps a sensible number.
  const rankedByOtherFilters = useMemo(() => applyFilters(ranked, { ...filters, shape: 'all' }, state, anchor), [ranked, filters, state, anchor])
  const filtered = useMemo(() => applyFilters(ranked, filters, state, anchor), [ranked, filters, state, anchor])
  const peopleHits = useMemo(() => (q ? rankPeople(users, resolved, items) : []), [q, users, resolved, items])
  const communityHits = useMemo(() => (q ? searchCommunities(state, resolved.effective, 3) : []), [state, q, resolved.effective])
  const soundHits = useMemo(() => (q ? rankSounds(SOUNDS, resolved, items) : []), [q, resolved, items])
  const tagHits = useMemo(() => (q ? rankTags(tagCounts, resolved, items, state) : []), [q, tagCounts, resolved, items, state])
  const videos = useMemo(() => filtered.filter((entry) => hasShape(entry.item, 'video')), [filtered])
  const posts = useMemo(() => filtered.filter((entry) => hasShape(entry.item, 'post')), [filtered])
  const shorts = useMemo(() => filtered.filter((entry) => hasShape(entry.item, 'short')), [filtered])
  const suggestedTopics = useMemo(() => topicSuggestions(items, state, [resolved.effective, resolved.typed], 3), [items, state, resolved])

  const counts: Record<TabId, number | null> = {
    top: null,
    videos: rankedByOtherFilters.filter((entry) => hasShape(entry.item, 'video')).length,
    posts: rankedByOtherFilters.filter((entry) => hasShape(entry.item, 'post')).length,
    shorts: rankedByOtherFilters.filter((entry) => hasShape(entry.item, 'short')).length,
    people: peopleHits.length,
    sounds: soundHits.length,
    hashtags: tagHits.length,
  }

  const setFilter = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }
  const filtersActive = filters.shape !== 'all' || filters.following || filters.watched !== 'any' || filters.length !== 'any' || filters.week
  const clearFilters = () => setFilters(DEFAULT_FILTERS)

  const renderRanked = (list: RankedItem[], limit?: number) => {
    const shown = limit ? list.slice(0, limit) : list
    return (
      <ul className="flex flex-col">
        {shown.map(({ item, fields }) => {
          if (hasShape(item, 'video')) return <VideoRow key={item.id} item={item} hint={fields} />
          if (hasShape(item, 'short')) return <ShortRow key={item.id} item={item} hint={fields} />
          return <PostRow key={item.id} item={item} hint={fields} />
        })}
      </ul>
    )
  }

  const activeTotal = tab === 'top' ? filtered.length : tab === 'videos' ? videos.length : tab === 'posts' ? posts.length : tab === 'shorts' ? shorts.length : null

  const isContentTab = CONTENT_TABS.includes(tab)
  const tabLabel = TABS.find((entry) => entry.id === tab)?.label ?? 'results'

  const clearFiltersAction = filtersActive ? (
    <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
      Clear filters
    </Button>
  ) : undefined

  const emptyTab = (title: string) => (
    <EmptyState
      icon={SearchX}
      title={title}
      help={filtersActive ? 'No result matches these filters. Clear a filter or try another tab.' : 'Try a shorter word, check the spelling, or look in another tab.'}
      action={clearFiltersAction}
    />
  )

  const header = (
    <header className="sticky top-0 z-20 border-b border-line bg-bg">
      <div className="mx-auto flex w-full max-w-[760px] items-center gap-1 px-2 py-1.5 md:px-4">
        <button
          type="button"
          aria-label="Go back"
          onClick={goBack}
          className={iconButtonClass('ghost', 'md', 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent')}
        >
          <ArrowLeft size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
        <form role="search" onSubmit={onSubmit} className="relative min-w-0 flex-1">
          <Search size={18} strokeWidth={1.8} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3" />
          <input
            ref={inputRef}
            type="search"
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              setActive(-1)
            }}
            onFocus={() => setFocused(true)}
            onPointerDown={() => setTapFocus(true)}
            onBlur={() => {
              setFocused(false)
              setActive(-1)
            }}
            onKeyDown={onKeyDown}
            placeholder="Search people, videos, sounds, tags"
            aria-label="Search Vela"
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls="search-suggestions"
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `search-suggestion-${active}` : undefined}
            enterKeyHint="search"
            maxLength={100}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className={cn(
              'h-11 w-full rounded-[6px] border border-line bg-surface pl-10 pr-10 text-body text-text placeholder:text-text-3 outline-none transition-colors duration-[150ms] focus:border-line-strong [&::-webkit-search-cancel-button]:hidden',
              // Tap: no ring at all. Keyboard: the 2px accent ring (see .search-keyboard-ring in
              // index.css, which has to out-rank the global "inputs never show a ring" rule).
              !tapFocus && 'search-keyboard-ring',
            )}
          />
          {input ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={clearInput}
              className="absolute right-0.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-sm text-text-3 transition-colors hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent"
            >
              <X size={17} strokeWidth={1.8} aria-hidden="true" />
            </button>
          ) : null}
        </form>
        {q ? (
          <FilterButton
            label="Sort and filter results"
            active={filtersActive || sort !== 'relevance'}
            onClick={() => setSheetOpen(true)}
          />
        ) : null}
      </div>

      {showSuggestions ? (
        <div
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full max-h-[70vh] overflow-y-auto border-b border-line bg-bg"
        >
          <ul id="search-suggestions" role="listbox" aria-label="Search suggestions" className="mx-auto w-full max-w-[760px] px-2 py-1.5 md:px-4">
            {suggestions.length === 0 ? (
              <li className="px-2 py-2.5 text-body-sm text-text-2">
                No suggestions. Press Enter to search “{trimmedInput}”.
              </li>
            ) : (
              suggestions.map((suggestion, index) => {
                const selected = index === active
                const rowClass = cn(
                  'flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors duration-[100ms]',
                  selected ? 'bg-surface-2' : 'hover:bg-surface-2',
                )
                const icon =
                  suggestion.kind === 'person' ? (
                    <Avatar name={suggestion.label.replace(/^@/, '')} src={suggestion.avatarUrl} size={28} alt="" />
                  ) : suggestion.kind === 'tag' ? (
                    <span className="grid size-7 place-items-center rounded-sm border border-line bg-surface-2 text-text">
                      <Hash size={15} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  ) : suggestion.kind === 'sound' ? (
                    <span className="grid size-7 place-items-center rounded-sm border border-line bg-surface-2 text-text">
                      <Music2 size={15} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="grid size-7 place-items-center rounded-full bg-surface-2 text-text-2">
                      <Search size={14} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  )
                const body = (
                  <>
                    {icon}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-medium text-text">{suggestion.label}</span>
                      <span className="block truncate text-meta text-text-2">{suggestion.sub}</span>
                    </span>
                  </>
                )
                return (
                  <li key={suggestion.id} id={`search-suggestion-${index}`} role="option" aria-selected={selected}>
                    {suggestion.to ? (
                      <Link to={suggestion.to} className={rowClass} onClick={() => choose(suggestion)}>
                        {body}
                      </Link>
                    ) : (
                      <button type="button" className={rowClass} onClick={() => choose(suggestion)}>
                        {body}
                      </button>
                    )}
                  </li>
                )
              })
            )}
          </ul>
          {suggestions.length > 0 ? (
            <p className="mx-auto w-full max-w-[760px] px-4 pb-1.5 text-micro text-text-3 md:px-6">↑ ↓ to move · Enter to search · Esc to close</p>
          ) : null}
        </div>
      ) : null}
    </header>
  )

  // No query yet: recent searches and trending searches.
  if (!q) {
    return (
      <div className="mx-auto w-full max-w-[760px] pb-20">
        {header}
        {items.length === 0 ? (
          <div className="px-4 py-6 md:px-4">
            <EmptyState
              icon={CircleAlert}
              title="Search is not ready"
              help="The local content could not be read. Reload the app to try again. Your saved searches are still on this device."
              action={
                <Button type="button" variant="secondary" size="sm" onClick={() => window.location.reload()}>
                  Reload
                </Button>
              }
            />
          </div>
        ) : (
          <section className="px-4 pt-3 md:px-4" aria-label="Search start">
            {state.recentSearches.length > 0 ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-title-2 text-text">Recent searches</h2>
                  <button type="button" onClick={() => actions.clearRecentSearches()} className={TEXT_ACTION}>
                    Clear all
                  </button>
                </div>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {state.recentSearches.map((entry) => (
                    <li key={entry.query} className="inline-flex h-8 items-center rounded-sm border border-line bg-surface pl-0.5">
                      <button
                        type="button"
                        onClick={() => submit(entry.query)}
                        className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-sm pl-2.5 pr-1 text-meta font-medium text-text hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Clock size={14} strokeWidth={1.8} className="shrink-0 text-text-3" aria-hidden="true" />
                        <span className="max-w-[190px] truncate">{entry.query}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${entry.query} from recent searches`}
                        onClick={() => actions.removeRecentSearch(entry.query)}
                        className="grid size-7 shrink-0 place-items-center rounded-sm text-text-3 transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <X size={13} strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {suggestedCommunities(state, 3).length > 0 ? (
              <>
                <div className={cn('flex items-baseline justify-between gap-2', state.recentSearches.length > 0 && 'mt-5')}>
                  <h2 className="text-title-2 text-text">Suggested communities</h2>
                  <Link to="/communities" className="inline-flex h-11 items-center text-meta font-medium text-accent hover:underline">
                    See all
                  </Link>
                </div>
                <ul className="mb-5 mt-1 flex flex-col divide-y divide-line rounded-md border border-line px-3">
                  {suggestedCommunities(state, 3).map((community) => (
                    <CommunityRow key={community.id} community={community} />
                  ))}
                </ul>
              </>
            ) : null}

            <h2 className={cn('flex items-center gap-1.5 text-title-2 text-text', state.recentSearches.length > 0 && 'mt-5')}>
              <TrendingUp size={18} strokeWidth={1.8} className="text-accent" aria-hidden="true" />
              Trending searches
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {TRENDING_SEARCHES.map((term, index) => (
                <li key={term}>
                  <button type="button" onClick={() => submit(term)} className={chipClass(false)}>
                    <span className="text-meta tabular-nums text-text-3">{index + 1}</span>
                    {term}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-meta text-text-3">Searches stay on this device. Nothing is sent anywhere.</p>
          </section>
        )}
      </div>
    )
  }

  const emptyTop = (
    <EmptyState
      icon={SearchX}
      title={`No results for “${resolved.effective}”`}
      help={`Nothing here matches “${resolved.typed}” yet. Check the spelling, try a shorter word, or try one of these topics.`}
      action={
        <>
          {suggestedTopics.map((tag) => (
            <button key={tag} type="button" onClick={() => submit(`#${tag}`)} className={chipClass(false)}>
              #{tag}
            </button>
          ))}
        </>
      }
    />
  )

  const noFilteredResults = ranked.length > 0 && filtered.length === 0 && peopleHits.length === 0 && soundHits.length === 0 && tagHits.length === 0

  return (
    <div className="mx-auto w-full max-w-[760px] pb-20">
      {header}

      <div className="pt-3">
        {/* YouTube style: the sort icon lives in the search bar; result types are one scroll row of chips. */}
        <nav aria-label="Result types" className="chip-row items-center px-4 pb-1 pt-1.5 md:px-4">
          {TABS.map((entry) => {
            const selected = entry.id === tab
            const count = counts[entry.id]
            return (
              <button
                key={entry.id}
                ref={(el) => {
                  chipRefs.current[entry.id] = el
                }}
                type="button"
                aria-pressed={selected}
                onClick={() => updateParams({ tab: entry.id === 'top' ? null : entry.id })}
                className={chipClass(selected, 'snap-chip')}
              >
                {entry.label}
                {count !== null && count > 0 ? (
                  <span className={cn('text-meta font-normal tabular-nums', selected ? 'opacity-80' : 'text-text-3')}>{count}</span>
                ) : null}
              </button>
            )
          })}
        </nav>

        <p role="status" aria-live="polite" className="px-4 pt-1 text-meta text-text-3 md:px-4">
          {busy
            ? 'Searching…'
            : `${activeTotal ?? (tab === 'people' ? peopleHits.length : tab === 'sounds' ? soundHits.length : tagHits.length)} ${
                (activeTotal ?? 0) === 1 ? 'result' : 'results'
              } for “${resolved.effective}”`}
          {exact ? ' · searching exactly what you typed' : ''}
        </p>

        {resolved.corrected && !exact ? (
          <div className="mx-4 mt-2 rounded-md border border-line bg-surface-2 px-3 py-2 md:mx-4">
            <p className="text-body-sm text-text">
              Showing results for <span className="font-semibold">“{resolved.effective}”</span>
              <span className="text-text-2"> · you typed “{resolved.typed}”</span>
            </p>
            <button
              type="button"
              onClick={() => updateParams({ q: resolved.typed, exact: '1' })}
              className="mt-0.5 inline-flex h-8 items-center rounded-sm text-body-sm font-semibold text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Search instead for “{resolved.typed}”
            </button>
          </div>
        ) : null}

        {isContentTab && filtersActive ? (
          <div className="flex items-center justify-between gap-2 px-4 pt-1 md:px-4">
            <p className="text-meta text-text-3">Filters are on. Counts follow every filter except the type.</p>
            <button type="button" onClick={clearFilters} className={cn(TEXT_ACTION, 'shrink-0')}>
              Clear filters
            </button>
          </div>
        ) : null}

        <div className="mt-1">
          {tab === 'top' ? (
            ranked.length === 0 && peopleHits.length === 0 && communityHits.length === 0 && soundHits.length === 0 && tagHits.length === 0 ? (
              emptyTop
            ) : noFilteredResults ? (
              emptyTab(`No results for “${resolved.effective}” with these filters`)
            ) : (
              <>
                {peopleHits.length > 0 ? (
                  <section aria-label="People">
                    <SectionRow
                      title="People"
                      count={peopleHits.length}
                      action={
                        <button type="button" onClick={() => updateParams({ tab: 'people' })} className={TEXT_ACTION}>
                          See all
                        </button>
                      }
                    />
                    <ul>
                      {peopleHits.slice(0, 3).map((hit) => (
                        <PersonResult key={hit.user.id} user={hit.user} works={hit.works} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {communityHits.length > 0 ? (
                  <section aria-label="Communities">
                    <SectionRow title="Communities" count={communityHits.length} />
                    <ul className="flex flex-col divide-y divide-line px-4 md:px-4">
                      {communityHits.map((community) => (
                        <CommunityRow key={community.id} community={community} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {filtered.length > 0 ? (
                  <section aria-label="Top results">
                    <SectionRow title="Top results" count={filtered.length} />
                    {renderRanked(filtered, 6)}
                    {filtered.length > 6 ? (
                      <p className="px-4 pb-3 pt-2 text-meta text-text-3 md:px-4">
                        The first 6 by score. Use the Videos, Posts or Shorts tabs for every result; sort and filters apply there too.
                      </p>
                    ) : null}
                  </section>
                ) : null}

                {soundHits.length > 0 ? (
                  <section aria-label="Sounds">
                    <SectionRow
                      title="Sounds"
                      count={soundHits.length}
                      action={
                        <button type="button" onClick={() => updateParams({ tab: 'sounds' })} className={TEXT_ACTION}>
                          See all sounds
                        </button>
                      }
                    />
                    <ul>
                      {soundHits.slice(0, 2).map((hit) => (
                        <SoundRow key={hit.sound.id} sound={hit.sound} localCount={hit.localUses} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {tagHits.length > 0 ? (
                  <section aria-label="Hashtags">
                    <SectionRow
                      title="Hashtags"
                      count={tagHits.length}
                      action={
                        <button type="button" onClick={() => updateParams({ tab: 'hashtags' })} className={TEXT_ACTION}>
                          See all hashtags
                        </button>
                      }
                    />
                    <ul>
                      {tagHits.slice(0, 2).map((hit) => (
                        <HashtagCard key={hit.tag} tag={hit.tag} items={hit.top} totalCount={hit.count} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                <p className="px-4 pb-3 pt-5 text-meta text-text-3 md:px-4">
                  Ranked by text match first (tag and handle hits beat body text), then likes, saves, views, watch time from your history and how new the post is.
                </p>
              </>
            )
          ) : tab === 'videos' ? (
            videos.length > 0 ? (
              renderRanked(videos)
            ) : (
              emptyTab(`No videos for “${resolved.effective}”`)
            )
          ) : tab === 'posts' ? (
            posts.length > 0 ? (
              renderRanked(posts)
            ) : (
              emptyTab(`No posts for “${resolved.effective}”`)
            )
          ) : tab === 'shorts' ? (
            shorts.length > 0 ? (
              renderRanked(shorts)
            ) : (
              emptyTab(`No shorts for “${resolved.effective}”`)
            )
          ) : tab === 'people' ? (
            peopleHits.length > 0 ? (
              <ul aria-label="People results">
                {peopleHits.map((hit) => (
                  <PersonResult key={hit.user.id} user={hit.user} works={hit.works} />
                ))}
              </ul>
            ) : (
              emptyTab(`No people for “${resolved.effective}”`)
            )
          ) : tab === 'sounds' ? (
            soundHits.length > 0 ? (
              <ul aria-label="Sound results">
                {soundHits.map((hit) => (
                  <SoundRow key={hit.sound.id} sound={hit.sound} localCount={hit.localUses} />
                ))}
              </ul>
            ) : (
              emptyTab(`No sounds for “${resolved.effective}”`)
            )
          ) : tagHits.length > 0 ? (
            <ul aria-label="Hashtag results">
              {tagHits.map((hit) => (
                <HashtagCard key={hit.tag} tag={hit.tag} items={hit.top} totalCount={hit.count} />
              ))}
            </ul>
          ) : (
            emptyTab(`No hashtags for “${resolved.effective}”`)
          )}
        </div>

        <p className="sr-only" aria-live="polite">
          {tabLabel} results for {resolved.effective}
        </p>
      </div>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sort and filter"
        description={resolved.effective ? `Results for “${resolved.effective}”` : undefined}
        groups={[
          {
            id: 'sort',
            label: 'Sort by',
            options: SORTS,
            value: sort,
            onChange: (id) => updateParams({ sort: id === 'relevance' ? null : id }),
          },
          {
            id: 'type',
            label: 'Type',
            options: SHAPES,
            value: filters.shape,
            onChange: (id) => setFilter('shape', id as ShapeFilter),
          },
          {
            id: 'who',
            label: 'People',
            options: [
              { id: 'anyone', label: 'Anyone' },
              { id: 'following', label: 'People you follow' },
            ],
            value: filters.following ? 'following' : 'anyone',
            onChange: (id) => setFilter('following', id === 'following'),
          },
          {
            id: 'watched',
            label: 'Watched',
            options: [
              { id: 'any', label: 'Any' },
              { id: 'watched', label: 'Watched' },
              { id: 'unwatched', label: 'Not watched' },
            ],
            value: filters.watched,
            onChange: (id) => setFilter('watched', id as SearchFilters['watched']),
          },
          {
            id: 'length',
            label: 'Length',
            options: [{ id: 'any', label: 'Any length' }, ...LENGTHS],
            value: filters.length,
            onChange: (id) => setFilter('length', id as LengthFilter),
          },
          {
            id: 'week',
            label: 'When',
            options: [
              { id: 'any', label: 'Any time' },
              { id: 'week', label: 'This week' },
            ],
            value: filters.week ? 'week' : 'any',
            onChange: (id) => setFilter('week', id === 'week'),
          },
        ]}
        footer={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="h-11 flex-1"
              disabled={!filtersActive && sort === 'relevance'}
              onClick={() => {
                clearFilters()
                updateParams({ sort: null })
              }}
            >
              Reset
            </Button>
            <Button type="button" size="lg" className="h-11 flex-1" onClick={() => setSheetOpen(false)}>
              Show results
            </Button>
          </div>
        }
      />
    </div>
  )
}
