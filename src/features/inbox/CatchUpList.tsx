import { CheckCheck } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { useToast } from '../../components/ui/Toast'
import { formatCount, relativeTime } from '../../lib/format'
import { contentPath } from '../../lib/links'
import { SHAPE_LABEL } from '../../lib/shapes'
import { dayKey, shiftDay } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getCatchUpItems, getUser, getViewCount } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { CatchUpEmpty } from './CatchUpEmpty'

/** One heading per local day: Today, Yesterday, then a plain date so older days stay apart. */
function dayHeading(day: string): string {
  const today = dayKey()
  if (day === today) return 'Today'
  if (day === shiftDay(today, -1)) return 'Yesterday'
  const [year, month, date] = day.split('-').map(Number)
  const value = new Date(year, (month ?? 1) - 1, date ?? 1)
  return value.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year === new Date().getFullYear() ? undefined : 'numeric',
  })
}

/**
 * Catch-up tab: new uploads from people you follow that you have not seen yet, grouped by day.
 * Every row carries an unread dot. Tapping the row opens the post and marks it seen, so the dot
 * and the row clear at once. Mark all as read clears the whole list and the badge.
 */
export function CatchUpList() {
  const state = useAppState()
  const toast = useToast()
  const items = useMemo(() => getCatchUpItems(state), [state])

  const buckets = useMemo(() => {
    const out: Array<{ day: string; label: string; items: ContentItem[] }> = []
    for (const item of items) {
      const day = dayKey(new Date(item.createdAt))
      const last = out[out.length - 1]
      if (last && last.day === day) last.items.push(item)
      else out.push({ day, label: dayHeading(day), items: [item] })
    }
    return out
  }, [items])

  const markAllRead = () => {
    if (items.length === 0) return
    actions.markSeen(items.map((item) => item.id))
    toast.show('All caught up', { tone: 'success' })
  }

  if (items.length === 0) return <CatchUpEmpty />

  return (
    <div role="tabpanel" aria-label="Catch-up">
      <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-2 md:px-6">
        <p className="min-w-0 text-meta text-text-2">
          <span className="font-medium text-text">{items.length} new</span> from people you follow
        </p>
        <button
          type="button"
          onClick={markAllRead}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-meta font-semibold text-accent transition-colors duration-[120ms] ease-out hover:bg-surface-2"
        >
          <CheckCheck size={16} strokeWidth={1.75} aria-hidden="true" />
          Mark all as read
        </button>
      </div>

      {buckets.map((bucket) => (
        <section key={bucket.day} aria-label={bucket.label}>
          <h2 className="px-4 pb-1 pt-3 text-meta font-medium text-text-2 md:px-6">{bucket.label}</h2>
          <ul className="flex flex-col px-4 md:px-6">
            {bucket.items.map((item) => {
              const author = getUser(state, item.authorId)
              const media = item.media[0]
              if (!author || !media) return null
              const title = (item.title ?? item.caption).trim() || 'New upload'
              const kindWord = SHAPE_LABEL[item.kind === 'story' ? 'post' : item.kind]
              const extra = (item.shapes ?? []).filter((shape) => shape !== item.kind).map((shape) => SHAPE_LABEL[shape])
              const views = getViewCount(state, item.id)
              return (
                <li key={item.id} className="border-b border-line last:border-b-0">
                  <Link
                    to={contentPath(item)}
                    onClick={() => actions.markSeen([item.id])}
                    aria-label={`${title} by ${author.name}, ${kindWord}, unread`}
                    className="flex w-full items-center gap-3 rounded-sm py-3 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                  >
                    <Avatar name={author.name} src={author.avatarUrl} size={40} alt="" />
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-body-sm font-semibold text-text">{author.name}</span>
                        <span className="shrink-0 truncate text-meta text-text-2">@{author.handle}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-body-sm text-text">{title}</span>
                      <span className="mt-0.5 block text-meta text-text-2">
                        {kindWord}
                        {extra.length > 0 ? ` + ${extra.join(' + ')}` : ''} ·{' '}
                        <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time> · {formatCount(views)} views
                      </span>
                    </span>
                    <img
                      src={media.posterUrl ?? media.url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-11 shrink-0 rounded-sm border border-line object-cover"
                    />
                    <span className="size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
