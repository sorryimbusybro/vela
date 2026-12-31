import { Plus, Search, UsersRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { joinedCommunityIds, searchCommunities, suggestedCommunities } from '../../lib/communities'
import { useAppState } from '../../store/appStore'
import { getCommunityById } from '../../store/selectors'
import { CommunityRow } from './communityUi'

/**
 * /communities: Your communities, Suggested, and a search field over every community.
 * Suggested comes from topics the person already follows or likes, and never repeats a community
 * that is already in Your communities.
 */
export function CommunitiesPage() {
  const state = useAppState()
  const [query, setQuery] = useState('')
  const joined = useMemo(
    () =>
      joinedCommunityIds(state)
        .map((id) => getCommunityById(state, id))
        .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [state],
  )
  const suggested = useMemo(() => {
    const joinedIds = new Set(joined.map((entry) => entry.id))
    return suggestedCommunities(state, 6).filter((entry) => !joinedIds.has(entry.id))
  }, [state, joined])
  const results = useMemo(() => searchCommunities(state, query, 12), [state, query])
  const trimmed = query.trim()

  return (
    <div className="mx-auto w-full max-w-[760px] pb-20">
      <PageHeader
        title="Communities"
        description="Small spaces with their own feed, rules and moderators."
        action={
          <ButtonLink to="/c/new" size="md" icon={<Plus size={16} strokeWidth={2.2} aria-hidden="true" />} className="h-11">
            New community
          </ButtonLink>
        }
      />

      <div className="px-4 md:px-6">
        <label className="relative block">
          <span className="sr-only">Search communities</span>
          <Search size={16} strokeWidth={1.9} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search communities"
            autoComplete="off"
            className="h-11 w-full rounded-sm border border-line bg-surface-2 pl-9 pr-3 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        </label>
      </div>

      {trimmed ? (
        <section aria-label="Community search results" className="px-4 pt-3 md:px-6">
          <h2 className="text-body-sm font-semibold text-text">
            Results for “{trimmed}” <span className="font-normal text-text-2">· {results.length}</span>
          </h2>
          {results.length === 0 ? (
            <EmptyState
              icon={UsersRound}
              title="No communities match"
              help="Try a topic like coffee, books or running."
              action={
                <Button type="button" variant="secondary" size="sm" className="h-11" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {results.map((community) => (
                <CommunityRow key={community.id} community={community} />
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <section aria-label="Your communities" className="px-4 pt-4 md:px-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-body font-semibold text-text">Your communities</h2>
              <span className="text-meta text-text-2">{joined.length} joined</span>
            </div>
            {joined.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title="You have not joined a community yet"
                help="Join one below and its posts show up here."
              />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {joined.map((community) => (
                  <CommunityRow key={community.id} community={community} />
                ))}
              </ul>
            )}
          </section>

          <section aria-label="Suggested communities" className="px-4 pt-5 md:px-6">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-body font-semibold text-text">Suggested for you</h2>
              <span className="text-meta text-text-2">From what you follow and like</span>
            </div>
            {suggested.length === 0 ? (
              <p className="py-3 text-body-sm text-text-2">
                You are in every public community we can suggest. <Link to="/c/new" className="font-medium text-accent hover:underline">Start a new one</Link>.
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {suggested.map((community) => (
                  <CommunityRow key={community.id} community={community} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  )
}
