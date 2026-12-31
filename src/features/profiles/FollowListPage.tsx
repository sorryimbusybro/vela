import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Tabs } from '../../components/ui/Tabs'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatCount } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import {
  followerCountWithLocal,
  followingCountWithLocal,
  getFollowerUsers,
  getFollowingUsers,
  resolveUser,
} from '../../store/selectors'
import { PersonRow } from './PersonRow'

/** Followers or following list. `?view=following` switches the list. */
export function FollowListPage() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const state = useAppState()
  const user = resolveUser(state, id)
  const view = params.get('view') === 'following' ? 'following' : 'followers'
  const label = view === 'following' ? 'Following' : 'Followers'
  usePageTitle(user ? `${label} · @${user.handle}` : label)

  const people = useMemo(() => {
    if (!user) return []
    return view === 'following' ? getFollowingUsers(state, user.id) : getFollowerUsers(state, user.id)
  }, [state, user, view])

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 py-14 text-center">
        <p className="text-title-3 text-text">This profile is not here</p>
        <p className="mt-1 text-body-sm text-text-2">The handle @{id.replace(/^@/, '')} does not match a creator in Vela.</p>
      </div>
    )
  }

  const total = view === 'following' ? followingCountWithLocal(state, user) : followerCountWithLocal(state, user)
  const tabs = [
    { id: 'followers', label: 'Followers', active: view === 'followers', to: `/u/${user.handle}/followers` },
    { id: 'following', label: 'Following', active: view === 'following', to: `/u/${user.handle}/followers?view=following` },
  ]

  return (
    <div className="mx-auto w-full max-w-[720px] pb-10">
      <header className="px-4 pb-2 pt-3 md:px-3">
        <h1 className="text-title-1 text-text md:text-display">{label}</h1>
        <p className="mt-0.5 text-meta text-text-2">
          <Link to={`/@${user.handle}`} className="hover:underline">
            @{user.handle}
          </Link>{' '}
          · {formatCount(total)}
        </p>
      </header>
      <div className="px-4 md:px-3">
        <Tabs items={tabs} label="Follow lists" variant="inline" equal={false} />
      </div>
      {people.length === 0 ? (
        <p className="px-4 py-14 text-center text-body-sm text-text-2">No one here yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border-b border-line">
          {people.map((person) => (
            <PersonRow key={person.id} user={person} />
          ))}
        </ul>
      )}
    </div>
  )
}
