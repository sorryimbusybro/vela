import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { cn } from '../../lib/cn'
import { actions, useAppState } from '../../store/appStore'
import type { ContentItem } from '../../types/models'

interface AddToPlaylistSheetProps {
  item: ContentItem | null
  open: boolean
  onClose: () => void
}

/**
 * Lists your own playlists with a check on the ones holding this video or short.
 * Tap a row to add or remove it. A new playlist can be made and filled in one step.
 */
export function AddToPlaylistSheet({ item, open, onClose }: AddToPlaylistSheetProps) {
  const state = useAppState()
  const toast = useToast()
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')

  if (!item) return null
  const heading = item.title ?? item.caption.trim().split('\n')[0] ?? 'this video'
  const own = state.playlists.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  const toggle = (playlistId: string, playlistTitle: string) => {
    const target = own.find((playlist) => playlist.id === playlistId)
    const has = target?.itemIds.includes(item.id) ?? false
    if (has) actions.removeFromPlaylist(playlistId, item.id)
    else actions.addToPlaylist(playlistId, item.id)
    toast.show(has ? `Removed from ${playlistTitle}` : `Added to ${playlistTitle}`, { tone: 'success' })
  }

  const create = () => {
    const clean = title.trim()
    if (!clean) return
    actions.createPlaylist({ title: clean, itemIds: [item.id] })
    setTitle('')
    setCreating(false)
    toast.show(`Added to ${clean}`, { tone: 'success' })
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add to playlist" description={heading.slice(0, 80)}>
      {own.length === 0 && !creating ? (
        <p className="px-1 pb-2 text-body-sm text-text-2">No playlists yet. Make one below and this video goes in it.</p>
      ) : (
        <ul className="flex flex-col pb-1">
          {own.map((playlist) => {
            const on = playlist.itemIds.includes(item.id)
            return (
              <li key={playlist.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(playlist.id, playlist.title)}
                  className="flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                >
                  <span className="min-w-0 flex-1 truncate">{playlist.title}</span>
                  <span className="text-meta tabular-nums text-text-2">
                    {playlist.itemIds.length} {playlist.itemIds.length === 1 ? 'video' : 'videos'}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'grid size-5 shrink-0 place-items-center rounded-xs border',
                      on ? 'border-accent-fill bg-accent-fill text-on-accent' : 'border-line-strong bg-surface',
                    )}
                  >
                    {on ? <Check size={14} strokeWidth={2.5} /> : null}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {creating ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            create()
          }}
          className="mt-2 flex items-end gap-2 border-t border-line pt-3"
        >
          <Input
            label="New playlist name"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={60}
            placeholder="e.g. Weekend watches"
            wrapperClassName="min-w-0 flex-1"
          />
          <Button type="submit" disabled={!title.trim()}>
            Create
          </Button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="mt-1 flex h-12 w-full items-center gap-3 rounded-sm border-t border-line px-2 text-left text-body font-medium text-accent transition-colors duration-[120ms] ease-out hover:bg-surface-2"
        >
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
          New playlist
        </button>
      )}
    </Sheet>
  )
}
