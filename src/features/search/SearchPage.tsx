import { ArrowLeft, Clock, Search, TrendingUp, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ChipLink } from '../../components/ui/Chip'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { repository } from '../../data/repository'
import { TRENDING_SEARCHES } from '../../data/seed/search'
import { SOUNDS } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { getTagCounts, searchContent, searchPeople, searchSounds, searchTags } from '../../lib/search'
import { actions, useAppState } from '../../store/appStore'
import { getAllContent, getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'
import { PersonRow } from '../profiles/PersonRow'
import { PostRow, ShortRow, SoundRow, TagRow, VideoRow } from './SearchRows'

const GROUPS = [
  { id: 'top', label: 'Top' },
  { id: 'videos', label: 'Videos' },
  { id: 'shorts', label: 'Shorts' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'people', label: 'People' },
  { id: 'tags', label: 'Tags' },
] as const

type GroupId = (typeof GROUPS)[number]['id']

function isGroup(value: string | null): value is GroupId {
  return GROUPS.some((group) => group.id === value)
}

function groupHref(query: string, group: GroupId): string {
  const encoded = encodeURIComponent(query)
  return group === 'top' ? `/search?q=${encoded}` : `/search?q=${encoded}&group=${group}`
}

function SectionHeading({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <div className="flex items-center justify-between px-4 pb-1 pt-4 md:px-3">
      <h2 className="text-body-strong text-text">{title}</h2>
      {onSeeAll ? (
        <button
          type="button"
          onClick={onSeeAll}
          className="rounded-sm px-1 text-meta font-medium text-text-2 transition-colors duration-[120ms] hover:text-text"
        >
          See all
        </button>
      ) : null}
    </div>
  )
}

function GroupEmpty({ label, query }: { label: string; query: string }) {
  return (
    <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-3">
      No {label} for “{query}”.
    </p>
  )
}

/**
 * Search screen. Own sticky bar with back arrow, live search with a short debounce,
 * Enter to submit, flat group chips, recent searches and seeded trending terms.
 */
export function SearchPage() {
  usePageTitle('Search')
  const navigate = useNavigate()
  const state = useAppState()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const groupParam = params.get('group')
  const group: GroupId = isGroup(groupParam) ? groupParam : 'top'
  const [input, setInput] = useState(q)
  const inputRef = useRef<HTMLInputElement>(null)
  const pushedRef = useRef(q)
  const groupRef = useRef<GroupId>(group)
  groupRef.current = group
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)
  const closePost = useCallback(() => setOpenPost(null), [])

  // URL changed from outside the input (back button, chip, deep link): follow it.
  useEffect(() => {
    if (q !== pushedRef.current) {
      pushedRef.current = q
      setInput(q)
    }
  }, [q])

  // Live search: short debounce after typing, URL stays in sync without reload.
  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed === q) return
    const timer = window.setTimeout(() => {
      pushedRef.current = trimmed
      const next = new URLSearchParams()
      if (trimmed) {
        next.set('q', trimmed)
        if (groupRef.current !== 'top') next.set('group', groupRef.current)
      }
      setParams(next, { replace: true })
    }, 240)
    return () => window.clearTimeout(timer)
  }, [input, q, setParams])

  const runSearch = (raw: string) => {
    const next = raw.trim()
    if (!next) return
    pushedRef.current = next
    setInput(next)
    setParams(new URLSearchParams({ q: next }), { replace: true })
    actions.addRecentSearch(next)
  }

  const clearInput = () => {
    pushedRef.current = ''
    setInput('')
    setParams(new URLSearchParams(), { replace: true })
    inputRef.current?.focus()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const next = input.trim()
    if (!next) return
    runSearch(next)
    inputRef.current?.blur()
  }

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/')
  }

  const setGroup = (next: GroupId) => {
    pushedRef.current = q
    const search = new URLSearchParams()
    if (q) search.set('q', q)
    if (next !== 'top') search.set('group', next)
    setParams(search, { replace: true })
  }

  const items = useMemo(() => getAllContent(state), [state])
  const users = useMemo(() => repository.getUsers().map((user) => getUser(state, user.id) ?? user), [state])
  const tags = useMemo(() => getTagCounts(items), [items])
  const trimmedQuery = q.trim()

  const results = useMemo(() => {
    if (!trimmedQuery) return null
    return {
      content: searchContent(items, trimmedQuery, users),
      people: searchPeople(users, trimmedQuery),
      tags: searchTags(tags, trimmedQuery),
      sounds: searchSounds(SOUNDS, trimmedQuery),
    }
  }, [items, trimmedQuery, users, tags])

  const hasAny =
    !!results &&
    (results.people.length > 0 ||
      results.tags.length > 0 ||
      results.content.videos.length > 0 ||
      results.content.shorts.length > 0 ||
      results.content.posts.length > 0 ||
      results.sounds.length > 0)
  const topItem = results?.content.videos[0] ?? results?.content.shorts[0] ?? results?.content.posts[0]
  const recordTerm = () => {
    if (trimmedQuery) actions.addRecentSearch(trimmedQuery)
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-[720px] items-center gap-1 px-2 md:h-14 xl:h-16">
          <IconButton label="Go back" onClick={goBack} className="text-text">
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <form role="search" onSubmit={submit} className="relative flex min-w-0 flex-1 items-center">
            <Search size={18} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute left-3 text-text-3" />
            <input
              ref={inputRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoFocus
              autoComplete="off"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search people, videos, sounds, tags"
              aria-label="Search Vela"
              className="h-10 w-full rounded-sm border border-line bg-surface-2 pl-9 pr-10 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-surface focus-visible:outline-none"
            />
            {input ? (
              <button
                type="button"
                onClick={clearInput}
                aria-label="Clear search"
                title="Clear search"
                className="absolute right-1 grid size-8 place-items-center rounded-sm text-text-2 transition-colors duration-[120ms] hover:bg-surface-3 hover:text-text"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
          </form>
        </div>
        {trimmedQuery ? (
          <div className="mx-auto w-full max-w-[720px]">
            <div role="group" aria-label="Result groups" className="chip-row px-4 pb-2.5 md:px-3">
              {GROUPS.map((entry) => (
                <ChipLink key={entry.id} to={groupHref(trimmedQuery, entry.id)} selected={group === entry.id} replace>
                  {entry.label}
                </ChipLink>
              ))}
            </div>
          </div>
        ) : null}
      </header>

      <div className="mx-auto w-full max-w-[720px] pb-12">
        {!trimmedQuery ? (
          <div>
            {state.recentSearches.length > 0 ? (
              <section aria-label="Recent searches">
                <h2 className="px-4 pb-1 pt-5 text-body-strong text-text md:px-3">Recent</h2>
                <ul className="flex flex-col">
                  {state.recentSearches.map((entry) => (
                    <li key={entry.query} className="flex items-center gap-1 px-4 md:px-3">
                      <button
                        type="button"
                        onClick={() => runSearch(entry.query)}
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-sm py-2.5 text-left text-body-sm text-text transition-colors duration-[120ms] hover:text-accent"
                      >
                        <Clock size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-text-2" />
                        <span className="truncate">{entry.query}</span>
                      </button>
                      <IconButton
                        label={`Remove ${entry.query} from recent searches`}
                        size="sm"
                        onClick={() => actions.removeRecentSearch(entry.query)}
                        className="-mr-2 text-text-2 hover:text-text"
                      >
                        <X size={18} strokeWidth={1.75} aria-hidden="true" />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section aria-label="Trending searches">
              <h2 className="px-4 pb-1 pt-5 text-body-strong text-text md:px-3">Trending</h2>
              <ul className="flex flex-col">
                {TRENDING_SEARCHES.map((term, index) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => runSearch(term)}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3"
                    >
                      <span className="w-4 shrink-0 text-center text-meta font-semibold tabular-nums text-text-3">{index + 1}</span>
                      <TrendingUp size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-accent" />
                      <span className="truncate text-body-sm text-text">{term}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : !results || !hasAny ? (
          <div className="px-4 py-14 text-center">
            <p className="text-title-3 text-text">No results for “{trimmedQuery}”</p>
            <p className="mt-1 text-body-sm text-text-2">Check the spelling, or try a person, a title or a #tag.</p>
          </div>
        ) : (
          <>
            {group === 'top' ? (
              <>
                {topItem ? (
                  <section aria-label="Top result">
                    <SectionHeading title="Top result" />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {topItem.kind === 'video' ? (
                        <VideoRow item={topItem} onOpen={recordTerm} />
                      ) : topItem.kind === 'short' ? (
                        <ShortRow item={topItem} onOpen={recordTerm} />
                      ) : (
                        <PostRow item={topItem} onOpen={() => setOpenPost(topItem)} />
                      )}
                    </ul>
                  </section>
                ) : null}

                {results.people.length > 0 ? (
                  <section aria-label="People results">
                    <SectionHeading title="People" onSeeAll={() => setGroup('people')} />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.people.slice(0, 3).map((person) => (
                        <PersonRow key={person.id} user={person} onNavigate={recordTerm} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {results.content.videos.length > 0 ? (
                  <section aria-label="Video results">
                    <SectionHeading title="Videos" onSeeAll={() => setGroup('videos')} />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.content.videos.slice(0, 3).map((item) => (
                        <VideoRow key={item.id} item={item} onOpen={recordTerm} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {results.content.shorts.length > 0 ? (
                  <section aria-label="Short results">
                    <SectionHeading title="Shorts" onSeeAll={() => setGroup('shorts')} />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.content.shorts.slice(0, 3).map((item) => (
                        <ShortRow key={item.id} item={item} onOpen={recordTerm} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {results.sounds.length > 0 ? (
                  <section aria-label="Sound results">
                    <SectionHeading title="Sounds" onSeeAll={() => setGroup('sounds')} />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.sounds.slice(0, 3).map((sound) => (
                        <SoundRow key={sound.id} sound={sound} onOpen={recordTerm} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {results.content.posts.length > 0 ? (
                  <section aria-label="Post results">
                    <SectionHeading title="Posts" />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.content.posts.slice(0, 2).map((item) => (
                        <PostRow key={item.id} item={item} onOpen={() => setOpenPost(item)} />
                      ))}
                    </ul>
                  </section>
                ) : null}

                {results.tags.length > 0 ? (
                  <section aria-label="Tag results">
                    <SectionHeading title="Tags" onSeeAll={() => setGroup('tags')} />
                    <ul className="flex flex-col divide-y divide-line border-y border-line">
                      {results.tags.slice(0, 3).map((entry) => (
                        <TagRow key={entry.tag} tag={entry.tag} count={entry.count} onOpen={recordTerm} />
                      ))}
                    </ul>
                  </section>
                ) : null}
              </>
            ) : null}

            {group === 'videos' ? (
              results.content.videos.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line border-b border-line">
                  {results.content.videos.map((item) => (
                    <VideoRow key={item.id} item={item} onOpen={recordTerm} />
                  ))}
                </ul>
              ) : (
                <GroupEmpty label="videos" query={trimmedQuery} />
              )
            ) : null}

            {group === 'shorts' ? (
              results.content.shorts.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line border-b border-line">
                  {results.content.shorts.map((item) => (
                    <ShortRow key={item.id} item={item} onOpen={recordTerm} />
                  ))}
                </ul>
              ) : (
                <GroupEmpty label="shorts" query={trimmedQuery} />
              )
            ) : null}

            {group === 'sounds' ? (
              results.sounds.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line border-b border-line">
                  {results.sounds.map((sound) => (
                    <SoundRow key={sound.id} sound={sound} onOpen={recordTerm} />
                  ))}
                </ul>
              ) : (
                <GroupEmpty label="sounds" query={trimmedQuery} />
              )
            ) : null}

            {group === 'people' ? (
              results.people.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line border-b border-line">
                  {results.people.map((person) => (
                    <PersonRow key={person.id} user={person} onNavigate={recordTerm} />
                  ))}
                </ul>
              ) : (
                <GroupEmpty label="people" query={trimmedQuery} />
              )
            ) : null}

            {group === 'tags' ? (
              results.tags.length > 0 ? (
                <ul className="flex flex-col divide-y divide-line border-b border-line">
                  {results.tags.map((entry) => (
                    <TagRow key={entry.tag} tag={entry.tag} count={entry.count} onOpen={recordTerm} />
                  ))}
                </ul>
              ) : (
                <GroupEmpty label="tags" query={trimmedQuery} />
              )
            ) : null}
          </>
        )}
      </div>

      <Sheet open={openPost !== null} onClose={closePost} className="md:max-w-[520px]">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>
    </>
  )
}
