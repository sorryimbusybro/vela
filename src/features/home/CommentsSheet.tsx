import { Heart, Reply, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getCommentPermission, getCommentsFor, getUser } from '../../store/selectors'
import type { Comment, ContentItem } from '../../types/models'

function CommentRow({
  comment,
  reply = false,
  onReply,
}: {
  comment: Comment
  reply?: boolean
  onReply?: (comment: Comment, handle: string) => void
}) {
  const state = useAppState()
  const author = getUser(state, comment.authorId)
  const liked = state.commentLikes.includes(comment.id)
  if (!author) return null
  const likeCount = comment.likeCount + (liked ? 1 : 0)

  return (
    <li className={cn('flex items-start gap-2.5', reply && 'pl-[42px]')}>
      <Link to={`/u/${author.handle}`} className="shrink-0 rounded-full" aria-label={`${author.name} profile`}>
        <Avatar name={author.name} src={author.avatarUrl} size={32} alt="" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-body-sm leading-5">
          <Link to={`/u/${author.handle}`} className="font-semibold text-text hover:underline">
            {author.name}
          </Link>
          <span className="text-meta text-text-2">@{author.handle}</span>
          <span className="text-meta text-text-2">· {relativeTime(comment.createdAt)}</span>
        </p>
        <p className="mt-0.5 break-words text-body-sm text-text">{comment.text}</p>
        <div className="mt-1 flex items-center gap-1 text-meta font-medium text-text-2">
          <button
            type="button"
            aria-pressed={liked}
            aria-label={liked ? `Unlike comment by ${author.name}` : `Like comment by ${author.name}, ${formatCount(likeCount)} likes`}
            onClick={() => actions.toggleCommentLike(comment.id)}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-sm px-1.5 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text',
              liked && 'text-accent hover:text-accent',
            )}
          >
            <Heart size={14} strokeWidth={1.75} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
            {likeCount > 0 ? <span className="tabular-nums">{formatCount(likeCount)}</span> : <span>Like</span>}
          </button>
          {onReply ? (
            <button
              type="button"
              aria-label={`Reply to ${author.name}`}
              onClick={() => onReply(comment, author.handle)}
              className="inline-flex h-7 items-center gap-1 rounded-sm px-1.5 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
            >
              <Reply size={14} strokeWidth={1.75} aria-hidden="true" />
              Reply
            </button>
          ) : null}
        </div>
      </div>
    </li>
  )
}

/**
 * X / YouTube style comments sheet. Phone: bottom sheet at 85dvh with rounded top corners.
 * Desktop: centered 560px panel. The header, list and composer each have a hairline divider.
 * Focus is trapped while open and returns to the trigger on close.
 */
export function CommentsSheet({
  open,
  onClose,
  item,
  authorName,
}: {
  open: boolean
  onClose: () => void
  item: ContentItem
  authorName: string
}) {
  const state = useAppState()
  const [text, setText] = useState('')
  const [replyTo, setReplyTo] = useState<{ id: string; handle: string } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()
  const comments = getCommentsFor(state, item.threadId)
  // Settings > Privacy > Who can comment decides whether the composer appears.
  const permission = getCommentPermission(state, item)
  const roots = comments.filter((comment) => !comment.parentId || !comments.some((parent) => parent.id === comment.parentId))
  const repliesOf = (commentId: string) => comments.filter((comment) => comment.parentId === commentId)

  useEffect(() => {
    if (!open) return
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setReplyTo(null)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 30)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      returnFocusRef.current?.focus()
    }
  }, [open])

  if (!open) return null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    actions.addComment({
      contentId: item.id,
      threadId: item.threadId,
      text,
      parentId: replyTo?.id ?? null,
    })
    setText('')
    setReplyTo(null)
    inputRef.current?.focus()
  }

  const startReply = (comment: Comment, handle: string) => {
    setReplyTo({ id: comment.id, handle })
    inputRef.current?.focus()
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Close comments"
        tabIndex={-1}
        onClick={() => onCloseRef.current()}
        className="animate-fade-in absolute inset-0 cursor-default bg-overlay"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="animate-sheet-in relative flex h-[85dvh] w-full flex-col overflow-hidden rounded-t-md border-t border-line bg-surface outline-none md:h-auto md:max-h-[80dvh] md:w-[560px] md:max-w-[calc(100vw-48px)] md:rounded-md md:border"
      >
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <h2 id={titleId} className="flex items-baseline gap-2 text-body-strong text-text">
            Comments
            <span className="text-meta font-normal tabular-nums text-text-2">{comments.length}</span>
          </h2>
          <button
            type="button"
            aria-label="Close comments"
            onClick={() => onCloseRef.current()}
            className="-mr-2 inline-flex size-10 items-center justify-center rounded-full text-text-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {comments.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
              <p className="text-[16px] font-semibold text-text">No comments yet</p>
              <p className="mt-1 max-w-[280px] text-body-sm text-text-2">Start the conversation on this {item.kind === 'short' ? 'short' : item.kind === 'video' ? 'video' : 'post'}.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-4 px-4 py-4" aria-label={`Comments on ${authorName}'s ${item.kind}`}>
              {roots.map((comment) => (
                <li key={comment.id} className="flex flex-col gap-4">
                  <ul className="flex flex-col gap-4">
                    <CommentRow comment={comment} onReply={permission.allowed ? startReply : undefined} />
                    {repliesOf(comment.id).map((reply) => (
                      <CommentRow
                        key={reply.id}
                        comment={reply}
                        reply
                        onReply={permission.allowed ? startReply : undefined}
                      />
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className="shrink-0 border-t border-line bg-surface px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:pb-3">
          {!permission.allowed ? (
            <p className="text-body-sm text-text-2">{permission.reason}</p>
          ) : (
            <>
              {replyTo ? (
                <div className="mb-2 flex items-center justify-between gap-2 text-meta text-text-2">
                  <span className="truncate">Replying to @{replyTo.handle}</span>
                  <button type="button" onClick={() => setReplyTo(null)} className="font-medium text-accent hover:underline">
                    Cancel
                  </button>
                </div>
              ) : null}
              <form onSubmit={submit} className="flex items-center gap-2">
                <Input
                  ref={inputRef}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={replyTo ? `Reply to @${replyTo.handle}…` : 'Add a comment…'}
                  aria-label={replyTo ? `Reply to @${replyTo.handle}` : 'Add a comment'}
                  autoComplete="off"
                  maxLength={500}
                  wrapperClassName="flex-1"
                />
                <Button type="submit" size="md" disabled={!text.trim()} className="h-11 md:h-11">
                  Post
                </Button>
              </form>
            </>
          )}
        </footer>
      </div>
    </div>,
    document.body,
  )
}
