import { CirclePlay, X } from 'lucide-react'
import { useParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconLink } from '../../components/ui/IconButton'
import { usePageTitle } from '../../hooks/usePageTitle'

export function StoryPage() {
  const { handle = '' } = useParams()
  usePageTitle('Stories')

  return (
    <div className="relative flex min-h-dvh flex-col">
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
          title="Stories are not built yet"
          help={`Story rings and the full-screen viewer for @${handle} will live here.`}
          action={
            <ButtonLink to="/" variant="secondary">
              Go home
            </ButtonLink>
          }
        />
      </div>
    </div>
  )
}
