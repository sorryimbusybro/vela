import { Play } from 'lucide-react'
import { Link } from 'react-router'
import { formatCount } from '../../lib/format'
import { seedViewCount } from '../../lib/rank'
import type { ContentItem } from '../../types/models'

interface ProfileGridProps {
  items: ContentItem[]
  emptyText: string
  onOpenPost: (item: ContentItem) => void
}

/**
 * Square grid for a profile or tag tab: 3 columns on phone, 4 on desktop, 2px gaps.
 * Videos and shorts carry a small play count badge bottom left. Posts open in a sheet.
 */
export function ProfileGrid({ items, emptyText, onOpenPost }: ProfileGridProps) {
  if (items.length === 0) {
    return <p className="px-4 py-14 text-center text-body-sm text-text-2">{emptyText}</p>
  }
  return (
    <ul className="grid grid-cols-3 gap-[2px] md:grid-cols-4">
      {items.map((item) => {
        const media = item.media[0]
        if (!media) return null
        const poster = media.posterUrl ?? media.url
        const isVideo = item.kind === 'video' || item.kind === 'short'
        const label =
          item.kind === 'video'
            ? `Open video: ${item.title ?? item.caption}`
            : item.kind === 'short'
              ? `Open short: ${item.caption}`
              : `Open post: ${item.caption}`
        const inner = (
          <>
            <img src={poster} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
            {isVideo ? (
              <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
                <Play size={12} fill="currentColor" aria-hidden="true" />
                {formatCount(seedViewCount(item.id))}
              </span>
            ) : null}
          </>
        )
        return (
          <li key={item.id} className="relative aspect-square overflow-hidden bg-surface-2">
            {item.kind === 'video' ? (
              <Link to={`/watch/${item.id}`} aria-label={label} className="block size-full">
                {inner}
              </Link>
            ) : item.kind === 'short' ? (
              <Link to={`/shorts/${item.id}`} aria-label={label} className="block size-full">
                {inner}
              </Link>
            ) : (
              <button type="button" onClick={() => onOpenPost(item)} aria-label={label} className="block size-full text-left">
                {inner}
              </button>
            )}
          </li>
        )
      })}
    </ul>
  )
}
