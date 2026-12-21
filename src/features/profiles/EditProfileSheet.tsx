import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { actions } from '../../store/appStore'
import type { User } from '../../types/models'

interface EditProfileSheetProps {
  open: boolean
  onClose: () => void
  user: User
}

/** Edit the signed-in user's name, bio and link. Saved to the local store. */
export function EditProfileSheet({ open, onClose, user }: EditProfileSheetProps) {
  const [name, setName] = useState(user.name)
  const [bio, setBio] = useState(user.bio)
  const [link, setLink] = useState(user.link ?? '')

  useEffect(() => {
    if (!open) return
    setName(user.name)
    setBio(user.bio)
    setLink(user.link ?? '')
  }, [open, user.name, user.bio, user.link])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    actions.updateProfile({ name, bio, link })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Edit profile"
      description="Changes show on your profile on this device."
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-profile-form">
            Save
          </Button>
        </div>
      }
    >
      <form id="edit-profile-form" onSubmit={submit} className="flex flex-col gap-4 pt-1">
        <Input
          label="Display name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          required
          autoComplete="name"
        />
        <div className="flex w-full flex-col gap-1.5">
          <label htmlFor="edit-profile-bio" className="text-meta font-medium text-text">
            Bio
          </label>
          <textarea
            id="edit-profile-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            maxLength={150}
            rows={3}
            className="w-full resize-none rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 hover:border-line-strong focus:border-accent focus:bg-surface"
          />
          <p className="text-right text-meta tabular-nums text-text-3">{bio.length}/150</p>
        </div>
        <Input
          label="Link"
          type="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://"
          maxLength={200}
          autoComplete="url"
        />
      </form>
    </Sheet>
  )
}
