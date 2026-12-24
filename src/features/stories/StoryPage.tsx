import { CirclePlay, X } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconLink } from '../../components/ui/IconButton'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getAllContent, isStoryExpired, resolveUser } from '../../store/selectors'
import { StoryViewer } from '../home/StoryViewer'

/** /stories/:handle: full-screen viewer for one person's active stories, opened at the first unseen one. */
export function StoryPage() {
  const { handle = '' } = useParams()
  const state = useAppState()
  const navigate = useNavigate()
  const user = resolveUser(state, handle)
  usePageTitle(user ? `${user.name} story` : 'Stories')

  const stories = useMemo(() => {
    if (!user) return []
    return getAllContent(state)
      .filter((item) => item.kind === 'story' && item.authorId === user.id && !isStoryExpired(state, item))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }, [state, user])

  const close = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/')
  }

  if (!user || stories.length === 0) {
    return (
      <div className="relative flex min-h-dvh flex-col bg-bg">
        <IconLink
          to="/"
          label="Close stories"
          className="absolute right-2 top-[calc(env(safe-area-inset-top)+8px)] z-10 text-text"
        >
          <X size={26} aria-hidden="true" />
        </IconLink>
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={CirclePlay}
            title="No story right now"
            help={user ? `${user.name} has no active story. Stories last 24 hours.` : 'This story link does not match anyone.'}
            action={
              <ButtonLink to="/" variant="secondary" size="sm">
                Go home
              </ButtonLink>
            }
          />
        </div>
      </div>
    )
  }

  const firstUnseen = stories.findIndex((story) => !state.seen.includes(story.id))
  const startIndex = firstUnseen >= 0 ? firstUnseen : 0

  return <StoryViewer stories={stories} startIndex={startIndex} onClose={close} />
}
