import { BadgeCheck, Bookmark, ListPlus, MoreHorizontal, Play, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { IconButton } from '../../components/ui/IconButton'
import { MoodTags } from '../../components/ui/MoodTags'
import { Sheet } from '../../components/ui/Sheet'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { formatDuration, relativeTime } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import { getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { AddToPlaylistSheet } from '../playlists/AddToPlaylistSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { ShareSheet } from './ShareSheet'

const MENU_ROW =
  'flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/** Compact card for shorts and long videos inside the Mix, Videos and Subscribed feeds. */
export function ClipCard({ item }: { item: ContentItem }) {
  const state = useAppState()
  const [menuOpen, setMenuOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const author = getUser(state, item.authorId)
  const media = item.media[0]
  if (!author || !media) return null
  const isShort = item.kind === 'short'
  const href = isShort ? `/shorts/${item.id}` : `/watch/${item.id}`
  const poster = media.posterUrl ?? media.url
  const title = item.title ?? item.caption
  const kindLabel = isShort ? 'Short' : 'Video'

  return (
    <article className="border-b border-line pb-3" aria-labelledby={`${item.id}-clip-title`}>
      <header className="flex items-center gap-2.5 px-4 py-2.5 md:px-0">
        <Link to={`/u/${author.handle}`} className="rounded-full" aria-label={`${author.name} profile`}>
          <Avatar name={author.name} src={author.avatarUrl} size={36} alt="" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Link to={`/u/${author.handle}`} className="truncate text-body-sm font-semibold text-text hover:underline">
              {author.name}
            </Link>
            {author.verified ? <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" /> : null}
          </div>
          <p className="truncate text-meta text-text-2">
            @{author.handle} · <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
          </p>
        </div>
        <Badge variant="soft">{kindLabel}</Badge>
        <IconButton
          label={`More options for ${kindLabel.toLowerCase()}: ${title}`}
          aria-haspopup="dialog"
          size="sm"
          onClick={() => setMenuOpen(true)}
          className="-mr-1.5 text-text-2"
        >
          <MoreHorizontal size={20} strokeWidth={1.75} aria-hidden="true" />
        </IconButton>
      </header>

      <Link to={href} aria-label={`${isShort ? 'Open short' : 'Open video'}: ${title}`} className="group relative block overflow-hidden bg-surface-2">
        <div className="aspect-video w-full">
          <img src={poster} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
        </div>
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong text-on-accent transition-transform duration-150 group-hover:scale-105"
        >
          <Play size={22} fill="currentColor" />
        </span>
        {item.durationSec ? (
          <span className="absolute bottom-2 right-2 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
            {formatDuration(item.durationSec)}
          </span>
        ) : null}
      </Link>

      <p id={`${item.id}-clip-title`} className="px-4 pt-2 text-body-sm text-text md:px-0">
        <Link to={`/u/${author.handle}`} className="font-semibold hover:underline">
          {author.handle}
        </Link>{' '}
        {title}
      </p>
      <MoodTags mood={item.mood} />
      <SoundCredit soundId={item.soundId} authorId={item.authorId} className="px-4 pt-1.5 md:px-0" />

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={`${kindLabel} options`} description={title.slice(0, 80)}>
        <div className="flex flex-col pb-1">
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setPlaylistOpen(true)
            }}
          >
            <ListPlus size={18} strokeWidth={1.75} aria-hidden="true" />
            Add to playlist
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setShelfOpen(true)
            }}
          >
            <Bookmark size={18} strokeWidth={1.75} aria-hidden="true" />
            Save to shelf
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setShareOpen(true)
            }}
          >
            <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Share
          </button>
        </div>
      </Sheet>
      <AddToPlaylistSheet item={item} open={playlistOpen} onClose={() => setPlaylistOpen(false)} />
      <SaveToShelfSheet item={item} open={shelfOpen} onClose={() => setShelfOpen(false)} />
      <ShareSheet item={item} open={shareOpen} onClose={() => setShareOpen(false)} />
    </article>
  )
}
