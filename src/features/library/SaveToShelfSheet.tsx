import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { cn } from '../../lib/cn'
import { actions, useAppState } from '../../store/appStore'
import { getShelfCounts, isSavedIn } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

interface SaveToShelfSheetProps {
  item: ContentItem | null
  open: boolean
  onClose: () => void
}

/**
 * Small sheet that lists every shelf with a check on the shelves already holding the item.
 * Tapping a shelf puts the item in it or takes it out. A new shelf can be made here.
 */
export function SaveToShelfSheet({ item, open, onClose }: SaveToShelfSheetProps) {
  const state = useAppState()
  const toast = useToast()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')

  if (!item) return null
  const counts = getShelfCounts(state)
  const heading = item.title ?? (item.caption.trim().split('\n')[0] || 'this item')

  const toggle = (collectionId: string, shelfName: string) => {
    const next = !isSavedIn(state, item.id, collectionId)
    actions.setSaveIn(item.id, collectionId, next)
    toast.show(next ? `Saved to ${shelfName}` : `Removed from ${shelfName}`, { tone: 'success' })
  }

  const create = () => {
    const clean = name.trim()
    if (!clean) return
    const id = actions.createCollection(clean)
    actions.setSaveIn(item.id, id, true)
    setName('')
    setCreating(false)
    toast.show(`Saved to ${clean}`, { tone: 'success' })
  }

  return (
    <Sheet open={open} onClose={onClose} title="Save to shelf" description={heading.slice(0, 80)}>
      <ul className="flex flex-col pb-1">
        {state.collections.map((shelf) => {
          const on = isSavedIn(state, item.id, shelf.id)
          return (
            <li key={shelf.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(shelf.id, shelf.name)}
                className="flex h-12 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2"
              >
                <span className="min-w-0 flex-1 truncate">{shelf.name}</span>
                <span className="text-meta tabular-nums text-text-2">{counts[shelf.id] ?? 0}</span>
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

      {creating ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            create()
          }}
          className="mt-2 flex items-end gap-2 border-t border-line pt-3"
        >
          <Input
            label="New shelf name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={24}
            placeholder="e.g. Weekend watch"
            wrapperClassName="min-w-0 flex-1"
          />
          <Button type="submit" disabled={!name.trim()}>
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
          New shelf
        </button>
      )}
    </Sheet>
  )
}
