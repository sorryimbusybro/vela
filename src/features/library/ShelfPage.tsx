import { ArrowRightLeft, Bookmark, Check, History, Pencil, Play, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Chip, ChipLink, ChipRow } from '../../components/ui/Chip'
import { Input } from '../../components/ui/Input'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount } from '../../lib/format'
import { isMediaMissing } from '../../lib/mediaState'
import { actions, useAppState } from '../../store/appStore'
import { getSavedContent, getShelfContent, getShelfCounts, getViewCount } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'

type ShelfSheet = 'new' | 'rename' | 'delete' | 'move'

const TOOL_BUTTON =
  'inline-flex h-8 items-center gap-1.5 rounded-sm px-2 text-meta font-medium text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text'

/**
 * One Shelf: /shelf shows every saved item, /shelf/:id shows one shelf.
 * Grid: 3 columns on phone, 5 on desktop, square cells, 2px gaps.
 */
export function ShelfPage() {
  usePageTitle('Your library')
  const { id } = useParams()
  const state = useAppState()
  const navigate = useNavigate()
  const toast = useToast()

  const requestedId = id ?? null
  const activeShelf = requestedId ? (state.collections.find((collection) => collection.id === requestedId) ?? null) : null
  const missingShelf = requestedId !== null && activeShelf === null
  const activeId = activeShelf?.id ?? null

  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)
  const [sheet, setSheet] = useState<ShelfSheet | null>(null)
  const [sheetName, setSheetName] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const pressTimer = useRef<number | null>(null)
  const longPressed = useRef(false)

  const counts = useMemo(() => getShelfCounts(state), [state])
  const items = useMemo(
    () => (activeId ? getShelfContent(state, activeId) : getSavedContent(state)),
    [state, activeId],
  )
  const shelfPreviews = useMemo(
    () =>
      state.collections.map((shelf) => ({
        shelf,
        cover: getShelfContent(state, shelf.id)[0]?.media[0],
      })),
    [state],
  )

  // A different shelf starts with a clean edit state.
  useEffect(() => {
    setEditing(false)
    setSelected([])
    setSheet(null)
    setConfirmDelete(false)
  }, [activeId])

  useEffect(
    () => () => {
      if (pressTimer.current) window.clearTimeout(pressTimer.current)
    },
    [],
  )

  const closePost = useCallback(() => setOpenPost(null), [])
  const closeSheet = useCallback(() => {
    setSheet(null)
    setConfirmDelete(false)
    setSheetName('')
  }, [])

  const toggleEdit = () => {
    setEditing((current) => !current)
    setSelected([])
  }

  const openItem = (item: ContentItem) => {
    if (longPressed.current) {
      longPressed.current = false
      return
    }
    if (editing) {
      setSelected((current) => (current.includes(item.id) ? current.filter((entry) => entry !== item.id) : [...current, item.id]))
      return
    }
    if (item.kind === 'video') navigate(`/watch/${item.id}`)
    else if (item.kind === 'short') navigate(`/shorts/${item.id}`)
    else setOpenPost(item)
  }

  const startPress = (itemId: string) => {
    if (editing) return
    longPressed.current = false
    if (pressTimer.current) window.clearTimeout(pressTimer.current)
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true
      setEditing(true)
      setSelected([itemId])
    }, 450)
  }

  const endPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current)
    pressTimer.current = null
  }

  const removeSelected = () => {
    if (selected.length === 0) return
    actions.removeSaves(selected, activeId)
    const count = selected.length
    setSelected([])
    toast.show(
      activeId ? `Removed ${count} from ${activeShelf?.name ?? 'this shelf'}` : `Removed ${count} from your library`,
      { tone: 'success' },
    )
  }

  const moveSelectedTo = (targetId: string, targetName: string) => {
    if (selected.length === 0) return
    const count = selected.length
    actions.moveSaves(selected, targetId, activeId)
    setSelected([])
    setEditing(false)
    closeSheet()
    toast.show(`Moved ${count} to ${targetName}`, { tone: 'success' })
  }

  const createShelf = () => {
    const clean = sheetName.trim()
    if (!clean) return
    const newId = actions.createCollection(clean)
    closeSheet()
    toast.show(`Shelf “${clean}” created`, { tone: 'success' })
    navigate(`/shelf/${newId}`)
  }

  const renameShelf = () => {
    const clean = sheetName.trim()
    if (!activeShelf || !clean) return
    actions.renameCollection(activeShelf.id, clean)
    closeSheet()
    toast.show('Shelf renamed', { tone: 'success' })
  }

  const deleteShelf = () => {
    if (!activeShelf) return
    const name = activeShelf.name
    actions.deleteCollection(activeShelf.id)
    closeSheet()
    toast.show(`Deleted “${name}”`, { tone: 'success' })
    navigate('/shelf')
  }

  const moveTargets = state.collections.filter((collection) => collection.id !== activeId)
  const shelfName = activeShelf?.name ?? ''

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-6">
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="flex h-14 items-center gap-1 px-4 md:px-6 xl:px-8">
          <h1 className="min-w-0 flex-1 truncate text-[20px] font-semibold leading-6 tracking-[-0.01em] text-text">Your library</h1>
          <Link
            to="/activity"
            aria-label="Your activity"
            title="Your activity"
            className="inline-flex size-10 items-center justify-center rounded-full text-text-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-text"
          >
            <History size={22} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={toggleEdit}
            aria-pressed={editing}
            className="inline-flex h-10 min-w-[52px] items-center justify-center rounded-sm px-2 text-body-sm font-semibold text-accent transition-colors duration-[120ms] ease-out hover:bg-surface-2"
          >
            {editing ? 'Done' : 'Edit'}
          </button>
        </div>
      </header>

      {missingShelf ? (
        <p className="px-4 py-14 text-center text-body-sm text-text-2">
          This shelf is not here. <Link to="/shelf" className="font-semibold text-accent hover:underline">See all saved items</Link>
        </p>
      ) : (
        <>
          <ChipRow label="Shelves" className="-mx-0 pt-3">
            <ChipLink to="/shelf" selected={activeId === null}>
              All
            </ChipLink>
            {state.collections.map((collection) => (
              <ChipLink key={collection.id} to={`/shelf/${collection.id}`} selected={activeId === collection.id}>
                {collection.name}
              </ChipLink>
            ))}
            <Chip
              onClick={() => {
                setSheetName('')
                setSheet('new')
              }}
            >
              New shelf
            </Chip>
          </ChipRow>

          {activeId ? (
            <div className="flex items-center gap-1 px-4 pt-1 md:px-6 xl:px-8">
              <button
                type="button"
                onClick={() => {
                  setSheetName(shelfName)
                  setSheet('rename')
                }}
                className={TOOL_BUTTON}
              >
                <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
                Rename shelf
              </button>
              {activeShelf && !activeShelf.isSystem ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false)
                    setSheet('delete')
                  }}
                  className={TOOL_BUTTON}
                >
                  <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                  Delete shelf
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="no-scrollbar flex gap-3 overflow-x-auto px-4 pt-3 md:px-6 xl:px-8">
            {state.collections.map((collection) => {
              const preview = shelfPreviews.find((entry) => entry.shelf.id === collection.id)
              const cover = preview?.cover
              const count = counts[collection.id] ?? 0
              const isActive = activeId === collection.id
              return (
                <Link
                  key={collection.id}
                  to={`/shelf/${collection.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  className="group w-[132px] shrink-0 md:w-[172px]"
                >
                  <div
                    className={cn(
                      'aspect-[4/3] overflow-hidden rounded-md border bg-surface-2 transition-colors duration-[120ms] ease-out',
                      isActive ? 'border-text' : 'border-line group-hover:border-line-strong',
                    )}
                  >
                    {cover ? (
                      <img src={cover.posterUrl ?? cover.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-text-3" aria-hidden="true">
                        <Bookmark size={22} strokeWidth={1.75} />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-body-sm font-semibold text-text">{collection.name}</p>
                  <p className="text-meta text-text-2">
                    {count} {count === 1 ? 'item' : 'items'}
                  </p>
                </Link>
              )
            })}
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-14 text-center text-body-sm text-text-2 md:px-6 xl:px-8">
              {activeId ? 'Nothing in this shelf yet.' : 'Nothing saved yet.'}{' '}
              <Link to="/" className="font-semibold text-accent hover:underline">
                Browse the feed
              </Link>
            </p>
          ) : (
            <ul className="mt-4 grid grid-cols-3 gap-[2px] md:grid-cols-5">
              {items.map((item) => {
                const media = item.media[0]
                if (!media) return null
                const poster = media.posterUrl ?? media.url
                const isVideo = item.kind === 'video' || item.kind === 'short'
                const isSelected = selected.includes(item.id)
                const label =
                  item.kind === 'video'
                    ? `Video: ${item.title ?? item.caption}`
                    : item.kind === 'short'
                      ? `Short: ${item.caption}`
                      : `Post: ${item.caption}`
                return (
                  <li key={item.id} className="relative aspect-square overflow-hidden bg-surface-2">
                    <button
                      type="button"
                      aria-label={editing ? `${isSelected ? 'Unselect' : 'Select'} ${label}` : `Open ${label}`}
                      aria-pressed={editing ? isSelected : undefined}
                      onClick={() => openItem(item)}
                      onPointerDown={(event) => {
                        if (event.pointerType === 'mouse' && event.button !== 0) return
                        startPress(item.id)
                      }}
                      onPointerUp={endPress}
                      onPointerCancel={endPress}
                      onPointerLeave={endPress}
                      onContextMenu={(event) => event.preventDefault()}
                      className={cn(
                        'block size-full select-none text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                        isSelected && 'outline-2 -outline-offset-2 outline-accent',
                      )}
                    >
                      {isMediaMissing(media) ? (
                        <MissingMedia type={media.type} compact />
                      ) : (
                        <img src={poster} alt={media.alt} loading="lazy" decoding="async" draggable={false} className="size-full object-cover" />
                      )}
                      {isVideo ? (
                        <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
                          <Play size={12} fill="currentColor" aria-hidden="true" />
                          {formatCount(getViewCount(state, item.id))}
                        </span>
                      ) : null}
                      {editing ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            'absolute right-1 top-1 grid size-5 place-items-center rounded-full border',
                            isSelected ? 'border-accent-fill bg-accent-fill text-on-accent' : 'border-on-accent/80 bg-scrim-strong/55 text-transparent',
                          )}
                        >
                          <Check size={13} strokeWidth={2.5} />
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {editing ? (
            <div className="sticky bottom-[calc(56px+env(safe-area-inset-bottom))] z-20 mt-4 px-4 md:bottom-4 md:px-6 xl:px-8">
              <div className="flex items-center gap-2 rounded-md border border-line bg-surface p-2">
                <span className="min-w-0 flex-1 px-1 text-meta tabular-nums text-text-2" aria-live="polite">
                  {selected.length} selected
                </span>
                <Button
                  variant="secondary"
                  size="md"
                  disabled={selected.length === 0 || moveTargets.length === 0}
                  onClick={() => setSheet('move')}
                  icon={<ArrowRightLeft size={16} strokeWidth={1.75} aria-hidden="true" />}
                  className="h-9 px-3 text-body-sm"
                >
                  Move
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  disabled={selected.length === 0}
                  onClick={removeSelected}
                  icon={<Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />}
                  className="h-9 px-3 text-body-sm"
                >
                  Remove
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <Sheet open={openPost !== null} onClose={closePost} className="md:max-w-[520px]">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>

      <Sheet
        open={sheet === 'new'}
        onClose={closeSheet}
        title="New shelf"
        footer={
          <Button className="w-full" disabled={!sheetName.trim()} onClick={createShelf}>
            Create shelf
          </Button>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            createShelf()
          }}
        >
          <Input
            label="Shelf name"
            value={sheetName}
            onChange={(event) => setSheetName(event.target.value)}
            maxLength={24}
            placeholder="e.g. Weekend watch"
            hint="You can rename or delete custom shelves later."
          />
        </form>
      </Sheet>

      <Sheet
        open={sheet === 'rename' && !!activeShelf}
        onClose={closeSheet}
        title="Rename shelf"
        footer={
          <Button className="w-full" disabled={!sheetName.trim()} onClick={renameShelf}>
            Save name
          </Button>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault()
            renameShelf()
          }}
        >
          <Input
            label="Shelf name"
            value={sheetName}
            onChange={(event) => setSheetName(event.target.value)}
            maxLength={24}
            autoFocus
          />
        </form>
      </Sheet>

      <Sheet open={sheet === 'delete' && !!activeShelf} onClose={closeSheet} title={activeShelf ? `Delete “${activeShelf.name}”?` : 'Delete shelf'}>
        <p className="pb-3 text-body-sm text-text-2">The shelf goes away. Items on it stay saved under your other shelves.</p>
        {confirmDelete ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={deleteShelf}
              className="flex h-11 w-full items-center justify-center rounded-md bg-danger px-4 text-body-strong font-semibold text-on-accent transition-[filter] duration-[120ms] hover:brightness-95"
            >
              Yes, delete “{shelfName}”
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
            Delete shelf
          </button>
        )}
      </Sheet>

      <Sheet open={sheet === 'move'} onClose={closeSheet} title="Move to shelf" description={`${selected.length} selected`}>
        <ul className="flex flex-col">
          {moveTargets.map((collection) => (
            <li key={collection.id}>
              <button
                type="button"
                onClick={() => moveSelectedTo(collection.id, collection.name)}
                className="flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
              >
                <span className="min-w-0 flex-1 truncate">{collection.name}</span>
                <span className="text-meta tabular-nums text-text-2">{counts[collection.id] ?? 0}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}
