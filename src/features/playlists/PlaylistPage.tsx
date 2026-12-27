import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  GripVertical,
  ListVideo,
  MoreHorizontal,
  Pencil,
  Play,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount, formatDate, formatDuration, relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import {
  getPlaylistById,
  getPlaylistItems,
  getSessionUser,
  getUser,
  getViewCount,
  isFollowing,
} from '../../store/selectors'
import type { ContentItem } from '../../types/models'

const ROW_ACTION =
  'flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]'

/** /playlists/:id: cover from the first item, Play all, ordered list, owner edit controls. */
export function PlaylistPage() {
  const { id = '' } = useParams()
  const state = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const playlist = getPlaylistById(state, id)
  const me = getSessionUser(state)
  const items = useMemo(() => (playlist ? getPlaylistItems(state, playlist) : []), [state, playlist])
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [title, setTitle] = useState(playlist?.title ?? '')
  const [description, setDescription] = useState(playlist?.description ?? '')
  const [menuItem, setMenuItem] = useState<ContentItem | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)
  usePageTitle(playlist?.title ?? 'Playlist')

  const closeEdit = useCallback(() => setEditOpen(false), [])
  const closeDelete = useCallback(() => {
    setDeleteOpen(false)
    setConfirmDelete(false)
  }, [])
  const closeMenu = useCallback(() => setMenuItem(null), [])

  if (!playlist) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-6 md:px-6">
        <EmptyState
          icon={ListVideo}
          title="This playlist is not here"
          help="The link may be old, or the playlist was deleted."
          action={
            <ButtonLink to="/playlists" variant="secondary" size="sm">
              See playlists
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const owner = getUser(state, playlist.ownerId)
  const isOwner = playlist.ownerId === me.id
  const saved = state.savedPlaylists.includes(playlist.id)
  const canSee = playlist.visibility === 'public' || isOwner || (playlist.visibility === 'followers' && isFollowing(state, playlist.ownerId))

  if (!canSee) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-6 md:px-6">
        <EmptyState
          icon={ListVideo}
          title="This playlist is private"
          help={owner ? `@${owner.handle} limits this playlist to people who follow them.` : 'This playlist is not public.'}
          action={
            <ButtonLink to="/playlists" variant="secondary" size="sm">
              See playlists
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const cover = items[0]?.media[0]
  const firstVideo = items.find((item) => item.kind === 'video')
  const visibilityLabel = playlist.visibility === 'followers' ? 'Followers' : playlist.visibility === 'private' ? 'Only me' : 'Everyone'

  const openEdit = () => {
    setTitle(playlist.title)
    setDescription(playlist.description)
    setEditOpen(true)
  }

  const saveEdit = () => {
    const clean = title.trim()
    if (!clean) return
    actions.updatePlaylist(playlist.id, { title: clean.slice(0, 60), description: description.trim().slice(0, 160) })
    setEditOpen(false)
    toast.show('Playlist updated', { tone: 'success' })
  }

  const removePlaylist = () => {
    const name = playlist.title
    actions.deletePlaylist(playlist.id)
    setDeleteOpen(false)
    setConfirmDelete(false)
    toast.show(`Deleted “${name}”`, { tone: 'success' })
    navigate('/playlists')
  }

  const playAll = () => {
    if (items.length === 0) return
    if (firstVideo) navigate(`/watch/${firstVideo.id}?list=${playlist.id}`)
    else navigate(`/shorts/${items[0].id}`)
  }

  const itemHref = (item: ContentItem) => (item.kind === 'video' ? `/watch/${item.id}?list=${playlist.id}` : `/shorts/${item.id}`)

  const move = (contentId: string, direction: -1 | 1) => {
    const order = playlist.itemIds.slice()
    const from = order.indexOf(contentId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= order.length) return
    ;[order[from], order[to]] = [order[to], order[from]]
    actions.reorderPlaylist(playlist.id, order)
  }

  const removeItem = (contentId: string) => {
    actions.removeFromPlaylist(playlist.id, contentId)
    setMenuItem(null)
    toast.show('Removed from playlist', { tone: 'success' })
  }

  const dropOn = (targetId: string) => {
    setOverId(null)
    if (!dragId || dragId === targetId) {
      setDragId(null)
      return
    }
    const order = playlist.itemIds.filter((entry) => entry !== dragId)
    const at = order.indexOf(targetId)
    order.splice(at < 0 ? order.length : at, 0, dragId)
    actions.reorderPlaylist(playlist.id, order)
    setDragId(null)
  }

  const toggleSave = () => {
    const next = actions.toggleSavedPlaylist(playlist.id)
    toast.show(next ? 'Playlist saved to your library' : 'Removed from saved playlists', { tone: 'success' })
  }

  const menuIndex = menuItem ? playlist.itemIds.indexOf(menuItem.id) : -1

  return (
    <div className="mx-auto w-full max-w-[1080px] pb-10 md:px-6 md:py-6 xl:px-8">
      <div className="grid gap-6 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-8">
        <div className="min-w-0">
          <div className="relative aspect-video overflow-hidden bg-surface-2 md:rounded-md">
            {cover ? (
              <img src={cover.posterUrl ?? cover.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            ) : (
              <span className="grid size-full place-items-center text-text-3" aria-hidden="true">
                <ListVideo size={30} strokeWidth={1.75} />
              </span>
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-scrim-strong/70 via-transparent to-transparent" aria-hidden="true" />
            <span className="pointer-events-none absolute bottom-2 left-2 rounded-xs bg-scrim-strong/85 px-2 py-0.5 text-meta font-medium text-on-accent">
              {items.length} {items.length === 1 ? 'video' : 'videos'}
            </span>
          </div>

          <div className="px-4 pt-4 md:px-0">
            <h1 className="text-title-2 text-text md:text-title-1">{playlist.title}</h1>
            {playlist.description ? <p className="mt-1.5 whitespace-pre-line text-body-sm text-text-2">{playlist.description}</p> : null}

            {owner ? (
              <Link to={`/u/${owner.handle}`} className="mt-3 inline-flex min-w-0 items-center gap-2.5 rounded-full">
                <Avatar name={owner.name} src={owner.avatarUrl} size={36} alt="" />
                <span className="min-w-0">
                  <span className="block truncate text-body-sm font-semibold text-text hover:underline">{owner.name}</span>
                  <span className="block truncate text-meta text-text-2">@{owner.handle}</span>
                </span>
              </Link>
            ) : null}

            <p className="mt-3 text-meta text-text-2">
              Updated {formatDate(playlist.updatedAt)}
              {isOwner ? ` · ${visibilityLabel}` : ''}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button onClick={playAll} disabled={items.length === 0} icon={<Play size={16} fill="currentColor" aria-hidden="true" />}>
                Play all
              </Button>
              {isOwner ? (
                <Button variant="secondary" onClick={openEdit} icon={<Pencil size={16} strokeWidth={1.75} aria-hidden="true" />}>
                  Edit
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  aria-pressed={saved}
                  onClick={toggleSave}
                  icon={<Bookmark size={16} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />}
                >
                  {saved ? 'Saved' : 'Save'}
                </Button>
              )}
              {isOwner ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setConfirmDelete(false)
                    setDeleteOpen(true)
                  }}
                  icon={<Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />}
                  aria-label="Delete playlist"
                >
                  Delete
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          {items.length === 0 ? (
            <EmptyState
              icon={ListVideo}
              title="This playlist is empty"
              help={
                isOwner
                  ? 'Add videos from a video card menu or from the watch page.'
                  : 'The owner has not added any videos yet.'
              }
              action={
                isOwner ? (
                  <ButtonLink to="/?tab=videos" variant="secondary" size="sm">
                    Find videos
                  </ButtonLink>
                ) : (
                  <ButtonLink to="/playlists" variant="secondary" size="sm">
                    See other playlists
                  </ButtonLink>
                )
              }
              className="md:py-16"
            />
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 pb-2 pt-1 md:px-0">
                <h2 className="text-title-3 text-text">Videos</h2>
                <span className="text-meta text-text-2">{isOwner ? 'Drag or use the menu to reorder' : `${items.length} in order`}</span>
              </div>
              <ol className="flex flex-col">
                {items.map((item, index) => {
                  const media = item.media[0]
                  const author = getUser(state, item.authorId)
                  if (!media || !author) return null
                  const titleText = item.title ?? item.caption
                  const isOver = overId === item.id && dragId !== item.id
                  return (
                    <li
                      key={item.id}
                      onDragOver={
                        isOwner
                          ? (event) => {
                              event.preventDefault()
                              if (overId !== item.id) setOverId(item.id)
                            }
                          : undefined
                      }
                      onDrop={
                        isOwner
                          ? (event) => {
                              event.preventDefault()
                              dropOn(item.id)
                            }
                          : undefined
                      }
                      className={cn(
                        'relative flex items-center gap-2.5 border-b border-line px-4 py-3 transition-colors duration-[120ms] md:gap-3 md:px-0',
                        isOwner && 'md:cursor-grab',
                        isOver && 'bg-accent-soft md:before:absolute md:before:inset-x-0 md:before:top-0 md:before:h-0.5 md:before:bg-accent',
                        dragId === item.id && 'opacity-50',
                      )}
                      draggable={isOwner}
                      onDragStart={
                        isOwner
                          ? (event) => {
                              setDragId(item.id)
                              event.dataTransfer.effectAllowed = 'move'
                              event.dataTransfer.setData('text/plain', item.id)
                            }
                          : undefined
                      }
                      onDragEnd={isOwner ? () => { setDragId(null); setOverId(null) } : undefined}
                    >
                      <span className="w-5 shrink-0 text-right text-meta tabular-nums text-text-2" aria-hidden="true">
                        {index + 1}
                      </span>
                      {isOwner ? (
                        <span aria-hidden="true" className="hidden shrink-0 text-text-3 md:inline-flex">
                          <GripVertical size={16} strokeWidth={1.75} />
                        </span>
                      ) : null}
                      <Link
                        to={itemHref(item)}
                        aria-label={`${item.kind === 'video' ? 'Play' : 'Open short'}: ${titleText}`}
                        className="relative block aspect-video w-[116px] shrink-0 overflow-hidden rounded-md bg-surface-2 md:w-[148px]"
                      >
                        <img
                          src={media.posterUrl ?? media.url}
                          alt={media.alt}
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover"
                        />
                        {item.durationSec ? (
                          <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
                            {formatDuration(item.durationSec)}
                          </span>
                        ) : null}
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong/80 text-on-accent"
                        >
                          <Play size={16} fill="currentColor" />
                        </span>
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link to={itemHref(item)} className="line-clamp-2 text-body-sm font-semibold text-text hover:underline">
                          {titleText}
                        </Link>
                        <p className="mt-0.5 truncate text-meta text-text-2">
                          {author.name} · {item.kind === 'video' ? 'Video' : 'Short'}
                        </p>
                        <p className="truncate text-meta text-text-2">
                          {formatCount(getViewCount(state, item.id))} views · {relativeTime(item.createdAt)}
                        </p>
                      </div>
                      {isOwner ? (
                        <IconButton
                          label={`Options for ${titleText}`}
                          size="sm"
                          onClick={() => setMenuItem(item)}
                          className="shrink-0 text-text-2"
                        >
                          <MoreHorizontal size={20} strokeWidth={1.75} aria-hidden="true" />
                        </IconButton>
                      ) : null}
                    </li>
                  )
                })}
              </ol>
              <p className="px-4 pt-3 text-meta text-text-2 md:px-0">
                {items.length} {items.length === 1 ? 'video' : 'videos'} in this playlist.
              </p>
            </>
          )}
        </div>
      </div>

      <Sheet
        open={editOpen}
        onClose={closeEdit}
        title="Edit playlist"
        footer={
          <Button className="w-full" disabled={!title.trim()} onClick={saveEdit}>
            Save changes
          </Button>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            saveEdit()
          }}
          className="flex flex-col gap-3 pb-1"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-text">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={60}
              autoFocus
              className="h-11 w-full rounded-md border border-line bg-surface-2 px-3.5 text-body text-text placeholder:text-text-3"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-text">Description</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={160}
              rows={3}
              className="min-h-[88px] w-full resize-y rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text placeholder:text-text-3"
            />
          </label>
          <p className="text-meta text-text-2">The playlist order and videos stay as they are.</p>
        </form>
      </Sheet>

      <Sheet open={deleteOpen} onClose={closeDelete} title={`Delete “${playlist.title}”?`}>
        <p className="pb-3 text-body-sm text-text-2">
          The playlist goes away. The videos stay on Vela, and any shelves holding them stay as they are.
        </p>
        {confirmDelete ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={removePlaylist}
              className="flex h-11 w-full items-center justify-center rounded-md bg-danger px-4 text-body-strong font-semibold text-on-accent transition-[filter] duration-[120ms] hover:brightness-95"
            >
              Yes, delete “{playlist.title}”
            </button>
            <Button variant="outline" className="w-full" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-md border border-line bg-surface px-4 text-body-strong font-semibold text-danger transition-colors duration-[120ms] hover:bg-surface-2"
          >
            <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
            Delete playlist
          </button>
        )}
      </Sheet>

      <Sheet open={menuItem !== null} onClose={closeMenu} title="Playlist item" description={menuItem?.title ?? menuItem?.caption.slice(0, 60)}>
        {menuItem ? (
          <div className="flex flex-col pb-1">
            <button type="button" className={ROW_ACTION} disabled={menuIndex <= 0} onClick={() => { move(menuItem.id, -1); setMenuItem(null) }}>
              <ArrowUp size={18} strokeWidth={1.75} aria-hidden="true" />
              Move up
            </button>
            <button
              type="button"
              className={ROW_ACTION}
              disabled={menuIndex < 0 || menuIndex >= playlist.itemIds.length - 1}
              onClick={() => { move(menuItem.id, 1); setMenuItem(null) }}
            >
              <ArrowDown size={18} strokeWidth={1.75} aria-hidden="true" />
              Move down
            </button>
            <button type="button" className={cn(ROW_ACTION, 'text-danger')} onClick={() => removeItem(menuItem.id)}>
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
              Remove from playlist
            </button>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}
