import { Check, CircleAlert, ImageUp, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { actions, useAppState } from '../../store/appStore'
import { getSessionUser } from '../../store/selectors'
import { SettingsCard } from './controls'

const HANDLE_PATTERN = /^[a-z0-9._]{3,24}$/
const AVATAR_SIZE = 256

/** Center-crop any image to a square JPEG data URL so the avatar is stored on this device. */
function cropToSquare(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the file'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('Could not read the image'))
      image.onload = () => {
        const side = Math.min(image.naturalWidth, image.naturalHeight)
        if (!side) {
          reject(new Error('Empty image'))
          return
        }
        const canvas = document.createElement('canvas')
        canvas.width = AVATAR_SIZE
        canvas.height = AVATAR_SIZE
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('No canvas'))
          return
        }
        const sx = (image.naturalWidth - side) / 2
        const sy = (image.naturalHeight - side) / 2
        context.drawImage(image, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE)
        resolve(canvas.toDataURL('image/jpeg', 0.86))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

/**
 * Account settings: avatar upload with square crop preview, display name, handle with @ prefix and
 * a taken / allowed check, bio counter and link. Save writes to the local profile override.
 */
export function AccountSection() {
  const state = useAppState()
  const toast = useToast()
  const me = getSessionUser(state)
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(me.name)
  const [handle, setHandle] = useState(me.handle)
  const [bio, setBio] = useState(me.bio)
  const [link, setLink] = useState(me.link ?? '')
  const [avatar, setAvatar] = useState<string | null>(state.profileEdits?.avatarUrl ?? null)

  // Keep fields in step with the store after Save or a demo reset, without clobbering typing.
  useEffect(() => {
    setName(me.name)
    setHandle(me.handle)
    setBio(me.bio)
    setLink(me.link ?? '')
    setAvatar(state.profileEdits?.avatarUrl ?? null)
  }, [me.name, me.handle, me.bio, me.link, state.profileEdits?.avatarUrl])

  const normalized = handle.trim().replace(/^@/, '').toLowerCase()
  const handleError = !normalized
    ? 'Choose a handle.'
    : !HANDLE_PATTERN.test(normalized)
      ? 'Use 3 to 24 characters: lowercase letters, numbers, dots or underscores.'
      : repository.getUsers().some((user) => user.id !== me.id && user.handle.toLowerCase() === normalized)
        ? 'That handle is taken.'
        : null
  const canSave = !handleError && name.trim().length > 0

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.type && !file.type.startsWith('image/')) {
      toast.show('Choose an image file', { tone: 'error' })
      return
    }
    cropToSquare(file)
      .then((url) => setAvatar(url))
      .catch(() => toast.show('Could not read that image', { tone: 'error' }))
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    actions.updateProfile({
      name: name.trim(),
      handle: normalized,
      bio,
      link: link.trim() ? link.trim() : null,
      avatarUrl: avatar,
    })
    toast.show('Profile saved', { tone: 'success' })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <SettingsCard>
        <div className="flex flex-wrap items-center gap-4 px-4 py-4">
          <span className="size-20 shrink-0 overflow-hidden rounded-md border border-line bg-surface-2">
            <img src={avatar ?? me.avatarUrl} alt="Avatar square crop preview" className="size-full object-cover" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-body text-text">Profile photo</p>
            <p className="mt-0.5 text-meta text-text-2">JPG or PNG. Cropped square, stored on this device.</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileRef.current?.click()}
                icon={<ImageUp size={15} strokeWidth={1.75} aria-hidden="true" />}
              >
                Upload photo
              </Button>
              {avatar ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setAvatar(null)}
                  icon={<Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />}
                >
                  Remove photo
                </Button>
              ) : null}
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label="Choose profile photo" onChange={onFile} />
            </div>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <Input
            label="Display name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            autoComplete="name"
          />
        </div>

        <div className="flex flex-col gap-1.5 px-4 py-3.5">
          <label htmlFor="account-handle" className="text-meta font-medium text-text">
            Handle
          </label>
          <div className="relative flex items-center">
            <span aria-hidden="true" className="pointer-events-none absolute left-3.5 text-body text-text-2">
              @
            </span>
            <input
              id="account-handle"
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              maxLength={25}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={handleError ? true : undefined}
              aria-describedby="account-handle-help"
              className="h-11 w-full rounded-md border border-line bg-surface-2 pl-8 pr-10 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-surface aria-[invalid=true]:border-danger"
            />
            <span aria-hidden="true" className="pointer-events-none absolute right-3.5 flex items-center">
              {handleError ? (
                <CircleAlert size={18} strokeWidth={1.75} className="text-danger" />
              ) : (
                <Check size={18} strokeWidth={2} className="text-success" />
              )}
            </span>
          </div>
          {handleError ? (
            <p id="account-handle-help" role="alert" className="text-meta text-danger">
              {handleError}
            </p>
          ) : (
            <p id="account-handle-help" className="text-meta text-text-2">
              @{normalized} is available. Letters, numbers, dots and underscores only.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5 px-4 py-3.5">
          <label htmlFor="account-bio" className="text-meta font-medium text-text">
            Bio
          </label>
          <textarea
            id="account-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value.slice(0, 150))}
            maxLength={150}
            rows={3}
            className="w-full resize-none rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-surface"
          />
          <p className="text-right text-meta tabular-nums text-text-3" aria-live="polite">
            {bio.length}/150
          </p>
        </div>

        <div className="px-4 py-3.5">
          <Input
            label="Link"
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://"
            maxLength={200}
            autoComplete="url"
          />
        </div>
      </SettingsCard>

      <div className="flex items-center justify-between gap-3">
        <p className="text-meta text-text-2">Shown on your profile and across the app.</p>
        <Button type="submit" disabled={!canSave}>
          Save
        </Button>
      </div>
    </form>
  )
}
