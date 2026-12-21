import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '../../components/ui/Avatar'
import { repository } from '../../data/repository'
import { relativeTime } from '../../lib/format'
import { actions } from '../../store/appStore'
import type { ContentItem } from '../../types/models'

const STORY_MS = 5000

/**
 * Full-screen story viewer: segmented progress bar, automatic advance, tap left or right,
 * arrow keys, Escape to close. Each story is marked seen as it starts.
 */
export function StoryViewer({
  stories,
  startIndex,
  onClose,
}: {
  stories: ContentItem[]
  startIndex: number
  onClose: () => void
}) {
  const [index, setIndex] = useState(startIndex)
  const [progress, setProgress] = useState(0)
  const closeRef = useRef<HTMLButtonElement>(null)
  const story = stories[index]
  const author = story ? repository.getUser(story.authorId) : undefined
  const media = story?.media[0]

  const next = useCallback(() => {
    if (index >= stories.length - 1) {
      onClose()
      return
    }
    setIndex(index + 1)
    setProgress(0)
  }, [index, stories.length, onClose])

  const prev = useCallback(() => {
    if (index > 0) setIndex(index - 1)
    setProgress(0)
  }, [index])

  const nextRef = useRef(next)
  const prevRef = useRef(prev)
  nextRef.current = next
  prevRef.current = prev

  // Progress timer for the current story. Keyed by index only, so store updates never restart it.
  const storyId = story?.id
  useEffect(() => {
    if (!storyId) return
    actions.markSeen([storyId])
    const started = performance.now()
    const timer = window.setInterval(() => {
      const percent = Math.min(100, ((performance.now() - started) / STORY_MS) * 100)
      setProgress(percent)
      if (percent >= 100) {
        window.clearInterval(timer)
        nextRef.current()
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [index, storyId])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      } else if (event.key === 'ArrowRight') {
        nextRef.current()
      } else if (event.key === 'ArrowLeft') {
        prevRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      returnFocus?.focus()
    }
  }, [onClose])

  if (!story) return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Story from ${author?.name ?? 'someone'}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-scrim-strong md:p-6"
    >
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-bg md:h-[92dvh] md:rounded-md md:border md:border-line">
        {media ? (
          <img src={media.url} alt={media.alt} className="absolute inset-0 size-full bg-bg object-contain" draggable={false} />
        ) : null}

        <div className="relative z-30 flex gap-1 px-2 pt-[calc(env(safe-area-inset-top)+8px)] md:pt-3">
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
          <Avatar name={author?.name ?? 'Vela'} src={author?.avatarUrl} size={32} alt="" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-body-sm font-semibold">{author?.name ?? 'Vela'}</p>
            <p className="truncate text-meta">
              {author ? `@${author.handle}` : ''} · <time dateTime={story.createdAt}>{relativeTime(story.createdAt)}</time>
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close story"
            onClick={onClose}
            className="inline-flex size-11 items-center justify-center rounded-full text-on-accent transition-colors duration-[120ms] hover:bg-on-accent/15"
          >
            <X size={24} aria-hidden="true" />
          </button>
        </div>

        <div className="pointer-events-none relative z-10 mt-auto flex bg-gradient-to-t from-scrim-strong to-transparent px-4 pb-8 pt-16">
          <p className="max-w-[320px] text-body-sm text-on-accent">{story.caption}</p>
        </div>

        <button
          type="button"
          aria-label="Previous story"
          onClick={prev}
          disabled={index === 0}
          className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer disabled:cursor-default"
        />
        <button
          type="button"
          aria-label="Next story"
          onClick={next}
          className="absolute inset-y-0 right-0 z-20 w-2/3 cursor-pointer"
        />
      </div>
    </div>,
    document.body,
  )
}
