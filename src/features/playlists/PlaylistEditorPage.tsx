import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Chip } from '../../components/ui/Chip'
import { Input } from '../../components/ui/Input'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { actions, useAppState } from '../../store/appStore'
import type { Visibility } from '../../types/models'

const VISIBILITY: Array<{ value: Visibility; label: string; hint: string }> = [
  { value: 'public', label: 'Everyone', hint: 'Anyone can find and open this playlist.' },
  { value: 'followers', label: 'Followers', hint: 'Only people who follow you can see it.' },
  { value: 'private', label: 'Only me', hint: 'Just you. It stays out of your public lists.' },
]

/** Create a playlist at /create/playlist, or rename and edit one at /create/playlist?id=pl_... */
export function PlaylistEditorPage() {
  const [params] = useSearchParams()
  const editId = params.get('id')
  const state = useAppState()
  const navigate = useNavigate()
  const toast = useToast()
  const existing = useMemo(
    () => (editId ? state.playlists.find((playlist) => playlist.id === editId) : undefined),
    [editId, state.playlists],
  )
  const [title, setTitle] = useState(existing?.title ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [visibility, setVisibility] = useState<Visibility>(existing?.visibility ?? 'public')
  const [error, setError] = useState<string | null>(null)
  usePageTitle(existing ? 'Edit playlist' : 'New playlist')

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/playlists')
  }

  if (editId && !existing) {
    return (
      <div className="mx-auto w-full max-w-[600px] px-4 py-10 text-center">
        <p className="text-body-sm text-text-2">This playlist is not here. You can only edit playlists you made on this device.</p>
        <Button variant="secondary" className="mt-4" onClick={() => navigate('/playlists')}>
          See playlists
        </Button>
      </div>
    )
  }

  const save = () => {
    const clean = title.trim()
    if (!clean) {
      setError('Add a title first.')
      return
    }
    setError(null)
    if (existing) {
      actions.updatePlaylist(existing.id, { title: clean.slice(0, 60), description: description.trim().slice(0, 160), visibility })
      toast.show('Playlist updated', { tone: 'success' })
      navigate(`/playlists/${existing.id}`)
      return
    }
    const id = actions.createPlaylist({ title: clean.slice(0, 60), description: description.trim().slice(0, 160), visibility })
    toast.show('Playlist created', { tone: 'success' })
    navigate(`/playlists/${id}`, { replace: true })
  }

  const hint = VISIBILITY.find((entry) => entry.value === visibility)?.hint ?? ''

  return (
    <div className="mx-auto w-full max-w-[600px] px-4 pb-28 pt-4 md:px-6 md:pb-10">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={60}
          placeholder="e.g. Weekend watches"
          required
          autoFocus
          hint="Up to 60 characters."
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="playlist-description" className="text-body-sm font-medium text-text">
            Description
          </label>
          <textarea
            id="playlist-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={160}
            rows={3}
            placeholder="What is this playlist about?"
            className="min-h-[92px] w-full resize-y rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text placeholder:text-text-3"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-meta text-text-2">Optional.</span>
            <span className="text-meta tabular-nums text-text-2">{description.length}/160</span>
          </div>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-body-sm font-medium text-text">Who can see it</legend>
          <div className="flex flex-wrap gap-1.5">
            {VISIBILITY.map((entry) => (
              <Chip key={entry.value} selected={visibility === entry.value} onClick={() => setVisibility(entry.value)}>
                {entry.label}
              </Chip>
            ))}
          </div>
          <p className="text-meta text-text-2">{hint}</p>
        </fieldset>

        {error ? (
          <p role="alert" className="text-meta text-danger">
            {error}
          </p>
        ) : null}

        <div className="mt-2 flex items-center gap-2 md:mt-1">
          <Button type="submit" disabled={!title.trim()}>
            {existing ? 'Save changes' : 'Create playlist'}
          </Button>
          <Button type="button" variant="secondary" onClick={goBack}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )
}
