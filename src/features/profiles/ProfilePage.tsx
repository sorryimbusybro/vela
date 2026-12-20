import { Settings, UserRound } from 'lucide-react'
import { useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconLink } from '../../components/ui/IconButton'
import { MY_HANDLE, MY_NAME } from '../../config'
import { repository } from '../../data/repository'
import { usePageTitle } from '../../hooks/usePageTitle'

export function ProfilePage() {
  const { handle = '' } = useParams()
  const isOwn = handle === MY_HANDLE
  const user = repository.getUserByHandle(handle)
  const displayName = user?.name ?? (isOwn ? MY_NAME : `@${handle}`)
  usePageTitle(isOwn ? 'You' : `@${handle}`)

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <header className="flex items-start justify-between gap-4 px-4 pb-2 pt-5 md:px-6 md:pt-8 xl:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Avatar name={displayName} src={user?.avatarUrl} size={96} alt={user ? user.name : ''} />
          <div className="min-w-0">
            <h1 className="truncate text-title-1 text-text md:text-display">
              {isOwn ? MY_NAME : `@${handle}`}
            </h1>
            {isOwn ? <p className="mt-0.5 text-body-sm text-text-2">@{MY_HANDLE}</p> : null}
          </div>
        </div>
        {isOwn ? (
          <IconLink to="/settings" label="Settings">
            <Settings size={22} aria-hidden="true" />
          </IconLink>
        ) : null}
      </header>

      {isOwn ? (
        <EmptyState
          icon={UserRound}
          title="Your profile is empty"
          help="Your posts, shorts, videos and playlists will appear here."
          action={
            <>
              <ButtonLink to="/library" variant="secondary" size="sm">
                Library
              </ButtonLink>
              <ButtonLink to="/history" variant="secondary" size="sm">
                History
              </ButtonLink>
            </>
          }
        />
      ) : (
        <EmptyState
          icon={UserRound}
          title="Profiles are not built yet"
          help="Avatars, bios, stats and content tabs will live here."
        />
      )}
    </div>
  )
}
