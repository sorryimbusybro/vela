import { Music, Pause, Play } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Equalizer } from '../../components/ui/SoundCredit'
import { Sheet } from '../../components/ui/Sheet'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatCount, formatDuration } from '../../lib/format'
import { seedViewCount } from '../../lib/rank'
import { toggleSound, usePlayingSoundId } from '../../lib/soundPlayer'
import { useAppState } from '../../store/appStore'
import { getAllContent, getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'

function VideoRow({ item }: { item: ContentItem }) {
  const state = useAppState()
  const author = getUser(state, item.authorId)
  const media = item.media[0]
  if (!media) return null
  return (
    <li>
      <Link
        to={`/watch/${item.id}`}
        className="group -mx-1.5 flex gap-3 rounded-lg p-1.5 transition-colors duration-[120ms] hover:bg-surface-2"
      >
        <span className="relative block aspect-video w-[148px] shrink-0 overflow-hidden rounded-md bg-surface-2">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
          {item.durationSec ? (
            <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
              {formatDuration(item.durationSec)}
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-body-sm font-semibold text-text group-hover:text-accent">
            {item.title ?? item.caption}
          </span>
          <span className="mt-1 block truncate text-meta text-text-2">{author?.name ?? 'Vela'}</span>
          <span className="block truncate text-meta text-text-2">{formatCount(seedViewCount(item.id))} views</span>
        </span>
      </Link>
    </li>
  )
}

/**
 * Sound page: cover, title, artist, play/pause and every post, short and video that uses it.
 * Uploads that picked the sound in Create show up here too, from the store.
 */
export function SoundPage() {
  const { id = '' } = useParams()
  const sound = SOUNDS_BY_ID[id]
  usePageTitle(sound ? sound.title : 'Sound')
  const state = useAppState()
  const playingId = usePlayingSoundId()
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)

  const uses = useMemo(
    () =>
      sound
        ? getAllContent(state)
            .filter((item) => item.soundId === sound.id && item.kind !== 'story')
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [state, sound],
  )

  if (!sound) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-10 md:px-6">
        <EmptyState
          icon={Music}
          title="This sound is not here"
          help="The link may be old, or the sound was removed. Try a search for a track or an artist."
        />
      </div>
    )
  }

  const playing = playingId === sound.id
  const localUses = state.uploads.filter((item) => item.soundId === sound.id).length
  const useCount = sound.usageCount + localUses
  const videos = uses.filter((item) => item.kind === 'video')
  const shorts = uses.filter((item) => item.kind === 'short')
  const posts = uses.filter((item) => item.kind === 'post')

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-12 pt-4 md:px-6 md:pt-6">
      <div className="flex items-start gap-4">
        <div className="relative size-28 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2 md:size-36">
          <img src={sound.coverUrl} alt={`Cover for ${sound.title}`} className="size-full object-cover" />
          {playing ? (
            <span className="absolute inset-0 grid place-items-center bg-scrim-strong/40" aria-hidden="true">
              <span className="grid size-12 place-items-center rounded-full bg-scrim-strong/90 text-on-accent">
                <Equalizer className="h-5 gap-1 text-on-accent" />
              </span>
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-meta font-medium uppercase text-text-3">Sound</p>
          <h1 className="mt-0.5 break-words text-title-2 text-text md:text-title-1">{sound.title}</h1>
          <p className="mt-0.5 text-body-sm text-text-2">{sound.artist}</p>
          <p className="mt-1.5 text-meta text-text-2">
            <span className="tabular-nums">{formatCount(useCount)}</span> posts use this sound · {formatDuration(sound.durationSec)}
          </p>
          <div className="mt-3">
            <Button
              variant="primary"
              size="sm"
              aria-pressed={playing}
              aria-label={playing ? `Pause sound ${sound.title}` : `Play sound ${sound.title}`}
              onClick={() => toggleSound(sound)}
              className="h-10 px-4"
            >
              {playing ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
              {playing ? 'Pause' : 'Play'}
            </Button>
          </div>
        </div>
      </div>

      {uses.length === 0 ? (
        <p className="mt-10 border-t border-line pt-8 text-center text-body-sm text-text-2">
          No posts use this sound yet. Pick it in Create to add the first one.
        </p>
      ) : (
        <div className="mt-7 flex flex-col gap-8">
          {videos.length > 0 ? (
            <section aria-label="Videos using this sound">
              <h2 className="border-b border-line pb-2 text-title-3 text-text">
                Videos <span className="text-meta font-normal text-text-2">{videos.length}</span>
              </h2>
              <ul className="mt-2 flex flex-col gap-1">
                {videos.map((item) => (
                  <VideoRow key={item.id} item={item} />
                ))}
              </ul>
            </section>
          ) : null}

          {shorts.length > 0 ? (
            <section aria-label="Shorts using this sound">
              <h2 className="border-b border-line pb-2 text-title-3 text-text">
                Shorts <span className="text-meta font-normal text-text-2">{shorts.length}</span>
              </h2>
              <ul className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 md:mx-0 md:px-0">
                {shorts.map((item) => {
                  const media = item.media[0]
                  if (!media) return null
                  return (
                    <li key={item.id} className="shrink-0">
                      <Link
                        to={`/shorts/${item.id}`}
                        aria-label={item.caption}
                        className="relative block aspect-[9/16] w-[108px] overflow-hidden rounded-sm border border-line bg-surface-2 md:w-[124px]"
                      >
                        <img
                          src={media.posterUrl ?? media.url}
                          alt={media.alt}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded-xs bg-scrim-strong/80 px-1 py-0.5 text-micro tabular-nums text-on-accent">
                          <Play size={10} fill="currentColor" aria-hidden="true" />
                          {formatCount(seedViewCount(item.id))}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          {posts.length > 0 ? (
            <section aria-label="Posts using this sound">
              <h2 className="border-b border-line pb-2 text-title-3 text-text">
                Posts <span className="text-meta font-normal text-text-2">{posts.length}</span>
              </h2>
              <ul className="mt-3 grid grid-cols-3 gap-0.5 md:gap-1">
                {posts.map((item) => {
                  const media = item.media[0]
                  if (!media) return null
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-label={`Open post: ${item.caption.slice(0, 60)}`}
                        onClick={() => setOpenPost(item)}
                        className="block aspect-square w-full overflow-hidden rounded-xs bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                      >
                        <img src={media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <Sheet open={openPost !== null} onClose={() => setOpenPost(null)} className="md:max-w-[520px]">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>
    </div>
  )
}
