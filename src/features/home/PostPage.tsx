import { ArrowLeft, FileText } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getContentById, getUser } from '../../store/selectors'
import { PostCard } from './PostCard'

// The comments thread is its own chunk: it loads the first time a post page opens.
const CommentsSheet = lazy(() => import('./CommentsSheet').then((module) => ({ default: module.CommentsSheet })))

/**
 * Full screen post page, X style: a top bar with a back button, the post at the top and the
 * comments below it, scrolling as one page. No slider and no modal sheet. Home cards and Inbox
 * rows both open this page. One tap back returns to the same feed spot.
 */
export function PostPage() {
  const { id = '' } = useParams()
  const state = useAppState()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const item = getContentById(state, id)
  const author = item ? getUser(state, item.authorId) : undefined
  usePageTitle(item?.kind === 'post' && author ? `Post by ${author.name}` : 'Post')

  const commentsParam = params.get('comments') === '1'
  const commentId = params.get('comment')

  const goBack = useCallback(() => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/')
  }, [navigate])

  // Shared comment links (/p/:id?comments=1) land with the comments in view.
  useEffect(() => {
    if (!item || !commentsParam) return
    const timer = window.setTimeout(() => {
      document.getElementById('post-comments')?.scrollIntoView({ block: 'start' })
    }, 120)
    return () => window.clearTimeout(timer)
  }, [item, commentsParam])

  if (!item || item.kind !== 'post' || !author) {
    return (
      <div className="mx-auto min-h-dvh w-full max-w-[680px] bg-bg px-4 py-10 md:px-6">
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
    <div className="min-h-dvh bg-bg text-text">
      <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-line bg-bg px-2">
        <button
          type="button"
          onClick={goBack}
          aria-label="Go back"
          className="grid size-11 place-items-center rounded-full text-text transition-colors duration-[120ms] hover:bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        >
          <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <h1 className="text-[16px] font-semibold leading-6 text-text">Post</h1>
      </header>

      <div className="mx-auto w-full max-w-[600px] pb-[calc(16px+env(safe-area-inset-bottom))] md:px-4 md:pt-4">
        <PostCard
          item={item}
          eager
          detail
          onComments={() => document.getElementById('post-comments')?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
        />
        <Suspense fallback={null}>
          <CommentsSheet inline open item={item} authorName={author.name} initialCommentId={commentId} onClose={() => undefined} />
        </Suspense>
        <p className="px-4 pt-3 text-meta text-text-3 md:px-0">
          <Link to={`/u/${author.handle}`} className="hover:underline">
            More from @{author.handle}
          </Link>
        </p>
      </div>
    </div>
  )
}
