import { Bookmark, ChevronRight, FileText, Heart, History, LayoutGrid, MessageCircle, Trash2 } from 'lucide-react'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ChipLink } from '../../components/ui/Chip'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatCount, relativeTime } from '../../lib/format'
import { deleteLocalFile } from '../../lib/localMedia'
import { actions, useAppState } from '../../store/appStore'
import {
  getContentByAuthor,
  getContentById,
  getLikedContent,
  getOwnComments,
  getSavedContent,
  getSessionUser,
  getWatchHistory,
} from '../../store/selectors'
import type { ContentItem, Draft } from '../../types/models'
import { PostCard } from '../home/PostCard'
import { ProfileGrid } from '../profiles/ProfileGrid'

const VIEWS = [
  { id: 'posts', label: 'Your posts', icon: LayoutGrid },
  { id: 'drafts', label: 'Drafts', icon: FileText },
  { id: 'liked', label: 'Liked', icon: Heart },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'comments', label: 'Comments', icon: MessageCircle },
  { id: 'history', label: 'Watch history', icon: History },
] as const

type ViewId = (typeof VIEWS)[number]['id']

const KIND_LABEL: Record<Draft['kind'], string> = { short: 'Short', video: 'Video', post: 'Post' }
const CONTENT_WORD: Record<ContentItem['kind'], string> = { short: 'short', video: 'video', post: 'post', story: 'story' }

function contentLink(item: ContentItem): string | null {
  if (item.kind === 'video') return `/watch/${item.id}`
  if (item.kind === 'short') return `/shorts/${item.id}`
  return null
}

function DraftRow({ draft }: { draft: Draft }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [previewFailed, setPreviewFailed] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const showPreview = !!draft.posterDataUrl && !previewFailed
  const edited = !!draft.updatedAt && draft.updatedAt !== draft.createdAt
  const stamp = draft.updatedAt ?? draft.createdAt
  const resumeInStudio = !!draft.edit?.edited
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-sm border border-line bg-surface-2 text-text-3">
        {showPreview && draft.posterDataUrl ? (
          <img
            src={draft.posterDataUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setPreviewFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          <FileText size={20} strokeWidth={1.75} aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body-sm font-medium text-text">{draft.caption.trim().split('\n')[0] || 'Untitled draft'}</p>
        <p className="text-meta text-text-2">
          {KIND_LABEL[draft.kind]} · {edited ? 'Edited' : 'Saved'}{' '}
          <time dateTime={stamp}>{relativeTime(stamp)}</time>
          {resumeInStudio ? ' · studio edit' : ''}
        </p>
      </div>
      <Button
        variant="secondary"
        size="md"
        className="h-9 shrink-0 px-3 text-body-sm"
        onClick={() => navigate(resumeInStudio ? `/studio?draft=${draft.id}` : `/upload?draft=${draft.id}`)}
      >
        {resumeInStudio ? 'Edit' : 'Open'}
      </Button>
      <IconButton label="Delete draft" className="shrink-0" onClick={() => setConfirmOpen(true)}>
        <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
      </IconButton>
      <Sheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete this draft?"
        description="The draft and its files are removed from this device. This cannot be undone."
      >
        <div className="flex flex-col gap-2 pt-1">
          <Button
            type="button"
            className="w-full !bg-danger"
            onClick={() => {
              void Promise.all(draft.mediaKeys.map((key) => deleteLocalFile(key)))
              actions.removeDraft(draft.id)
              setConfirmOpen(false)
              toast.show('Draft deleted', { tone: 'success' })
            }}
          >
            Delete draft
          </Button>
          <Button type="button" variant="secondary" className="w-full" onClick={() => setConfirmOpen(false)}>
            Keep draft
          </Button>
        </div>
      </Sheet>
    </li>
  )
}

function CommentRow({ children, item, onOpenPost }: { children: ReactNode; item: ContentItem | undefined; onOpenPost: (item: ContentItem) => void }) {
  const media = item?.media[0]
  const link = item ? contentLink(item) : null
  const inner = (
    <>
      <span className="min-w-0 flex-1">{children}</span>
      {media ? (
        <img
          src={media.posterUrl ?? media.url}
          alt=""
          width={44}
          height={44}
          loading="lazy"
          decoding="async"
          className="size-11 shrink-0 rounded-sm border border-line object-cover"
        />
      ) : null}
    </>
  )
  if (item && link) {
    return (
      <Link to={link} className="flex items-center gap-3 rounded-sm px-2 py-3 transition-colors duration-[120ms] hover:bg-surface-2">
        {inner}
      </Link>
    )
  }
  if (item && item.kind === 'post') {
    return (
      <button type="button" onClick={() => onOpenPost(item)} className="flex w-full items-center gap-3 rounded-sm px-2 py-3 text-left transition-colors duration-[120ms] hover:bg-surface-2">
        {inner}
      </button>
    )
  }
  return <div className="flex items-center gap-3 px-2 py-3">{inner}</div>
}

/** Your activity: a plain list of six rows, each opening a filtered view of real store data. */
export function ActivityPage() {
  usePageTitle('Your activity')
  const state = useAppState()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const rawView = params.get('view')
  const view = VIEWS.some((entry) => entry.id === rawView) ? (rawView as ViewId) : null
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)
  const closePost = useCallback(() => setOpenPost(null), [])

  const posts = useMemo(() => getContentByAuthor(state, me.id), [state, me.id])
  const liked = useMemo(() => getLikedContent(state).filter((item) => item.kind !== 'story'), [state])
  const saved = useMemo(() => getSavedContent(state), [state])
  const comments = useMemo(
    () => getOwnComments(state).map((comment) => ({ comment, item: getContentById(state, comment.contentId) })),
    [state],
  )
  const history = useMemo(() => getWatchHistory(state), [state])

  const counts: Record<ViewId, number> = {
    posts: posts.length,
    drafts: state.drafts.length,
    liked: liked.length,
    saved: saved.length,
    comments: state.comments.filter((comment) => comment.authorId === me.id).length,
    history: history.length,
  }

  const header = VIEWS.find((entry) => entry.id === view)

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-10">
      {view === null ? (
        <>
          <p className="mx-auto w-full max-w-[680px] px-4 pb-1 pt-4 text-body-sm text-text-2 md:px-0">
            Everything you posted, saved and watched on this device.
          </p>
          <ul className="mx-auto w-full max-w-[680px] px-4 pt-2 md:px-0">
            {VIEWS.map((entry) => {
              const Icon = entry.icon
              return (
                <li key={entry.id} className="border-b border-line last:border-b-0">
                  <Link
                    to={entry.id === 'history' ? '/history' : `/activity?view=${entry.id}`}
                    className="flex h-14 items-center gap-3 rounded-sm px-2 text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
                      <Icon size={18} strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1 text-body font-medium">{entry.label}</span>
                    <span className="text-body-sm tabular-nums text-text-2">{formatCount(counts[entry.id])}</span>
                    <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" className="text-text-3" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-2 md:px-6 xl:px-8">
            <h2 className="min-w-0 truncate text-title-3 text-text">{header?.label}</h2>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-meta tabular-nums text-text-2">
                {formatCount(counts[view])} {counts[view] === 1 ? 'item' : 'items'}
              </span>
              <ChipLink to="/activity">All activity</ChipLink>
            </div>
          </div>

          {view === 'posts' ? (
            <ProfileGrid items={posts} emptyText="You have not posted yet. Use the create button to make your first post." onOpenPost={setOpenPost} />
          ) : null}

          {view === 'drafts' ? (
            state.drafts.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No drafts yet"
                help="Save a post to drafts from the create screen and it lands here, with its thumbnail and edit ready to resume."
                action={
                  <ButtonLink to="/upload" variant="secondary" size="sm">
                    Create post
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="mx-auto w-full max-w-[680px] divide-y divide-line px-4 md:px-0">
                {state.drafts.map((draft) => (
                  <DraftRow key={draft.id} draft={draft} />
                ))}
              </ul>
            )
          ) : null}

          {view === 'liked' ? <ProfileGrid items={liked} emptyText="Nothing liked yet. Tap the heart on a post, short or video." onOpenPost={setOpenPost} /> : null}

          {view === 'saved' ? <ProfileGrid items={saved} emptyText="Nothing saved yet. Tap the bookmark on any post, short or video." onOpenPost={setOpenPost} /> : null}

          {view === 'comments' ? (
            comments.length === 0 ? (
              <p className="px-4 py-14 text-center text-body-sm text-text-2">No comments yet. What you write on posts shows up here.</p>
            ) : (
              <ul className="mx-auto w-full max-w-[680px] divide-y divide-line px-4 md:px-0">
                {comments.map(({ comment, item }) => (
                  <li key={comment.id}>
                    <CommentRow item={item} onOpenPost={setOpenPost}>
                      <span className="block text-body-sm text-text">
                        <span className="line-clamp-2">{comment.text}</span>
                      </span>
                      <span className="mt-0.5 block text-meta text-text-2">
                        On {item ? `a ${CONTENT_WORD[item.kind]}${item.kind !== 'post' && item.title ? ` · ${item.title}` : ''}` : 'a removed post'} ·{' '}
                        <time dateTime={comment.createdAt}>{relativeTime(comment.createdAt)}</time>
                      </span>
                    </CommentRow>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {view === 'history' ? (
            <div className="flex flex-col gap-3 px-4 md:px-6 xl:px-8">
              <p className="text-body-sm text-text-2">Pause, clear and see your recap, streak and badges on the watch history page.</p>
              <div>
                <ChipLink to="/history">Open watch history</ChipLink>
              </div>
              <ProfileGrid
                items={history.map((entry) => entry.item)}
                emptyText="No watch history yet. Start a video or a short and it shows up here."
                onOpenPost={setOpenPost}
              />
            </div>
          ) : null}
        </>
      )}

      <Sheet open={openPost !== null} onClose={closePost} className="md:max-w-[520px]">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>
    </div>
  )
}
