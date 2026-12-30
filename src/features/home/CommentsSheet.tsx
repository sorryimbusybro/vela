import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Copy,
  Flag,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  Reply,
  Smile,
  Trash2,
  Video,
  X,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { isTouchKeyboard, simulateRequest } from '../../lib/async'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { commentShareUrl, contentPath, copyText } from '../../lib/links'
import { actions, useAppState } from '../../store/appStore'
import {
  getCommentLikers,
  getCommentsFor,
  getCommentPermission,
  getSessionUser,
  getUser,
} from '../../store/selectors'
import type { AppState } from '../../types/store'
import { CommentSortCapsule } from './CommentSort'
import type { Comment, ContentItem, User } from '../../types/models'

const COMMENT_MAX = 500
const EDIT_WINDOW_MS = 15 * 60 * 1000
const EMOJIS = ['😀', '😂', '🥹', '❤️', '🔥', '👏', '✨', '😍', '😭', '🙌', '💯', '☕']

function RichText({ text, state }: { text: string; state: AppState }) {
  const parts = text.split(/(@[A-Za-z0-9._]+|#[A-Za-z0-9_]+)/g)
  return (
    <>
      {parts.map((part, index) => {
        if (/^@[A-Za-z0-9._]+$/.test(part)) {
          const handle = part.slice(1)
          const user = repository.getUserByHandle(handle)
          return user ? (
            <Link key={index} to={`/u/${getUser(state, user.id)?.handle ?? handle}`} className="font-medium text-accent hover:underline">
              {part}
            </Link>
          ) : (
            <span key={index} className="font-medium text-accent">
              {part}
            </span>
          )
        }
        if (/^#[A-Za-z0-9_]+$/.test(part)) {
          return (
            <Link key={index} to={`/tag/${part.slice(1).toLowerCase()}`} className="text-accent hover:underline">
              {part}
            </Link>
          )
        }
        return <span key={index}>{part}</span>
      })}
    </>
  )
}

function CommentSkeleton() {
  return (
    <ul className="flex flex-col gap-5 px-4 py-4" role="status" aria-label="Loading comments">
      {[0, 1, 2, 3, 4].map((row) => (
        <li key={row} className="flex items-start gap-2.5">
          <span className="animate-skeleton size-8 shrink-0 rounded-full bg-surface-2" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <span className="animate-skeleton block h-3 w-28 rounded-xs bg-surface-2" aria-hidden="true" />
            <span className={cn('animate-skeleton mt-2 block h-3 rounded-xs bg-surface-2', row % 2 === 0 ? 'w-[86%]' : 'w-[64%]')} aria-hidden="true" />
            <span className="animate-skeleton mt-3 block h-5 w-24 rounded-xs bg-surface-2" aria-hidden="true" />
          </div>
        </li>
      ))}
    </ul>
  )
}

function CommentRow({
  comment,
  reply = false,
  rootAuthorHandle,
  postAuthorId,
  onReply,
  onMenu,
  onLikers,
  onLikePop,
  popId,
  highlight,
  pending = false,
}: {
  comment: Comment
  reply?: boolean
  rootAuthorHandle?: string
  postAuthorId: string
  onReply: (comment: Comment) => void
  onMenu: (comment: Comment) => void
  onLikers: (comment: Comment) => void
  onLikePop: (commentId: string) => void
  popId: string | null
  highlight: boolean
  pending?: boolean
}) {
  const state = useAppState()
  const toast = useToast()
  const author = getUser(state, comment.authorId)
  const videoReply = state.uploads.find(
    (entry) => entry.replyToCommentId === comment.id && !(entry.scheduledAt && new Date(entry.scheduledAt).getTime() > Date.now()),
  )
  const liked = comment.likedByMe
  const likeCount = comment.likeCount + (liked ? 1 : 0)
  const pressTimer = useRef<number | null>(null)
  const pressStart = useRef<{ x: number; y: number } | null>(null)
  const lastCopyRef = useRef(0)

  if (!author) return null

  const likers = getCommentLikers(state, comment)

  const copyComment = async () => {
    const now = Date.now()
    if (now - lastCopyRef.current < 900) return
    lastCopyRef.current = now
    const ok = await copyText(comment.text)
    toast.show(ok ? 'Comment copied' : 'Could not copy the comment', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const clearPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current)
    pressTimer.current = null
    pressStart.current = null
  }

  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.pointerType !== 'touch' || pending) return
    pressStart.current = { x: event.clientX, y: event.clientY }
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null
      void copyComment()
    }, 520)
  }

  const onPointerMove = (event: ReactPointerEvent) => {
    const start = pressStart.current
    if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) clearPress()
  }

  return (
    <li
      id={pending ? undefined : `comment-${comment.id}`}
      className={cn('comment-row-in flex items-start gap-2.5 scroll-mt-24', reply && 'pl-[42px]', pending && 'opacity-60')}
    >
      <Link to={`/u/${author.handle}`} className="shrink-0 rounded-full" aria-label={`${author.name} profile`}>
        <Avatar name={author.name} src={author.avatarUrl} size={32} alt="" />
      </Link>
      <div className="min-w-0 flex-1">
        {!reply && comment.pinned ? (
          <p className="mb-0.5 flex items-center gap-1 text-meta text-text-2">
            <Pin size={12} strokeWidth={2} aria-hidden="true" />
            Pinned by @{rootAuthorHandle ?? 'creator'}
          </p>
        ) : null}
        <div
          className={cn(
            '-mx-2 rounded-sm px-2 py-0.5',
            highlight && 'bg-surface-2',
          )}
          onContextMenu={(event) => {
            if (pending) return
            event.preventDefault()
            void copyComment()
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={clearPress}
          onPointerCancel={clearPress}
          onPointerLeave={clearPress}
        >
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-body-sm leading-5">
            <Link to={`/u/${author.handle}`} className="font-semibold text-text hover:underline">
              {author.name}
            </Link>
            {author.verified ? (
              <span className="text-[11px] font-semibold text-accent" aria-label="Verified" role="img">
                ✓
              </span>
            ) : null}
            {comment.authorId === postAuthorId ? (
              <span className="rounded-xs bg-accent-soft px-1 py-px text-[10px] font-semibold uppercase leading-3 tracking-wide text-accent">
                Creator
              </span>
            ) : null}
            {comment.isQuestion ? (
              <span className="rounded-xs bg-accent-soft px-1 py-px text-[10px] font-semibold uppercase leading-3 tracking-wide text-accent">
                Question
              </span>
            ) : null}
            <span className="text-meta text-text-2">@{author.handle}</span>
            <span className="text-meta text-text-2">· {relativeTime(comment.createdAt)}</span>
            {comment.editedAt ? <span className="text-meta text-text-3">· edited</span> : null}
          </p>
          {comment.replyToHandle ? (
            <p className="mt-0.5 text-meta text-text-2">
              Replying to <span className="font-medium text-accent">@{comment.replyToHandle}</span>
            </p>
          ) : null}
          <p className="mt-0.5 whitespace-pre-wrap break-words text-body-sm text-text">
            <RichText text={comment.text} state={state} />
          </p>
          {videoReply ? (
            <Link
              to={contentPath(videoReply)}
              className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-full bg-accent-soft px-2.5 text-meta font-semibold text-accent hover:underline"
            >
              <Video size={14} strokeWidth={1.75} aria-hidden="true" />
              Watch video reply
            </Link>
          ) : null}
        </div>
        <div className="mt-1 flex items-center gap-0.5 text-meta font-medium text-text-2">
          <button
            type="button"
            aria-pressed={liked}
            disabled={pending}
            aria-label={
              liked
                ? `Unlike comment by ${author.name}, ${formatCount(likeCount)} likes`
                : `Like comment by ${author.name}, ${formatCount(likeCount)} likes`
            }
            onClick={() => {
              actions.toggleCommentLike(comment.id)
              onLikePop(comment.id)
            }}
            className={cn(
              'inline-flex h-7 items-center gap-1 rounded-sm px-1.5 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text disabled:pointer-events-none',
              liked && 'text-accent hover:text-accent',
            )}
          >
            <Heart
              size={14}
              strokeWidth={1.75}
              fill={liked ? 'currentColor' : 'none'}
              aria-hidden="true"
              className={cn(popId === comment.id && 'like-pop')}
            />
            {likeCount > 0 ? <span className="tabular-nums">{formatCount(likeCount)}</span> : <span>Like</span>}
          </button>
          {!pending ? (
            <button
              type="button"
              aria-label={`Reply to ${author.name}`}
              onClick={() => onReply(comment)}
              className="inline-flex h-7 items-center gap-1 rounded-sm px-1.5 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
            >
              <Reply size={14} strokeWidth={1.75} aria-hidden="true" />
              Reply
            </button>
          ) : null}
          {pending ? (
            <span className="px-1.5 text-text-3" role="status">
              Sending…
            </span>
          ) : (
            <button
              type="button"
              aria-label={`More actions for comment by ${author.name}`}
              aria-haspopup="dialog"
              onClick={() => onMenu(comment)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-sm transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
            >
              <MoreHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </div>
        {likeCount > 0 && likers.length > 0 && !pending ? (
          <button
            type="button"
            onClick={() => onLikers(comment)}
            className="mt-0.5 block max-w-full truncate rounded-xs text-left text-meta text-text-2 hover:text-text hover:underline"
          >
            Liked by @{likers[0].handle}
            {likeCount > 1 ? ` and ${formatCount(likeCount - 1)} ${likeCount - 1 === 1 ? 'other' : 'others'}` : ''}
          </button>
        ) : null}
      </div>
    </li>
  )
}

/**
 * Comments sheet built to match YouTube and TikTok: Sort (Top / Newest), pinned comment,
 * one level of replies behind "View N replies", real reply-to chip, @ mention list with avatars,
 * emoji strip, character counter, Enter to send, optimistic posting with rollback and Retry,
 * long press or right click to copy, and a flat action sheet for share / pin / edit / delete / report.
 */
export function CommentsSheet({
  open,
  onClose,
  item,
  authorName,
  initialCommentId = null,
  inline = false,
}: {
  open: boolean
  onClose: () => void
  item: ContentItem
  authorName: string
  initialCommentId?: string | null
  /** Inline thread for the full screen post page: no dialog, no backdrop, scrolls with the page. */
  inline?: boolean
}) {
  const state = useAppState()
  const toast = useToast()
  const navigate = useNavigate()
  const me = getSessionUser(state)
  const [text, setText] = useState('')
  const [sort, setSort] = useState<'top' | 'newest'>('top')
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reloadToken, setReloadToken] = useState(0)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [replyTo, setReplyTo] = useState<{ id: string; handle: string; rootId: string; isReplyToReply: boolean } | null>(null)
  const [editing, setEditing] = useState<{ id: string } | null>(null)
  const [pending, setPending] = useState<Comment | null>(null)
  const [posting, setPosting] = useState(false)
  const [postError, setPostError] = useState<string | null>(null)
  const [mention, setMention] = useState<{ query: string; start: number; end: number } | null>(null)
  const [mentionIndex, setMentionIndex] = useState(0)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [likersId, setLikersId] = useState<string | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [popId, setPopId] = useState<string | null>(null)

  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const postingRef = useRef(false)
  const popTimerRef = useRef<number | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const titleId = useId()

  const comments = getCommentsFor(state, item.threadId)
  const permission = getCommentPermission(state, item)
  const postAuthor = getUser(state, item.authorId)

  // Load: short skeleton, then ready, or an error with Retry (for example while offline).
  // Inline on the post page the data is local, so it shows at once.
  useEffect(() => {
    if (!open && !inline) return
    if (inline) {
      setStatus('ready')
      return
    }
    let cancelled = false
    setStatus('loading')
    simulateRequest(240)
      .then(() => {
        if (!cancelled) setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [open, inline, item.threadId, reloadToken])

  // Reset the sheet each time it opens and expand the thread of an anchored comment.
  useEffect(() => {
    if (!open && !inline) return
    setText('')
    setReplyTo(null)
    setEditing(null)
    setPending(null)
    setPostError(null)
    setMention(null)
    setEmojiOpen(false)
    setMenuId(null)
    setLikersId(null)
    setHighlightId(initialCommentId)
    setSort('top')
    if (initialCommentId) {
      const target = getCommentsFor(state, item.threadId).find((comment) => comment.id === initialCommentId)
      setExpanded(new Set(target ? [target.parentId ?? target.id] : []))
    } else {
      setExpanded(new Set())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item.id, initialCommentId])

  useEffect(() => {
    if (!open || inline) return
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        // A nested sheet (menu, likers) is on top and handles its own Escape.
        if (document.querySelectorAll('[role="dialog"]').length > 1) return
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
    // Focus the panel, not the composer: the sheet opens quietly and the keyboard stays down
    // until the person taps the field.
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      returnFocusRef.current?.focus()
    }
  }, [open, inline])

  // Auto-grow the composer and scroll an anchored comment into view once the list is ready.
  useEffect(() => {
    const area = inputRef.current
    if (!area) return
    area.style.height = 'auto'
    area.style.height = `${Math.min(120, Math.max(40, area.scrollHeight))}px`
  }, [text, open, inline])

  useEffect(() => {
    if ((!open && !inline) || status !== 'ready' || !highlightId) return
    const timer = window.setTimeout(() => {
      document.getElementById(`comment-${highlightId}`)?.scrollIntoView({ block: 'center' })
    }, 90)
    return () => window.clearTimeout(timer)
  }, [open, inline, status, highlightId])

  useEffect(
    () => () => {
      if (popTimerRef.current) window.clearTimeout(popTimerRef.current)
    },
    [],
  )

  const mentionCandidates = useMemo(() => {
    if (!mention) return []
    const query = mention.query.toLowerCase()
    return repository
      .getUsers()
      .filter((user) => user.id !== me.id)
      .map((user) => getUser(state, user.id) ?? user)
      .filter(
        (user) =>
          !query || user.handle.toLowerCase().includes(query) || user.name.toLowerCase().replace(/\s+/g, '').includes(query),
      )
      .slice(0, 6)
  }, [mention, state, me.id])

  const menuComment = menuId ? comments.find((comment) => comment.id === menuId) ?? null : null
  const likersComment = likersId ? comments.find((comment) => comment.id === likersId) ?? null : null

  if (!open && !inline) return null

  const roots = comments.filter(
    (comment) => !comment.parentId || !comments.some((parent) => parent.id === comment.parentId),
  )
  const repliesOf = (rootId: string) => {
    const list = comments.filter((comment) => comment.parentId === rootId)
    if (pending && pending.parentId === rootId) return [...list, pending]
    return list
  }
  const likeTotal = (comment: Comment) => comment.likeCount + (comment.likedByMe ? 1 : 0)
  const pinnedRoot = roots.find((comment) => comment.pinned)
  const orderedRoots = [...roots]
    .filter((comment) => comment.id !== pinnedRoot?.id)
    .sort((a, b) =>
      sort === 'top'
        ? likeTotal(b) - likeTotal(a) || b.createdAt.localeCompare(a.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    )
  const visibleRoots = pinnedRoot ? [pinnedRoot, ...orderedRoots] : orderedRoots
  const totalCount = comments.length + (pending ? 1 : 0)

  const toggleExpanded = (rootId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(rootId)) next.delete(rootId)
      else next.add(rootId)
      return next
    })
  }

  const popHeart = (commentId: string) => {
    setPopId(commentId)
    if (popTimerRef.current) window.clearTimeout(popTimerRef.current)
    popTimerRef.current = window.setTimeout(() => setPopId(null), 340)
  }

  const syncMention = (value: string, caret: number) => {
    const before = value.slice(0, caret)
    const match = before.match(/(?:^|\s)@([A-Za-z0-9._]*)$/)
    if (!match) {
      setMention(null)
      return
    }
    const query = match[1]
    setMention({ query, start: caret - query.length - 1, end: caret })
    setMentionIndex(0)
  }

  const chooseMention = (user: User) => {
    if (!mention) return
    const area = inputRef.current
    const next = `${text.slice(0, mention.start)}@${user.handle} ${text.slice(mention.end)}`
    const caret = mention.start + user.handle.length + 2
    setText(next)
    setMention(null)
    window.requestAnimationFrame(() => {
      if (!area) return
      area.focus()
      area.setSelectionRange(caret, caret)
    })
  }

  const insertEmoji = (emoji: string) => {
    const area = inputRef.current
    const start = area?.selectionStart ?? text.length
    const end = area?.selectionEnd ?? text.length
    if (text.length - (end - start) + emoji.length > COMMENT_MAX) return
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`
    setText(next)
    window.requestAnimationFrame(() => {
      if (!area) return
      area.focus()
      area.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }

  const startReply = (comment: Comment) => {
    if (!permission.allowed) {
      toast.show(permission.reason ?? 'You cannot reply on this post.', { tone: 'error' })
      return
    }
    const author = getUser(state, comment.authorId)
    if (!author) return
    setEditing(null)
    setReplyTo({
      id: comment.id,
      handle: author.handle,
      rootId: comment.parentId ?? comment.id,
      isReplyToReply: Boolean(comment.parentId),
    })
    setPostError(null)
    inputRef.current?.focus()
  }

  const startEdit = (comment: Comment) => {
    setMenuId(null)
    setReplyTo(null)
    setEditing({ id: comment.id })
    setText(comment.text)
    setPostError(null)
    setEmojiOpen(false)
    window.setTimeout(() => {
      inputRef.current?.focus()
      const length = comment.text.length
      inputRef.current?.setSelectionRange(length, length)
    }, 30)
  }

  const cancelEdit = () => {
    setEditing(null)
    setText('')
    setPostError(null)
  }

  const submit = () => {
    if (postingRef.current || status !== 'ready') return
    const clean = text.trim()
    if (!clean) return
    if (editing) {
      const ok = actions.editComment(editing.id, clean)
      toast.show(ok ? 'Comment updated' : 'No changes to save')
      setEditing(null)
      setText('')
      setPostError(null)
      return
    }
    if (clean.length > COMMENT_MAX) return
    postingRef.current = true
    setPosting(true)
    setPostError(null)
    const parent = replyTo
    const savedText = text
    const tempId = `pending_${Date.now()}`
    const optimistic: Comment = {
      id: tempId,
      threadId: item.threadId,
      contentId: item.id,
      authorId: me.id,
      parentId: parent?.rootId ?? null,
      replyToId: parent?.isReplyToReply ? parent.id : null,
      replyToHandle: parent?.isReplyToReply ? parent.handle : null,
      text: clean,
      createdAt: new Date().toISOString(),
      editedAt: null,
      likeCount: 0,
      likedByMe: false,
    }
    setPending(optimistic)
    setText('')
    setReplyTo(null)
    setEmojiOpen(false)
    setMention(null)
    if (parent) setExpanded((prev) => new Set(prev).add(parent.rootId))
    simulateRequest(300)
      .then(() => {
        const id = actions.addComment({
          contentId: item.id,
          threadId: item.threadId,
          text: clean,
          parentId: parent?.rootId ?? null,
          replyToId: parent?.isReplyToReply ? parent.id : null,
          replyToHandle: parent?.isReplyToReply ? parent.handle : null,
        })
        if (!id) throw new Error('post failed')
        setPending(null)
      })
      .catch(() => {
        // Roll back the optimistic row and give the text back so Retry can send it again.
        setPending(null)
        setText(savedText)
        setReplyTo(parent)
        setPostError('Could not post your comment. Check your connection and try again.')
      })
      .finally(() => {
        postingRef.current = false
        setPosting(false)
      })
  }

  const onFormSubmit = (event: FormEvent) => {
    event.preventDefault()
    submit()
  }

  const onTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mention && mentionCandidates.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setMentionIndex((index) => (index + 1) % mentionCandidates.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setMentionIndex((index) => (index - 1 + mentionCandidates.length) % mentionCandidates.length)
        return
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        chooseMention(mentionCandidates[mentionIndex] ?? mentionCandidates[0])
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setMention(null)
        return
      }
    }
    if (event.key === 'Escape' && (editing || replyTo || emojiOpen)) {
      event.preventDefault()
      event.stopPropagation()
      if (editing) cancelEdit()
      else if (replyTo) setReplyTo(null)
      else setEmojiOpen(false)
      return
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !isTouchKeyboard()) {
      event.preventDefault()
      submit()
    }
  }

  const shareComment = async (comment: Comment) => {
    setMenuId(null)
    const ok = await copyText(commentShareUrl(item, comment.id))
    toast.show(ok ? 'Comment link copied' : 'Could not copy the link', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const copyCommentText = async (comment: Comment) => {
    setMenuId(null)
    const ok = await copyText(comment.text)
    toast.show(ok ? 'Comment copied' : 'Could not copy the comment', ok ? { tone: 'success' } : { tone: 'error' })
  }

  // Video reply opens the editor through Create post with this comment quoted at the top.
  const startVideoReply = (comment: Comment) => {
    setMenuId(null)
    onClose()
    const handle = getUser(state, comment.authorId)?.handle ?? ''
    navigate(`/upload?reply=${item.id}&comment=${comment.id}&handle=${handle}&text=${encodeURIComponent(comment.text.slice(0, 120))}`)
  }

  const togglePin = (comment: Comment) => {
    setMenuId(null)
    const pinned = actions.togglePinComment(comment.id, item.threadId)
    toast.show(pinned ? 'Pinned to top' : 'Unpinned', { tone: pinned ? 'success' : 'default' })
  }

  const reportComment = (comment: Comment) => {
    setMenuId(null)
    actions.reportComment(comment.id)
    toast.show('Thanks. This comment was reported.', { tone: 'success' })
  }

  const deleteComment = (comment: Comment) => {
    setMenuId(null)
    if (editing?.id === comment.id) {
      setEditing(null)
      setText('')
    }
    actions.deleteComment(comment.id)
    toast.show('Comment deleted')
  }

  const isOwnLocal = (comment: Comment) => comment.authorId === me.id
  const canEdit = (comment: Comment) =>
    isOwnLocal(comment) && Date.now() - new Date(comment.createdAt).getTime() < EDIT_WINDOW_MS
  const reported = menuComment ? state.reportedComments.includes(menuComment.id) : false
  const counterVisible = text.length >= COMMENT_MAX - 100
  const overLimit = text.length >= COMMENT_MAX

  const panel = (
      <div
        ref={inline ? undefined : panelRef}
        role={inline ? undefined : 'dialog'}
        aria-modal={inline ? undefined : true}
        aria-labelledby={titleId}
        tabIndex={inline ? undefined : -1}
        className={
          inline
            ? 'flex flex-col'
            : 'animate-sheet-in relative flex h-[85dvh] w-full flex-col overflow-hidden rounded-t-md border-t border-line bg-surface outline-none md:h-auto md:max-h-[80dvh] md:w-[560px] md:max-w-[calc(100vw-48px)] md:rounded-md md:border'
        }
      >
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
          <h2 id={titleId} className="flex items-baseline gap-2 text-body-strong text-text">
            Comments
            <span className="text-meta font-normal tabular-nums text-text-2" aria-live="polite">
              {totalCount}
            </span>
          </h2>
          {!inline ? (
            <button
              type="button"
              aria-label="Close comments"
              onClick={() => onCloseRef.current()}
              className="-mr-2 inline-flex size-10 items-center justify-center rounded-full text-text-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
            >
              <X size={20} aria-hidden="true" />
            </button>
          ) : null}
        </header>

        <div className="flex h-11 shrink-0 items-center border-b border-line px-4">
          <CommentSortCapsule value={sort} onChange={setSort} />
        </div>

        <div className={inline ? '' : 'min-h-0 flex-1 overflow-y-auto'}>
          {status === 'loading' ? (
            <CommentSkeleton />
          ) : status === 'error' ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center" role="alert">
              <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-text-2" aria-hidden="true">
                <CircleAlert size={22} strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-[16px] font-semibold text-text">Could not load comments</p>
              <p className="mt-1 max-w-[280px] text-body-sm text-text-2">Check your connection and try again.</p>
              <Button type="button" variant="secondary" size="sm" className="mt-4" onClick={() => setReloadToken((token) => token + 1)}>
                Try again
              </Button>
            </div>
          ) : visibleRoots.length === 0 && !pending ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-surface-2 text-text-2" aria-hidden="true">
                <MessageCircle size={22} strokeWidth={1.75} />
              </span>
              <p className="mt-3 text-[16px] font-semibold text-text">No comments yet</p>
              <p className="mt-1 max-w-[280px] text-body-sm text-text-2">
                Start the conversation on this {item.kind === 'short' ? 'short' : item.kind === 'video' ? 'video' : 'post'}.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-5 px-4 py-4" aria-label={`Comments on ${authorName}'s ${item.kind}`}>
              {pending && !pending.parentId ? (
                <CommentRow
                  comment={pending}
                  rootAuthorHandle={postAuthor?.handle}
                  postAuthorId={item.authorId}
                  onReply={startReply}
                  onMenu={(comment) => setMenuId(comment.id)}
                  onLikers={() => undefined}
                  onLikePop={popHeart}
                  popId={popId}
                  highlight={false}
                  pending
                />
              ) : null}
              {visibleRoots.map((root) => {
                const replies = repliesOf(root.id)
                const isExpanded = expanded.has(root.id)
                return (
                  <li key={root.id} className="flex flex-col gap-1">
                    <ul className="flex flex-col gap-4">
                      <CommentRow
                        comment={root}
                        rootAuthorHandle={postAuthor?.handle}
                        postAuthorId={item.authorId}
                        onReply={startReply}
                        onMenu={(comment) => setMenuId(comment.id)}
                        onLikers={(comment) => setLikersId(comment.id)}
                        onLikePop={popHeart}
                        popId={popId}
                        highlight={highlightId === root.id}
                      />
                      {isExpanded
                        ? replies.map((reply) => (
                            <CommentRow
                              key={reply.id}
                              comment={reply}
                              reply
                              postAuthorId={item.authorId}
                              onReply={startReply}
                              onMenu={(comment) => setMenuId(comment.id)}
                              onLikers={(comment) => setLikersId(comment.id)}
                              onLikePop={popHeart}
                              popId={popId}
                              highlight={highlightId === reply.id}
                              pending={reply.id.startsWith('pending_')}
                            />
                          ))
                        : null}
                    </ul>
                    {replies.length > 0 ? (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => toggleExpanded(root.id)}
                        className="ml-[42px] inline-flex h-8 w-fit items-center gap-1 rounded-sm px-1 text-meta font-medium text-accent transition-colors duration-[120ms] hover:bg-surface-2"
                      >
                        {isExpanded ? (
                          <ChevronUp size={15} strokeWidth={2} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={15} strokeWidth={2} aria-hidden="true" />
                        )}
                        {isExpanded ? 'Hide replies' : `View ${replies.length} ${replies.length === 1 ? 'reply' : 'replies'}`}
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <footer
          className={cn(
            'shrink-0 border-t border-line bg-surface px-4 pt-2.5',
            inline ? 'sticky bottom-0 z-10 pb-[calc(12px+env(safe-area-inset-bottom))]' : 'pb-[calc(12px+env(safe-area-inset-bottom))] md:pb-3',
          )}
        >
          {!permission.allowed ? (
            <p className="py-1 text-body-sm text-text-2">{permission.reason}</p>
          ) : status === 'error' ? (
            <p className="py-1 text-body-sm text-text-2">Comments are unavailable until they load.</p>
          ) : (
            <>
              {editing ? (
                <div className="mb-2 flex items-center justify-between gap-2 text-meta text-text-2">
                  <span className="flex items-center gap-1.5">
                    <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                    Editing your comment
                  </span>
                  <button type="button" onClick={cancelEdit} className="rounded-sm px-1 font-medium text-accent hover:underline">
                    Cancel
                  </button>
                </div>
              ) : replyTo ? (
                <div className="mb-2 flex items-center justify-between gap-2 text-meta text-text-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Reply size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span className="truncate">
                      Replying to <span className="font-medium text-accent">@{replyTo.handle}</span>
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label="Cancel reply"
                    onClick={() => setReplyTo(null)}
                    className="shrink-0 rounded-sm px-1 font-medium text-accent hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              ) : null}

              {mention && mentionCandidates.length > 0 ? (
                <ul
                  role="listbox"
                  aria-label="Mention suggestions"
                  className="mb-2 max-h-56 overflow-y-auto rounded-md border border-line bg-surface"
                >
                  {mentionCandidates.map((user, index) => (
                    <li key={user.id} role="option" aria-selected={index === mentionIndex}>
                      <button
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => chooseMention(user)}
                        onMouseEnter={() => setMentionIndex(index)}
                        className={cn(
                          'flex w-full items-center gap-2.5 px-3 py-2 text-left',
                          index === mentionIndex && 'bg-surface-2',
                        )}
                      >
                        <Avatar name={user.name} src={user.avatarUrl} size={32} alt="" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-body-sm font-medium text-text">{user.name}</span>
                          <span className="block truncate text-meta text-text-2">@{user.handle}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {emojiOpen ? (
                <div className="mb-2 flex items-center gap-0.5 overflow-x-auto rounded-md border border-line bg-surface-2 px-1.5 py-1 no-scrollbar" role="group" aria-label="Emoji">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label={`Insert ${emoji}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => insertEmoji(emoji)}
                      className="grid size-9 shrink-0 place-items-center rounded-sm text-[20px] leading-none transition-colors duration-[120ms] hover:bg-surface-3"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              ) : null}

              <form onSubmit={onFormSubmit} className="flex items-end gap-1.5">
                <textarea
                  ref={inputRef}
                  value={text}
                  rows={1}
                  onChange={(event) => {
                    const next = event.target.value.slice(0, COMMENT_MAX)
                    setText(next)
                    setPostError(null)
                    syncMention(next, event.target.selectionStart ?? next.length)
                  }}
                  onSelect={(event) => syncMention(text, event.currentTarget.selectionStart ?? text.length)}
                  onKeyDown={onTextareaKeyDown}
                  placeholder={editing ? 'Edit your comment…' : replyTo ? `Reply to @${replyTo.handle}…` : 'Add a comment…'}
                  aria-label={editing ? 'Edit your comment' : replyTo ? `Reply to @${replyTo.handle}` : 'Add a comment'}
                  autoComplete="off"
                  maxLength={COMMENT_MAX}
                  className="min-h-[40px] max-h-[120px] min-w-0 flex-1 resize-none rounded-md border border-line bg-surface-2 px-3.5 py-2 text-body text-text placeholder:text-text-3"
                />
                <button
                  type="button"
                  aria-label="Insert emoji"
                  aria-expanded={emojiOpen}
                  onClick={() => setEmojiOpen((value) => !value)}
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-full text-text-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text',
                    emojiOpen && 'bg-surface-2 text-text',
                  )}
                >
                  <Smile size={20} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <Button type="submit" size="md" disabled={!text.trim() || posting || status !== 'ready'} className="h-10 shrink-0 px-4">
                  {posting ? 'Posting…' : editing ? 'Save' : 'Post'}
                </Button>
              </form>

              {postError || counterVisible ? (
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  {postError ? (
                    <p role="alert" className="min-w-0 flex-1 text-meta text-danger">
                      {postError}{' '}
                      <button type="button" onClick={submit} className="font-semibold underline underline-offset-2">
                        Retry
                      </button>
                    </p>
                  ) : (
                    <span />
                  )}
                  {counterVisible ? (
                    <span className={cn('shrink-0 text-meta tabular-nums', overLimit ? 'text-danger' : 'text-text-3')}>
                      {text.length}/{COMMENT_MAX}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </>
          )}
        </footer>
      </div>
  )

  const overlays = (
    <>
      <Sheet
        open={!!menuComment}
        onClose={() => setMenuId(null)}
        title="Comment options"
        description={menuComment ? `@${getUser(state, menuComment.authorId)?.handle ?? 'user'}` : undefined}
      >
        {menuComment ? (
          <div role="menu" aria-label="Comment options" className="flex flex-col pb-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => void copyCommentText(menuComment)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Copy size={18} strokeWidth={1.75} aria-hidden="true" />
              Copy text
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void shareComment(menuComment)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Link2 size={18} strokeWidth={1.75} aria-hidden="true" />
              Copy link to comment
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => startVideoReply(menuComment)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Video size={18} strokeWidth={1.75} aria-hidden="true" />
              Reply with video
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => togglePin(menuComment)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <Pin size={18} strokeWidth={1.75} aria-hidden="true" />
              {menuComment.pinned ? 'Unpin from top' : 'Pin to top'}
            </button>
            {isOwnLocal(menuComment) && canEdit(menuComment) ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => startEdit(menuComment)}
                className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
              >
                <Pencil size={18} strokeWidth={1.75} aria-hidden="true" />
                Edit comment
              </button>
            ) : null}
            {isOwnLocal(menuComment) ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => deleteComment(menuComment)}
                className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-danger transition-colors duration-[120ms] hover:bg-surface-2"
              >
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
                Delete comment
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                disabled={reported}
                onClick={() => reportComment(menuComment)}
                className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]"
              >
                <Flag size={18} strokeWidth={1.75} aria-hidden="true" />
                {reported ? 'Reported' : 'Report comment'}
              </button>
            )}
          </div>
        ) : null}
      </Sheet>

      <Sheet open={!!likersComment} onClose={() => setLikersId(null)} title="Liked by">
        {likersComment ? (
          <ul className="flex flex-col pb-2">
            {getCommentLikers(state, likersComment).map((user) => (
              <li key={user.id} className="flex items-center gap-3 py-2.5">
                <Link to={`/u/${user.handle}`} onClick={() => setLikersId(null)} className="rounded-full" aria-label={`${user.name} profile`}>
                  <Avatar name={user.name} src={user.avatarUrl} size={36} alt="" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-sm font-medium text-text">{user.name}</p>
                  <p className="truncate text-meta text-text-2">@{user.handle}</p>
                </div>
                {user.id === me.id ? <span className="shrink-0 text-meta text-text-3">You</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </Sheet>
    </>
  )

  if (inline) {
    return (
      <section
        id="post-comments"
        aria-label={`Comments on ${authorName}'s ${item.kind}`}
        className="scroll-mt-14 border-t border-line bg-surface"
      >
        {panel}
        {overlays}
      </section>
    )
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
      {panel}
      {overlays}
    </div>,
    document.body,
  )
}
