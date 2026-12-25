import { Check, CheckCheck, Heart, MoreHorizontal, Pause, Play, Reply } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../../components/ui/Avatar'
import { cn } from '../../../lib/cn'
import { formatDuration } from '../../../lib/format'
import { contentPath } from '../../../lib/links'
import { useAppState } from '../../../store/appStore'
import { getContentById, getUser, type ConversationMessage } from '../../../store/selectors'
import type { User } from '../../../types/models'
import { clockTime, contentKindLabel, findChatGif, messagePreview } from './chatUtils'

const SWIPE_TRIGGER = 48
const SWIPE_MAX = 72
const LONG_PRESS_MS = 500
const DOUBLE_TAP_MS = 320

export type PendingState = 'sending' | 'failed'

interface MessageBubbleProps {
  message: ConversationMessage
  mine: boolean
  other: User
  quoted: ConversationMessage | null
  quotedName: string
  /** Last bubble of a same-sender group shows the time, ticks and gets the small tail corner. */
  showMeta: boolean
  /** First bubble of a group from the other person shows their avatar. */
  showAvatar: boolean
  pending?: PendingState
  onReply: (message: ConversationMessage) => void
  onMenu: (message: ConversationMessage) => void
  onDoubleLike: (message: ConversationMessage) => void
  onRetry: (message: ConversationMessage) => void
}

function VoiceNote({ message, mine }: { message: ConversationMessage; mine: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [total, setTotal] = useState(message.durationSec ?? 0)
  const [failed, setFailed] = useState(false)

  const toggle = () => {
    const audio = audioRef.current
    if (!audio || !message.mediaUrl) {
      setFailed(true)
      return
    }
    if (playing) {
      audio.pause()
      return
    }
    if (failed) {
      setFailed(false)
      audio.load()
    }
    void audio.play().catch(() => {
      setFailed(true)
      setPlaying(false)
    })
  }

  const percent = total > 0 ? Math.min(100, (current / total) * 100) : 0
  const label = failed ? 'Audio' : formatDuration(Math.max(total, message.durationSec ?? 0))

  return (
    <span className="flex w-[208px] max-w-full items-center gap-2.5">
      {message.mediaUrl ? (
        <audio
          ref={audioRef}
          src={message.mediaUrl}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            setCurrent(0)
          }}
          onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime || 0)}
          onLoadedMetadata={(event) => {
            const duration = event.currentTarget.duration
            if (Number.isFinite(duration) && duration > 0) setTotal(duration)
            setCurrent(event.currentTarget.currentTime || 0)
          }}
          onError={() => {
            setFailed(true)
            setPlaying(false)
          }}
        />
      ) : null}
      <button
        type="button"
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        onClick={toggle}
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-full transition-transform duration-150 active:scale-95',
          mine ? 'bg-white/20 text-on-accent' : 'bg-accent-fill text-on-accent',
        )}
      >
        {playing ? (
          <Pause size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        ) : (
          <Play size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" className="translate-x-[1px]" />
        )}
      </button>
      <span
        aria-hidden="true"
        className={cn('relative h-1 min-w-0 flex-1 overflow-hidden rounded-full', mine ? 'bg-white/25' : 'bg-line-strong')}
      >
        <span
          className={cn('absolute inset-y-0 left-0 rounded-full', mine ? 'bg-on-accent' : 'bg-accent')}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className={cn('shrink-0 text-[11px] leading-4 tabular-nums', mine ? 'text-on-accent/85' : 'text-text-2')}>
        {label}
      </span>
    </span>
  )
}

function ContentCardBubble({ message }: { message: ConversationMessage }) {
  const state = useAppState()
  const item = message.contentId ? getContentById(state, message.contentId) : undefined
  const author = item ? getUser(state, item.authorId) : undefined
  if (!item || !author) {
    return <p className="whitespace-pre-wrap break-words">{message.text || 'Shared post'}</p>
  }
  const thumb = item.media[0]?.posterUrl ?? item.media[0]?.url ?? ''
  const title = (item.title ?? item.caption).trim() || 'Untitled'
  return (
    <Link
      to={contentPath(item)}
      aria-label={`Open ${contentKindLabel(item.kind).toLowerCase()} by ${author.name}: ${title}`}
      className="block w-[232px] max-w-full overflow-hidden rounded-[16px] border border-line bg-surface text-left text-text transition-colors duration-150 hover:bg-surface-2"
    >
      <span className="relative block aspect-[4/5] w-full overflow-hidden bg-surface-2">
        {thumb ? <img src={thumb} alt="" loading="lazy" decoding="async" className="size-full object-cover" /> : null}
        <span className="absolute left-2 top-2 rounded-full bg-overlay px-2 py-0.5 text-[11px] font-semibold leading-4 text-white">
          {contentKindLabel(item.kind)}
        </span>
        {item.kind === 'video' && item.durationSec ? (
          <span className="absolute bottom-2 right-2 rounded-full bg-overlay px-1.5 py-0.5 text-[11px] font-medium leading-4 text-white">
            {formatDuration(item.durationSec)}
          </span>
        ) : null}
      </span>
      <span className="block px-3 py-2.5">
        <span className="line-clamp-2 text-[13px] font-semibold leading-[18px]">{title}</span>
        <span className="mt-0.5 block truncate text-[12px] leading-4 text-text-2">@{author.handle}</span>
      </span>
    </Link>
  )
}

/**
 * One chat row in the Instagram style: your bubbles on the right in burgundy, their bubbles on the left
 * in grey. Double tap or double click likes the message, holding or right click opens the actions,
 * dragging right starts a reply.
 */
export function MessageBubble({
  message,
  mine,
  other,
  quoted,
  quotedName,
  showMeta,
  showAvatar,
  pending,
  onReply,
  onMenu,
  onDoubleLike,
  onRetry,
}: MessageBubbleProps) {
  const [swipeX, setSwipeX] = useState(0)
  const [heartKey, setHeartKey] = useState(0)
  const pointer = useRef<{ id: number; x: number; y: number; mode: 'none' | 'swipe' | 'scroll' } | null>(null)
  const pressTimer = useRef<number | null>(null)
  const longFired = useRef(false)
  const lastTap = useRef(0)

  const clearPress = () => {
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current)
    pressTimer.current = null
  }

  useEffect(() => clearPress, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return
    longFired.current = false
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, mode: 'none' }
    clearPress()
    pressTimer.current = window.setTimeout(() => {
      pressTimer.current = null
      const current = pointer.current
      if (!current || current.mode !== 'none') return
      longFired.current = true
      pointer.current = null
      if (typeof navigator.vibrate === 'function') navigator.vibrate(8)
      onMenu(message)
    }, LONG_PRESS_MS)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = pointer.current
    if (!current || current.id !== event.pointerId || current.mode === 'scroll') return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (current.mode === 'none') {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      if (dx > 8 && Math.abs(dx) > Math.abs(dy)) {
        current.mode = 'swipe'
        clearPress()
      } else {
        // Vertical scroll or a drag to the left: let the page scroll, drop the press.
        current.mode = 'scroll'
        clearPress()
        return
      }
    }
    setSwipeX(Math.min(SWIPE_MAX, Math.max(0, dx)))
  }

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = pointer.current
    if (!current || current.id !== event.pointerId) return
    pointer.current = null
    clearPress()
    if (current.mode === 'swipe') {
      const dx = event.clientX - current.x
      setSwipeX(0)
      if (dx >= SWIPE_TRIGGER) onReply(message)
      return
    }
    if (current.mode === 'none' && !longFired.current) {
      const now = Date.now()
      if (now - lastTap.current <= DOUBLE_TAP_MS) {
        lastTap.current = 0
        if (!pending) {
          if ((message.reactionMine ?? null) !== '❤️') setHeartKey((value) => value + 1)
          onDoubleLike(message)
        }
      } else {
        lastTap.current = now
      }
    }
    longFired.current = false
  }

  const abortPointer = () => {
    pointer.current = null
    setSwipeX(0)
    clearPress()
    longFired.current = false
  }

  const onDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (pending) return
    event.preventDefault()
    if ((message.reactionMine ?? null) !== '❤️') setHeartKey((value) => value + 1)
    onDoubleLike(message)
  }

  const kind = message.kind ?? 'text'
  const preview = messagePreview(message)
  const skin = mine ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text'
  const shape = cn('rounded-[22px]', showMeta && (mine ? 'rounded-br-[6px]' : 'rounded-bl-[6px]'))
  const gif = kind === 'gif' ? findChatGif(message.text) : null

  const quoteBlock = (inside: boolean): ReactNode =>
    quoted ? (
      <div
        className={cn(
          'rounded-[12px] border-l-2 py-1 pl-2 pr-2.5',
          inside ? 'mb-1.5' : 'mb-1 w-fit max-w-full',
          mine && inside ? 'border-white/60 bg-black/15' : 'border-accent/70 bg-bg/50',
        )}
      >
        <p className={cn('truncate text-[11px] font-semibold leading-4', mine && inside ? 'text-on-accent' : 'text-accent')}>
          {quotedName}
        </p>
        <p className={cn('line-clamp-2 text-[12px] leading-4', mine && inside ? 'text-on-accent/85' : 'text-text-2')}>
          {quoted.text || messagePreview(quoted)}
        </p>
      </div>
    ) : null

  let body: ReactNode
  if (kind === 'sticker') {
    body = (
      <>
        {quoteBlock(false)}
        <span className="block select-none px-1 text-[72px] leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.16)]">
          {message.text}
        </span>
      </>
    )
  } else if (kind === 'photo' && message.mediaUrl) {
    body = (
      <>
        {quoteBlock(false)}
        <span className="block overflow-hidden rounded-[18px] border border-line bg-surface-2">
          <img src={message.mediaUrl} alt="Photo" loading="lazy" decoding="async" className="block h-auto max-h-[320px] w-auto max-w-[240px] object-cover" />
        </span>
      </>
    )
  } else if (kind === 'gif' && gif) {
    body = (
      <>
        {quoteBlock(false)}
        <span className="relative block w-[150px] max-w-full overflow-hidden rounded-[18px] border border-line bg-surface-2">
          <video
            src={gif.src}
            poster={gif.poster}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-label={`GIF ${gif.label}`}
            className="block aspect-[9/16] w-full object-cover"
          />
          <span className="absolute bottom-1.5 left-1.5 rounded-full bg-overlay px-1.5 py-0.5 text-[10px] font-bold uppercase leading-4 tracking-wide text-white">
            GIF
          </span>
        </span>
      </>
    )
  } else if (kind === 'voice') {
    body = (
      <div className={cn(shape, skin, 'px-2.5 py-2 text-[15px] leading-5')}>
        {quoteBlock(true)}
        <VoiceNote message={message} mine={mine} />
      </div>
    )
  } else if (kind === 'content' && message.contentId) {
    body = (
      <>
        {quoteBlock(false)}
        <ContentCardBubble message={message} />
      </>
    )
  } else {
    body = (
      <div className={cn(shape, skin, 'px-3.5 py-2 text-[15px] leading-5')}>
        {quoteBlock(true)}
        <p className="whitespace-pre-wrap break-words">{message.text}</p>
      </div>
    )
  }

  const side = mine ? 'left-2.5' : 'right-2.5'
  const secondSide = mine ? 'left-11' : 'right-11'

  const moreButton = (
    <button
      type="button"
      aria-label="Message actions"
      aria-haspopup="dialog"
      onClick={() => onMenu(message)}
      className={cn(
        'hidden size-7 shrink-0 place-items-center rounded-full text-text-3 opacity-0 transition-opacity duration-150 hover:bg-surface-2 hover:text-text focus-visible:opacity-100 group-hover:opacity-100 md:inline-flex',
        showMeta ? 'mb-5' : 'mb-1',
      )}
    >
      <MoreHorizontal size={16} strokeWidth={2} aria-hidden="true" />
    </button>
  )

  return (
    <div className={cn('group flex w-full items-end gap-2', mine ? 'justify-end' : 'justify-start')}>
      {!mine ? (
        <span className="w-7 shrink-0">
          {showAvatar ? <Avatar name={other.name} src={other.avatarUrl} size={28} alt="" /> : null}
        </span>
      ) : null}
      {mine ? moreButton : null}
      <div className="relative min-w-0 max-w-[78%]">
        {swipeX > 16 ? (
          <Reply
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute -left-6 top-1/2 -translate-y-1/2 text-text-3"
            style={{ opacity: Math.min(1, swipeX / SWIPE_TRIGGER) }}
          />
        ) : null}
        <div
          role="article"
          aria-label={`${mine ? 'You' : other.name}: ${preview}`}
          data-message-id={message.id}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={abortPointer}
          onDoubleClick={onDoubleClick}
          onContextMenu={(event) => {
            event.preventDefault()
            onMenu(message)
          }}
          style={swipeX > 0 ? { transform: `translateX(${swipeX}px)` } : undefined}
          className={cn(
            'relative inline-block max-w-full touch-pan-y select-none text-left',
            pending === 'sending' && 'opacity-70',
            swipeX === 0 && 'transition-[transform,opacity] duration-150 ease-out',
          )}
        >
          {heartKey > 0 ? (
            <span
              key={heartKey}
              aria-hidden="true"
              className="like-burst pointer-events-none absolute left-1/2 top-1/2 z-20 text-accent drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]"
            >
              <Heart size={72} fill="currentColor" strokeWidth={0} />
            </span>
          ) : null}
          {body}
        </div>

        {message.reactionMine ? (
          <span
            key={`mine-${message.reactionMine}`}
            className={cn(
              'like-pop absolute -bottom-2.5 z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-line bg-bg px-1 text-[13px] leading-none shadow-sm',
              side,
            )}
          >
            {message.reactionMine}
            <span className="sr-only"> your reaction</span>
          </span>
        ) : null}
        {message.reactionTheirs ? (
          <span
            key={`theirs-${message.reactionTheirs}`}
            className={cn(
              'like-pop absolute -bottom-2.5 z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-line bg-bg px-1 text-[13px] leading-none shadow-sm',
              message.reactionMine ? secondSide : side,
            )}
          >
            {message.reactionTheirs}
            <span className="sr-only"> reaction from {other.name}</span>
          </span>
        ) : null}

        {showMeta ? (
          <div
            className={cn(
              'mt-0.5 flex min-h-4 flex-wrap items-center gap-1 px-1.5 text-[11px] leading-4 text-text-3',
              mine ? 'justify-end' : 'justify-start',
            )}
          >
            <time dateTime={message.createdAt}>{clockTime(message.createdAt)}</time>
            {mine && pending === 'sending' ? <span>Sending…</span> : null}
            {mine && pending === 'failed' ? (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="font-medium text-danger hover:underline"
              >
                Not sent · Retry
              </button>
            ) : null}
            {mine && !pending ? (
              message.read ? (
                <CheckCheck size={14} strokeWidth={2} aria-hidden="true" className="shrink-0 text-accent" />
              ) : (
                <Check size={14} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              )
            ) : null}
            {mine && !pending ? <span className="sr-only">{message.read ? 'Read' : 'Delivered'}</span> : null}
          </div>
        ) : null}
      </div>
      {!mine ? moreButton : null}
    </div>
  )
}
