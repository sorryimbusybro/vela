import { ListPlus, ListVideo, Plus, Play } from 'lucide-react'
import { Link } from 'react-router'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import {
  getPlaylistCover,
  getPlaylistItems,
  getPlaylistsFor,
  getPublicPlaylists,
  getSavedPlaylists,
  getSessionUser,
  getUser,
} from '../../store/selectors'
import type { Playlist } from '../../types/models'

function PlaylistCard({ playlist, showOwner }: { playlist: Playlist; showOwner?: boolean }) {
  const state = useAppState()
  const cover = getPlaylistCover(state, playlist)?.media[0]
  const count = getPlaylistItems(state, playlist).length
  const owner = getUser(state, playlist.ownerId)
  const visibility = playlist.visibility === 'followers' ? 'Followers' : playlist.visibility === 'private' ? 'Only me' : null
  return (
    <li>
      <Link
        to={`/playlists/${playlist.id}`}
        aria-label={`Playlist: ${playlist.title}, ${count} ${count === 1 ? 'video' : 'videos'}`}
        className="group block"
      >
        <div className="relative aspect-video overflow-hidden rounded-md border border-line bg-surface-2">
          {cover ? (
            <img
              src={cover.posterUrl ?? cover.url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <span className="grid size-full place-items-center text-text-3" aria-hidden="true">
              <ListVideo size={26} strokeWidth={1.75} />
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-scrim-strong/80 px-2 py-1 text-micro font-medium text-on-accent">
            <Play size={11} fill="currentColor" aria-hidden="true" />
            {count} {count === 1 ? 'video' : 'videos'}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-body-sm font-semibold text-text group-hover:underline">{playlist.title}</p>
        {showOwner && owner ? (
          <p className="mt-0.5 truncate text-meta text-text-2">
            {owner.name} · @{owner.handle}
          </p>
        ) : (
          <p className="mt-0.5 truncate text-meta text-text-2">
            Updated {formatDate(playlist.updatedAt)}
            {visibility ? ` · ${visibility}` : ''}
          </p>
        )}
      </Link>
    </li>
  )
}

/** /playlists: your playlists, saved playlists and public playlists from other people. */
export function PlaylistsPage() {
  usePageTitle('Playlists')
  const state = useAppState()
  const me = getSessionUser(state)
  const own = getPlaylistsFor(state, me.id).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const saved = getSavedPlaylists(state).filter((playlist) => playlist.ownerId !== me.id)
  const others = getPublicPlaylists(state).filter(
    (playlist) => playlist.ownerId !== me.id && !saved.some((entry) => entry.id === playlist.id),
  )

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-6">
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-2 px-4 md:px-6 xl:px-8">
          <h1 className="min-w-0 flex-1 truncate text-[20px] font-semibold leading-6 tracking-[-0.01em] text-text">Playlists</h1>
          <ButtonLink to="/create/playlist" size="sm" icon={<Plus size={16} strokeWidth={2} aria-hidden="true" />}>
            New playlist
          </ButtonLink>
        </div>
      </header>

      <div className="px-4 md:px-6 xl:px-8">
        <section aria-labelledby="your-playlists" className="pt-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="your-playlists" className="text-title-3 text-text">
              Your playlists
            </h2>
            <span className="text-meta tabular-nums text-text-2">{own.length}</span>
          </div>
          {own.length === 0 ? (
            <EmptyState
              icon={ListPlus}
              title="No playlists yet"
              help="Make a playlist, then add videos from a video card menu or the watch page."
              action={
                <ButtonLink to="/create/playlist" size="sm">
                  Create a playlist
                </ButtonLink>
              }
              className="py-8"
            />
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              {own.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} />
              ))}
            </ul>
          )}
        </section>

        {saved.length > 0 ? (
          <section aria-labelledby="saved-playlists" className="pt-8">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="saved-playlists" className="text-title-3 text-text">
                Saved playlists
              </h2>
              <span className="text-meta tabular-nums text-text-2">{saved.length}</span>
            </div>
            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              {saved.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} showOwner />
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="public-playlists" className="pt-8">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="public-playlists" className="text-title-3 text-text">
              From other creators
            </h2>
            <span className="text-meta tabular-nums text-text-2">{others.length}</span>
          </div>
          {others.length === 0 ? (
            <p className="mt-3 text-body-sm text-text-2">No public playlists from other people yet.</p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
              {others.map((playlist) => (
                <PlaylistCard key={playlist.id} playlist={playlist} showOwner />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
