import { FileText } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getContentById, getUser } from '../../store/selectors'
import { PostCard } from './PostCard'

/** Single post page. Shared links and comment links land here, with the comments sheet on top. */
export function PostPage() {
  const { id = '' } = useParams()
  const state = useAppState()
  const item = getContentById(state, id)
  const author = item ? getUser(state, item.authorId) : undefined
  usePageTitle(item?.kind === 'post' && author ? `Post by ${author.name}` : 'Post')

  if (!item || item.kind !== 'post' || !author) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-10 md:px-6">
        <EmptyState
          icon={FileText}
          title="This post is not here"
          help="The link may be old, or the post was removed. Try the Home feed."
          action={
            <ButtonLink to="/" variant="secondary" size="sm">
              Go to Home
            </ButtonLink>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[600px] md:px-6 md:py-4">
      <PostCard item={item} eager detail />
      <p className="px-4 pt-3 text-meta text-text-3 md:px-0">
        <Link to={`/u/${author.handle}`} className="hover:underline">
          More from @{author.handle}
        </Link>
      </p>
    </div>
  )
}
