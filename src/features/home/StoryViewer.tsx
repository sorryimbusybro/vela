import { Clock, Send, Users, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { useToast } from '../../components/ui/Toast'
import { relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getSessionUser, getStoryViewers, getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

const STORY_MS = 5000
const REACTIONS = ['❤️', '🔥', '😂', '😮', '👏'] as const

function expiryLabel(iso: string | undefined): string {
  if (!iso) return '24 hours'
  const ms = new Date(iso).getTime() - Date.now()
  if (!Number.isFinite(ms) || ms <= 0) return 'Expired'
  const hours = ms / (60 * 60 * 1000)
  if (hours >= 1) return `Expires in ${Math.ceil(hours)}h`
  return `Expires in ${Math.max(1, Math.ceil(ms / 60000))} min`
}

/**
 * Full-screen story viewer for Home and /stories/:handle.
 * Progress runs on requestAnimationFrame with real elapsed time, so it never drifts and
 * never restarts from store updates. Pauses while a finger is held down, while the reply
 * field has focus, while the viewer list is open, or while the tab is hidden.
 * Tap right (or most of the screen) goes forward, tap the left edge goes back, hold pauses,
 * swipe down closes. Seen state and the viewer list are written to the store.
 */
export function StoryViewer({
  stories,
  startIndex = 0,
  onClose,
}: {
  stories: ContentItem[]
  startIndex?: number
  onClose: () => void
}) {
  const state = useAppState()
  const me = getSessionUser(state)
  const navigate = useNavigate()
  const toast = useToast()
  const [index, setIndex] = useState(() => Math.min(stories.length - 1, Math.max(0, startIndex)))
  const [progress, setProgress] = useState(0)
  const [restartKey, setRestartKey] = useState(0)
  const [holding, setHolding] = useState(false)
  const [replyFocused, setReplyFocused] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [viewersOpen, setViewersOpen] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const replyRef = useRef<HTMLInputElement>(null)
  const elapsedRef = useRef(0)
  const story = stories[index]
  const author = story ? getUser(state, story.authorId) : undefined
  const media = story?.media[0]
  const extras = story?.storyExtras ?? null
  const own = !!story && story.authorId === me.id
  const viewers = useMemo(() => (story && own ? getStoryViewers(state, story) : []), [state, story, own])

  // A story with stickers waits for the viewer: poll votes, reminders and "Add yours" need time.
  const stickerCount = story?.storyExtras?.stickers.length ?? 0
  const paused = holding || replyFocused || viewersOpen || stickerCount > 0

  const next = useCallback(() => {
    if (index >= stories.length - 1) {
      onClose()
      return
    }
    setViewersOpen(false)
    setReplyText('')
    setIndex((current) => current + 1)
  }, [index, stories.length, onClose])

  const prev = useCallback(() => {
    setViewersOpen(false)
    if (index > 0) {
      setIndex((current) => current - 1)
    } else {
      setRestartKey((key) => key + 1)
    }
  }, [index])

  const nextRef = useRef(next)
  const prevRef = useRef(prev)
  const closeRefFn = useRef(onClose)
  nextRef.current = next
  prevRef.current = prev
  closeRefFn.current = onClose

  const storyId = story?.id
  const authorId = story?.authorId

  // Reset elapsed time whenever the story changes. Mark it seen and count the view.
  useEffect(() => {
    if (!storyId) return
    elapsedRef.current = 0
    setProgress((story?.storyExtras?.stickers.length ?? 0) > 0 ? 100 : 0)
    actions.markSeen([storyId])
    if (authorId && authorId !== me.id) actions.addStoryView(storyId, me.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storyId, authorId, me.id])

  // Real-time progress: only runs while not paused. Keyed by story and restart counter.
  useEffect(() => {
    if (!storyId || paused) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = now - last
      last = now
      if (!document.hidden) elapsedRef.current += delta
      const percent = Math.min(100, (elapsedRef.current / STORY_MS) * 100)
      setProgress(percent)
      if (percent >= 100) {
        nextRef.current()
        return
      }
      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [storyId, paused, restartKey])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target && target.closest('input, textarea, [contenteditable="true"]')
      if (event.key === 'Escape') {
        event.stopPropagation()
        if (viewersOpen) setViewersOpen(false)
        else closeRefFn.current()
      } else if (!typing && event.key === 'ArrowRight') {
        event.preventDefault()
        nextRef.current()
      } else if (!typing && event.key === 'ArrowLeft') {
        event.preventDefault()
        prevRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      returnFocus?.focus()
    }
  }, [viewersOpen])

  // Gesture state for tap, hold and swipe down on the story area.
  const gestureRef = useRef<{ id: number; x: number; y: number; t: number; swiping: boolean } | null>(null)

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    gestureRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now(), swiping: false }
    setHolding(true)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (dy > 10 && Math.abs(dy) > Math.abs(dx)) {
      gesture.swiping = true
      setDragging(true)
      setDragY(Math.min(260, Math.max(0, dy)))
    }
  }

  const finishGesture = (event: ReactPointerEvent<HTMLDivElement>, canceled = false) => {
    const gesture = gestureRef.current
    if (!gesture || gesture.id !== event.pointerId) return
    gestureRef.current = null
    setHolding(false)
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    const elapsed = performance.now() - gesture.t
    if (gesture.swiping || dragging) {
      const closeNow = !canceled && dy > 90
      setDragging(false)
      setDragY(0)
      if (closeNow) onClose()
      return
    }
    if (canceled) return
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && elapsed < 320) {
      const rect = event.currentTarget.getBoundingClientRect()
      if (event.clientX - rect.left < rect.width * 0.28) prevRef.current()
      else nextRef.current()
    }
  }

  const react = (emoji: string) => {
    if (!author) return
    actions.sendMessage(author.id, emoji)
    toast.show(`Sent ${emoji} to ${author.name}`, { tone: 'success', action: { label: 'Open chat', to: `/inbox/chat/${author.id}` } })
  }

  const sendReply = () => {
    const clean = replyText.trim()
    if (!clean || !author) return
    actions.sendMessage(author.id, clean.slice(0, 1000))
    setReplyText('')
    setReplyFocused(false)
    replyRef.current?.blur()
    toast.show(`Reply sent to ${author.name}`, { tone: 'success', action: { label: 'Open chat', to: `/inbox/chat/${author.id}` } })
  }

  if (!story || !author) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Story from ${author.name}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim-strong md:p-6"
    >
      <div
        className={`relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden md:h-[92dvh] md:rounded-md md:border md:border-line ${extras?.bg === 'burgundy' && !media ? 'bg-accent-fill' : 'bg-bg'}`}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px) scale(${1 - Math.min(0.06, dragY / 4000)})` : undefined,
          opacity: dragY > 0 ? Math.max(0.5, 1 - dragY / 500) : undefined,
          transition: dragging ? undefined : 'transform 160ms ease-out, opacity 160ms ease-out',
        }}
      >
        {media ? (
          media.type === 'video' ? (
            <video
              key={story.id}
              src={media.url}
              poster={media.posterUrl}
              muted
              loop
              autoPlay
              playsInline
              className="absolute inset-0 size-full bg-bg object-contain"
            />
          ) : (
            <img src={media.url} alt={media.alt} decoding="async" className="absolute inset-0 size-full bg-bg object-contain" draggable={false} />
          )
        ) : null}

        {/* Story tools: big text and stickers (poll, countdown, mention, "Add yours" prompt). */}
        {extras ? (
          <>
            {extras.text ? (
              <p className="pointer-events-none absolute inset-x-6 top-[17%] z-20 mx-auto max-w-[340px] whitespace-pre-wrap break-words text-center text-[26px] font-semibold leading-8 text-on-accent">
                {extras.text}
              </p>
            ) : null}
            {extras.stickers.length > 0 ? (
              <div className="pointer-events-none absolute inset-x-3 bottom-[186px] z-30 flex flex-wrap items-end justify-center gap-1.5">
                {extras.stickers.map((sticker) => {
                  if (sticker.type === 'poll') {
                    const key = `${story.id}:${sticker.id}`
                    const voted = state.storyPollVotes[key]
                    const counts = sticker.options.map((option, optionIndex) => {
                      const seed = (story.id.charCodeAt(story.id.length - 1) + optionIndex * 7 + option.label.length) % 9
                      return seed + 3 + (voted === option.id ? 1 : 0)
                    })
                    const total = counts.reduce((sum, count) => sum + count, 0) || 1
                    return (
                      <div key={sticker.id} className="pointer-events-auto w-[196px] rounded-md border border-line bg-surface/95 p-2.5 text-text">
                        <p className="text-[13px] font-semibold leading-4 text-text">{sticker.question}</p>
                        <div className="mt-1.5 flex flex-col gap-1">
                          {sticker.options.map((option, optionIndex) => {
                            const pct = Math.round((counts[optionIndex] / total) * 100)
                            return voted ? (
                              <div key={option.id} className="relative overflow-hidden rounded-sm bg-surface-2 px-2 py-1.5 text-[13px] leading-4">
                                <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-accent-soft" style={{ width: `${pct}%` }} />
                                <span className="relative flex items-center justify-between gap-2">
                                  <span className="truncate">{option.label}</span>
                                  <span className="shrink-0 text-meta tabular-nums text-text-2">
                                    {pct}%{voted === option.id ? ' · yours' : ''}
                                  </span>
                                </span>
                              </div>
                            ) : (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => actions.voteStoryPoll(key, option.id)}
                                className="h-9 w-full rounded-sm border border-line bg-surface-2 px-2 text-left text-[13px] font-medium text-text hover:bg-surface-3"
                              >
                                {option.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  }
                  if (sticker.type === 'countdown') {
                    const key = `${story.id}:${sticker.id}`
                    const ms = new Date(sticker.endsAt).getTime() - Date.now()
                    const done = ms <= 0
                    const days = Math.floor(ms / 86400000)
                    const hours = Math.floor((ms % 86400000) / 3600000)
                    const mins = Math.max(0, Math.floor((ms % 3600000) / 60000))
                    const reminded = state.storyReminders.includes(key)
                    return (
                      <div key={sticker.id} className="pointer-events-auto flex items-center gap-2 rounded-md border border-line bg-surface/95 px-2.5 py-2 text-text">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
                          <Clock size={16} strokeWidth={1.75} />
                        </span>
                        <div className="min-w-0">
                          <p className="max-w-[110px] truncate text-[13px] font-semibold leading-4">{sticker.label}</p>
                          <p className="text-meta tabular-nums text-text-2">
                            {done ? 'It is time' : days > 0 ? `${days}d ${hours}h left` : hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`}
                          </p>
                        </div>
                        {!done ? (
                          <button
                            type="button"
                            aria-pressed={reminded}
                            onClick={() => {
                              actions.toggleStoryReminder(key)
                              toast.show(reminded ? 'Reminder off' : 'Reminder on for this device', { tone: 'success' })
                            }}
                            className={`h-9 shrink-0 rounded-full px-2.5 text-meta font-semibold ${reminded ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text hover:bg-surface-3'}`}
                          >
                            {reminded ? 'Reminder on' : 'Remind me'}
                          </button>
                        ) : null}
                      </div>
                    )
                  }
                  if (sticker.type === 'mention') {
                    return (
                      <Link
                        key={sticker.id}
                        to={`/u/${sticker.handle}`}
                        onClick={onClose}
                        className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-on-accent/30 bg-scrim-strong/70 px-3 text-body-sm font-semibold text-on-accent"
                      >
                        @{sticker.handle}
                      </Link>
                    )
                  }
                  const replies = state.storyPromptReplies[story.id]?.length ?? 0
                  return (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() => {
                        onClose()
                        navigate(`/studio/story?prompt=${story.id}`)
                      }}
                      className="pointer-events-auto w-[196px] rounded-md border border-line bg-surface/95 px-2.5 py-2 text-left text-text"
                    >
                      <span className="block text-[10px] font-semibold uppercase leading-3 tracking-wide text-accent">Add yours</span>
                      <span className="mt-0.5 block text-[13px] font-semibold leading-4">{sticker.text}</span>
                      <span className="mt-0.5 block text-meta text-text-2">
                        {replies} {replies === 1 ? 'reply' : 'replies'} · Tap to add yours
                      </span>
                    </button>
                  )
                })}
              </div>
            ) : null}
          </>
        ) : null}

        {/* Tap, hold and swipe layer under the controls. */}
        <div
          className="absolute inset-0 z-10"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => finishGesture(event)}
          onPointerCancel={(event) => finishGesture(event, true)}
        />

        <div className="pointer-events-none relative z-30 flex gap-1 px-2 pt-[calc(env(safe-area-inset-top)+8px)] md:pt-3">
          {stories.map((entry, entryIndex) => (
            <span key={entry.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-on-accent/30">
              <span
                className="block h-full rounded-full bg-on-accent"
                style={{ width: entryIndex < index ? '100%' : entryIndex === index ? `${progress}%` : '0%' }}
              />
            </span>
          ))}
        </div>

        <div className="relative z-30 flex items-center gap-2.5 px-3 pt-3 text-on-accent">
          <Avatar name={author.name} src={author.avatarUrl} size={32} alt="" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-body-sm font-semibold">
              <span className="truncate">{author.name}</span>
              {own ? (
                <span className="shrink-0 rounded-xs bg-on-accent/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase leading-none tracking-wide">
                  Your story
                </span>
              ) : null}
            </p>
            <p className="truncate text-meta text-on-accent/85">
              {own
                ? `@${author.handle} · ${expiryLabel(state.storyExpiry[story.id])}`
                : `@${author.handle} · `}
              {!own ? <time dateTime={story.createdAt}>{relativeTime(story.createdAt)}</time> : null}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close story"
            onClick={onClose}
            className="pointer-events-auto inline-flex size-11 items-center justify-center rounded-full text-on-accent transition-colors duration-[120ms] hover:bg-on-accent/15"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </div>

        {holding && !dragging ? (
          <span
            role="status"
            className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-full bg-scrim-strong/80 px-3 py-1 text-meta font-medium text-on-accent"
          >
            Paused
          </span>
        ) : null}

        <div className="pointer-events-none relative z-20 mt-auto flex flex-col gap-3 bg-gradient-to-t from-scrim-strong via-scrim-strong/70 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-16 text-on-accent">
          {story.caption ? <p className="max-w-[320px] text-body-sm text-on-accent">{story.caption}</p> : null}

          {own ? (
            <div className="pointer-events-auto">
              <button
                type="button"
                aria-expanded={viewersOpen}
                onClick={() => setViewersOpen((open) => !open)}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-scrim-strong/70 px-3 text-meta font-medium text-on-accent transition-colors duration-[120ms] hover:bg-scrim-strong"
              >
                <Users size={16} strokeWidth={1.75} aria-hidden="true" />
                Viewers · {viewers.length}
              </button>
            </div>
          ) : (
            <div className="pointer-events-auto flex flex-col gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="React to this story">
                {REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    aria-label={`React with ${emoji}`}
                    onClick={() => react(emoji)}
                    className="grid size-10 place-items-center rounded-full border border-on-accent/25 bg-scrim-strong/60 text-[18px] transition-transform duration-[120ms] hover:scale-105 active:scale-95"
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </button>
                ))}
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  sendReply()
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={replyRef}
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  onFocus={() => setReplyFocused(true)}
                  onBlur={() => setReplyFocused(false)}
                  maxLength={1000}
                  placeholder={`Reply to ${author.name.split(' ')[0]}…`}
                  aria-label={`Reply to ${author.name}`}
                  className="h-11 min-w-0 flex-1 rounded-full border border-on-accent/40 bg-scrim-strong/60 px-4 text-body-sm text-on-accent placeholder:text-on-accent/70"
                />
                {replyText.trim() ? (
                  <button
                    type="submit"
                    aria-label="Send reply"
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-colors duration-[120ms] hover:bg-accent-fill-hover"
                  >
                    <Send size={18} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                ) : null}
              </form>
            </div>
          )}
        </div>

        {own && viewersOpen ? (
          <div className="absolute inset-x-0 bottom-0 z-40 flex max-h-[62%] flex-col rounded-t-md border-t border-line bg-surface">
            <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4">
              <h2 className="min-w-0 flex-1 text-body-strong font-semibold text-text">
                Viewers <span className="text-meta font-normal tabular-nums text-text-2">{viewers.length}</span>
              </h2>
              <IconButton label="Close viewers" onClick={() => setViewersOpen(false)} className="-mr-2 size-9">
                <X size={18} aria-hidden="true" />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+12px)]">
              {viewers.length === 0 ? (
                <EmptyState icon={Users} title="No views yet" help="People who open this story show up here." className="py-6" />
              ) : (
                <ul className="divide-y divide-line">
                  {viewers.map((viewer) => (
                    <li key={viewer.id}>
                      <Link
                        to={`/u/${viewer.handle}`}
                        onClick={onClose}
                        className="flex items-center gap-3 py-2.5 transition-colors duration-[120ms] hover:opacity-80"
                      >
                        <Avatar name={viewer.name} src={viewer.avatarUrl} size={36} alt="" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-body-sm font-semibold text-text">{viewer.name}</span>
                          <span className="block truncate text-meta text-text-2">@{viewer.handle}</span>
                        </span>
                        <span className="shrink-0 text-meta text-text-3">{relativeTime(story.createdAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  )
}
