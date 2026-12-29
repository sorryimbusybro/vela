import { Eye, Play } from 'lucide-react'
import { Link } from 'react-router'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { formatCount } from '../../lib/format'
import { isMediaMissing } from '../../lib/mediaState'
import { useAppState } from '../../store/appStore'
import { getViewCount } from '../../store/selectors'
import type { ContentItem, ContentShape } from '../../types/models'

interface ProfileGridProps {
  items: ContentItem[]
  /** Which shape this tab shows. A cross-posted item follows the tab, not only its primary kind. */
  shape?: ContentShape
  emptyText: string
  onOpenPost: (item: ContentItem) => void
}

/**
 * Square grid for a profile or tag tab: 3 columns on phone, 4 on desktop, 2px gaps.
 * Every tile carries the same view count as its card and detail page. Posts open in a sheet.
 */
export function ProfileGrid({ items, shape, emptyText, onOpenPost }: ProfileGridProps) {
  const state = useAppState()
  if (items.length === 0) {
    return <p className="px-4 py-14 text-center text-body-sm text-text-2">{emptyText}</p>
  }
  return (
    <ul className="grid grid-cols-3 gap-[2px] md:grid-cols-4">
      {items.map((item) => {
        const media = item.media[0]
        if (!media) return null
        const poster = media.posterUrl ?? media.url
        const tileShape: ContentShape = shape ?? (item.kind === 'story' ? 'post' : item.kind)
        const isVideo = tileShape === 'video' || tileShape === 'short'
        const views = getViewCount(state, item.id)
        const label =
          tileShape === 'video'
            ? `Open video: ${item.title ?? item.caption}`
            : tileShape === 'short'
              ? `Open short: ${item.caption}`
              : `Open post: ${item.caption}`
        const inner = (
          <>
            {isMediaMissing(media) ? (
              <MissingMedia type={media.type} compact />
            ) : (
              <img src={poster} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
            )}
            <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
              {isVideo ? (
                <Play size={12} fill="currentColor" aria-hidden="true" />
              ) : (
                <Eye size={12} strokeWidth={2} aria-hidden="true" />
              )}
              {formatCount(views)}
            </span>
          </>
        )
        return (
          <li key={item.id} className="relative aspect-square overflow-hidden bg-surface-2">
            {tileShape === 'video' ? (
              <Link to={`/watch/${item.id}`} aria-label={`${label}, ${formatCount(views)} views`} className="block size-full">
                {inner}
              </Link>
            ) : tileShape === 'short' ? (
              <Link to={`/shorts/${item.id}`} aria-label={`${label}, ${formatCount(views)} views`} className="block size-full">
                {inner}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => onOpenPost(item)}
                aria-label={`${label}, ${formatCount(views)} views`}
                className="block size-full text-left"
              >
                {inner}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
