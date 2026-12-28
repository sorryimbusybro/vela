import { ArrowLeft, CalendarClock, ImageUp, MessageCircleQuestion, Plus, Trash2, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { makeMediaKey, putLocalFile } from '../../lib/localMedia'
import { actions, useAppState } from '../../store/appStore'
import { getSessionUser, getUser } from '../../store/selectors'
import type { ContentItem, StoryExtras, StorySticker } from '../../types/models'

const MAX_STORY_BYTES = 10 * 1024 * 1024

function newStickerId(): string {
  return `st_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

function localDateTimeValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * Story studio: a text story on burgundy or a photo, with a poll sticker, a countdown sticker,
 * a mention sticker and an "Add yours" prompt. Everything renders inside the existing story viewer.
 */
export function StoryStudio() {
  usePageTitle('New story')
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppState()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const promptFrom = params.get('prompt')
  const promptStory = promptFrom ? state.uploads.find((item) => item.id === promptFrom) : undefined
  const promptSticker = promptStory?.storyExtras?.stickers.find((entry): entry is Extract<StorySticker, { type: 'prompt' }> => entry.type === 'prompt')

  const [bg, setBg] = useState<'burgundy' | 'photo'>('burgundy')
  const [text, setText] = useState('')
  const [sticks, setSticks] = useState<StorySticker[]>(() =>
    promptSticker ? [{ id: newStickerId(), type: 'prompt', text: promptSticker.text }] : [],
  )
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [stickerMenu, setStickerMenu] = useState<null | 'poll' | 'countdown' | 'mention' | 'prompt'>(null)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollA, setPollA] = useState('')
  const [pollB, setPollB] = useState('')
  const [countdownLabel, setCountdownLabel] = useState('')
  const [countdownAt, setCountdownAt] = useState(() => localDateTimeValue(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)))
  const [mentionHandle, setMentionHandle] = useState('')
  const [promptText, setPromptText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )

  const onPhoto = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Pick a JPG, PNG or WebP photo for the background.')
      return
    }
    if (file.size > MAX_STORY_BYTES) {
      setError('The photo must be 10 MB or smaller.')
      return
    }
    setError(null)
    setPhoto({ file, url: URL.createObjectURL(file) })
    setBg('photo')
  }

  const addSticker = () => {
    if (stickerMenu === 'poll') {
      const clean = pollQuestion.trim()
      const a = pollA.trim()
      const b = pollB.trim()
      if (!clean || !a || !b) {
        setError('A poll needs a question and two answers.')
        return
      }
      setSticks((prev) => [...prev, { id: newStickerId(), type: 'poll', question: clean.slice(0, 60), options: [{ id: 'a', label: a.slice(0, 24) }, { id: 'b', label: b.slice(0, 24) }] }])
      setPollQuestion('')
      setPollA('')
      setPollB('')
      setStickerMenu(null)
    } else if (stickerMenu === 'countdown') {
      const clean = countdownLabel.trim()
      const when = new Date(countdownAt)
      if (!clean || Number.isNaN(when.getTime())) {
        setError('Give the countdown a label and a date.')
        return
      }
      if (when.getTime() <= Date.now()) {
        setError('Pick a time in the future for the countdown.')
        return
      }
      setSticks((prev) => [...prev, { id: newStickerId(), type: 'countdown', label: clean.slice(0, 40), endsAt: when.toISOString() }])
      setCountdownLabel('')
      setStickerMenu(null)
    } else if (stickerMenu === 'mention') {
      const handle = mentionHandle.trim().replace(/^@/, '').toLowerCase()
      if (!handle) {
        setError('Type the @handle to mention.')
        return
      }
      if (!getUser(state, `u_${handle}`) && !getUser(state, handle) && !state.follows.some((follow) => getUser(state, follow.targetId)?.handle === handle)) {
        setError('No one on Vela has that handle. Check the spelling.')
        return
      }
      setSticks((prev) => [...prev, { id: newStickerId(), type: 'mention', handle }])
      setMentionHandle('')
      setStickerMenu(null)
    } else if (stickerMenu === 'prompt') {
      const clean = promptText.trim()
      if (!clean) {
        setError('Write the "Add yours" prompt.')
        return
      }
      setSticks((prev) => [...prev, { id: newStickerId(), type: 'prompt', text: clean.slice(0, 70) }])
      setPromptText('')
      setStickerMenu(null)
    }
    setError(null)
  }

  const publish = async () => {
    if (busy) return
    if (!text.trim() && !photo) {
      setError('Add some text or a photo first.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const id = `up_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
      const media: ContentItem['media'] = []
      if (bg === 'photo' && photo) {
        const key = makeMediaKey('story')
        await putLocalFile(key, photo.file)
        media.push({
          id: `${id}_m0`,
          type: 'image',
          url: photo.url,
          width: 0,
          height: 0,
          alt: text.trim().slice(0, 100) || 'Story photo',
          storageKey: key,
        })
      }
      const extras: StoryExtras = {
        bg,
        text: text.trim(),
        stickers: sticks,
        promptOfStoryId: promptStory?.id ?? null,
      }
      const now = Date.now()
      const item: ContentItem = {
        id,
        kind: 'story',
        authorId: me.id,
        media,
        title: null,
        caption: '',
        hashtags: [],
        mood: [],
        durationSec: null,
        aspect: '9:16',
        topic: null,
        soundId: null,
        threadId: id,
        groupId: null,
        sourceItemId: null,
        visibility: 'public',
        createdAt: new Date(now).toISOString(),
        status: 'ready',
        expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
        storyExtras: extras,
      }
      actions.addUpload(item)
      if (promptStory) actions.addStoryPromptReply(promptStory.id, id)
      toast.show(promptStory ? 'Your take was added to the prompt' : 'Story added', { tone: 'success' })
      navigate('/')
    } catch {
      setError('Could not save this story. Check that this device allows local storage and try again.')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto grid h-14 w-full max-w-[760px] grid-cols-[44px_1fr_auto] items-center px-2 md:px-6">
          <button
            type="button"
            aria-label="Back"
            onClick={() => {
              const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
              if (idx > 0) navigate(-1)
              else navigate('/')
            }}
            className="inline-flex size-11 items-center justify-center rounded-full text-text hover:bg-surface-2"
          >
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 className="truncate text-center text-[16px] font-semibold leading-6 text-text">New story</h1>
          <button
            type="button"
            onClick={() => void publish()}
            disabled={busy}
            className="inline-flex h-11 min-w-[64px] items-center justify-center rounded-sm px-2 text-body-strong font-semibold text-accent hover:bg-surface-2 disabled:opacity-40"
          >
            {busy ? 'Adding…' : 'Add story'}
          </button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[980px] gap-5 px-4 pb-16 pt-4 md:grid-cols-[300px_minmax(0,1fr)] md:px-6">
        {/* Live preview in the story shape. */}
        <div className="mx-auto w-full max-w-[260px]">
          <div
            className={cn(
              'relative flex aspect-[9/16] w-full flex-col items-center justify-center overflow-hidden rounded-md border border-line',
              bg === 'burgundy' ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text',
            )}
          >
            {bg === 'photo' && photo ? (
              <>
                <img src={photo.url} alt="" className="absolute inset-0 size-full object-cover" draggable={false} />
                <span aria-hidden="true" className="absolute inset-0 bg-scrim-strong/35" />
              </>
            ) : null}
            {text.trim() ? (
              <p className={cn('relative z-10 max-w-[86%] whitespace-pre-wrap break-words text-center text-[22px] font-semibold leading-7', bg === 'photo' && 'text-on-accent')}>
                {text}
              </p>
            ) : (
              <p className={cn('relative z-10 px-6 text-center text-meta', bg === 'burgundy' ? 'text-on-accent/75' : 'text-on-accent/80')}>
                Your text shows here
              </p>
            )}
            {sticks.length > 0 ? (
              <div className="absolute inset-x-2 bottom-3 z-10 flex flex-col items-center gap-1.5">
                {sticks.map((sticker) => (
                  <span key={sticker.id} className="max-w-full truncate rounded-full bg-scrim-strong/80 px-3 py-1.5 text-[11px] font-semibold text-on-accent">
                    {sticker.type === 'poll'
                      ? `Poll: ${sticker.question}`
                      : sticker.type === 'countdown'
                        ? `Countdown: ${sticker.label}`
                        : sticker.type === 'mention'
                          ? `@${sticker.handle}`
                          : `Add yours: ${sticker.text}`}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {promptSticker ? (
            <div className="rounded-md border border-line bg-accent-soft px-3.5 py-3">
              <p className="text-meta font-semibold uppercase tracking-wide text-accent">Add yours</p>
              <p className="mt-0.5 text-body-sm text-text">{promptSticker.text}</p>
            </div>
          ) : null}

          <section aria-label="Background" className="flex flex-col gap-2">
            <h2 className="text-meta font-medium text-text">Background</h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={bg === 'burgundy'}
                onClick={() => setBg('burgundy')}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium',
                  bg === 'burgundy' ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text-2 hover:text-text',
                )}
              >
                <span className="size-4 rounded-full bg-accent-fill ring-1 ring-on-accent" aria-hidden="true" />
                Burgundy
              </button>
              <button
                type="button"
                aria-pressed={bg === 'photo'}
                onClick={() => (photo ? setBg('photo') : fileRef.current?.click())}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium',
                  bg === 'photo' ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text-2 hover:text-text',
                )}
              >
                <ImageUp size={16} aria-hidden="true" />
                {photo ? 'Photo' : 'Pick photo'}
              </button>
              {photo ? (
                <button type="button" onClick={() => fileRef.current?.click()} className="h-11 rounded-sm px-2 text-[13px] font-semibold text-accent hover:underline">
                  Change photo
                </button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                onPhoto(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </section>

          <section aria-label="Story text" className="flex flex-col gap-1.5">
            <label htmlFor="story-text" className="text-meta font-medium text-text">
              Text
            </label>
            <textarea
              id="story-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={3}
              maxLength={140}
              placeholder="Say something…"
              className="w-full resize-none rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
            />
          </section>

          <section aria-label="Stickers" className="flex flex-col gap-2">
            <h2 className="text-meta font-medium text-text">Stickers</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['poll', 'Poll'],
                  ['countdown', 'Countdown'],
                  ['mention', 'Mention'],
                  ['prompt', 'Add yours'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={stickerMenu === id}
                  onClick={() => setStickerMenu((prev) => (prev === id ? null : id))}
                  className={cn(
                    'inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium',
                    stickerMenu === id ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text',
                  )}
                >
                  {id === 'poll' ? <MessageCircleQuestion size={16} aria-hidden="true" /> : null}
                  {id === 'countdown' ? <CalendarClock size={16} aria-hidden="true" /> : null}
                  {id === 'mention' ? <UserRound size={16} aria-hidden="true" /> : null}
                  {id === 'prompt' ? <Plus size={16} aria-hidden="true" /> : null}
                  {label}
                </button>
              ))}
            </div>

            {stickerMenu === 'poll' ? (
              <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                <input
                  value={pollQuestion}
                  onChange={(event) => setPollQuestion(event.target.value)}
                  maxLength={60}
                  placeholder="Question, e.g. Coffee or tea?"
                  aria-label="Poll question"
                  className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={pollA}
                    onChange={(event) => setPollA(event.target.value)}
                    maxLength={24}
                    placeholder="Option A"
                    aria-label="Poll option A"
                    className="h-11 min-w-0 rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                  />
                  <input
                    value={pollB}
                    onChange={(event) => setPollB(event.target.value)}
                    maxLength={24}
                    placeholder="Option B"
                    aria-label="Poll option B"
                    className="h-11 min-w-0 rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                  />
                </div>
                <Button type="button" size="sm" className="h-10 w-fit" onClick={addSticker}>
                  Add poll
                </Button>
              </div>
            ) : null}

            {stickerMenu === 'countdown' ? (
              <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                <input
                  value={countdownLabel}
                  onChange={(event) => setCountdownLabel(event.target.value)}
                  maxLength={40}
                  placeholder="Counting down to…"
                  aria-label="Countdown label"
                  className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                />
                <input
                  type="datetime-local"
                  value={countdownAt}
                  onChange={(event) => setCountdownAt(event.target.value)}
                  aria-label="Countdown date and time"
                  className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                />
                <Button type="button" size="sm" className="h-10 w-fit" onClick={addSticker}>
                  Add countdown
                </Button>
              </div>
            ) : null}

            {stickerMenu === 'mention' ? (
              <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                <input
                  value={mentionHandle}
                  onChange={(event) => setMentionHandle(event.target.value)}
                  maxLength={30}
                  placeholder="@handle"
                  aria-label="Mention handle"
                  className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                />
                <Button type="button" size="sm" className="h-10 w-fit" onClick={addSticker}>
                  Add mention
                </Button>
              </div>
            ) : null}

            {stickerMenu === 'prompt' ? (
              <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                <input
                  value={promptText}
                  onChange={(event) => setPromptText(event.target.value)}
                  maxLength={70}
                  placeholder="Prompt, e.g. Add your desk setup"
                  aria-label="Add yours prompt"
                  className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                />
                <Button type="button" size="sm" className="h-10 w-fit" onClick={addSticker}>
                  Add prompt
                </Button>
              </div>
            ) : null}

            {sticks.length > 0 ? (
              <ul className="flex flex-col divide-y divide-line rounded-md border border-line bg-surface">
                {sticks.map((sticker) => (
                  <li key={sticker.id} className="flex items-center gap-2 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-body-sm text-text">
                      {sticker.type === 'poll'
                        ? `Poll · ${sticker.question} (${sticker.options[0].label} / ${sticker.options[1].label})`
                        : sticker.type === 'countdown'
                          ? `Countdown · ${sticker.label}`
                          : sticker.type === 'mention'
                            ? `Mention · @${sticker.handle}`
                            : `Add yours · ${sticker.text}`}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove sticker"
                      onClick={() => setSticks((prev) => prev.filter((entry) => entry.id !== sticker.id))}
                      className="grid size-11 place-items-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
                    >
                      <Trash2 size={17} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {error ? (
            <p role="alert" className="text-meta text-danger">
              {error}
            </p>
          ) : null}
          <p className="text-meta text-text-3">Your story stays on this device and shows in the story tray for 24 hours.</p>
        </div>
      </div>
    </div>
  )
}
