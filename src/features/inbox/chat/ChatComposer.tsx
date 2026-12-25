import { ArrowUp, Check, ImagePlus, Mic, Smile, Trash2, X } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { IconButton } from '../../../components/ui/IconButton'
import { Sheet } from '../../../components/ui/Sheet'
import { isTouchKeyboard } from '../../../lib/async'
import { cn } from '../../../lib/cn'
import { formatDuration } from '../../../lib/format'
import type { ChatMessageKind } from '../../../types/models'
import {
  blobToDataUrl,
  CHAT_EMOJIS,
  CHAT_GIFS,
  CHAT_STICKERS,
  fileToChatPhoto,
  type ChatGif,
} from './chatUtils'

const CHAT_MAX = 1000
const VOICE_MAX_MS = 60_000
const VOICE_BITS_PER_SECOND = 32_000

export interface OutgoingChatMessage {
  kind: ChatMessageKind
  text: string
  contentId?: string | null
  mediaUrl?: string | null
  posterUrl?: string | null
  durationSec?: number | null
}

interface RecState {
  recorder: MediaRecorder
  stream: MediaStream
  cancelled: boolean
  startedAt: number
  intervalId: number
}

interface ChatComposerProps {
  name: string
  replyTo: { name: string; preview: string } | null
  onCancelReply: () => void
  onSend: (payload: OutgoingChatMessage) => void
  onError: (message: string) => void
  /** Bump this number to focus the text box, for example after tapping Reply. */
  focusKey: number
}

/**
 * Instagram style composer: one row with emoji, a pill input, a photo/sticker/GIF button and
 * either a mic (empty input) or a burgundy send arrow. No focus ring or glow on the input.
 */
export function ChatComposer({ name, replyTo, onCancelReply, onSend, onError, focusKey }: ChatComposerProps) {
  const [text, setText] = useState('')
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [attachOpen, setAttachOpen] = useState(false)
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const recRef = useRef<RecState | null>(null)

  const hasText = text.trim().length > 0

  useEffect(() => {
    if (focusKey <= 0) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => window.clearTimeout(timer)
  }, [focusKey])

  // Auto-grow the text box up to three lines inside the pill.
  useEffect(() => {
    const area = inputRef.current
    if (!area) return
    area.style.height = 'auto'
    area.style.height = `${Math.min(96, Math.max(38, area.scrollHeight))}px`
  }, [text])

  const stopRecorder = (cancelled: boolean) => {
    const state = recRef.current
    if (!state) return
    state.cancelled = cancelled
    window.clearInterval(state.intervalId)
    try {
      state.recorder.stop()
    } catch {
      state.stream.getTracks().forEach((track) => track.stop())
      recRef.current = null
      setRecording(false)
      setSeconds(0)
    }
  }

  // Leaving the screen mid recording drops the clip and releases the microphone.
  useEffect(
    () => () => {
      const state = recRef.current
      if (!state) return
      state.cancelled = true
      window.clearInterval(state.intervalId)
      try {
        state.recorder.stop()
      } catch {
        // The recorder was already stopped.
      }
      state.stream.getTracks().forEach((track) => track.stop())
      recRef.current = null
    },
    [],
  )

  const startRecording = async () => {
    if (recording) return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onError('Voice notes are not supported in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((type) =>
        MediaRecorder.isTypeSupported(type),
      )
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: VOICE_BITS_PER_SECOND })
        : new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        window.clearInterval(state.intervalId)
        stream.getTracks().forEach((track) => track.stop())
        if (recRef.current === state) recRef.current = null
        const cancelled = state.cancelled
        const durationSec = Math.max(1, Math.round((Date.now() - state.startedAt) / 1000))
        setRecording(false)
        setSeconds(0)
        if (cancelled) return
        const type = recorder.mimeType || mime || 'audio/webm'
        const blob = new Blob(chunks, { type })
        void blobToDataUrl(blob)
          .then((url) => {
            if (!url) {
              onError('Could not save the voice note.')
              return
            }
            onSend({ kind: 'voice', text: 'Voice note', mediaUrl: url, durationSec })
          })
          .catch(() => onError('Could not save the voice note.'))
      }
      const state: RecState = {
        recorder,
        stream,
        cancelled: false,
        startedAt: Date.now(),
        intervalId: window.setInterval(() => {
          const elapsed = Date.now() - state.startedAt
          setSeconds(Math.floor(elapsed / 1000))
          if (elapsed >= VOICE_MAX_MS) stopRecorder(false)
        }, 250),
      }
      recRef.current = state
      recorder.start(250)
      setEmojiOpen(false)
      setRecording(true)
      setSeconds(0)
      if (typeof navigator.vibrate === 'function') navigator.vibrate(8)
    } catch {
      onError('Microphone access is off. Allow it in your browser to record a voice note.')
    }
  }

  const submitText = () => {
    const clean = text.trim()
    if (!clean) return
    onSend({ kind: 'text', text: clean })
    setText('')
    setEmojiOpen(false)
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    submitText()
  }

  const insertEmoji = (emoji: string) => {
    const area = inputRef.current
    const start = area?.selectionStart ?? text.length
    const end = area?.selectionEnd ?? text.length
    if (text.length - (end - start) + emoji.length > CHAT_MAX) return
    const next = `${text.slice(0, start)}${emoji}${text.slice(end)}`
    setText(next)
    window.requestAnimationFrame(() => {
      if (!area) return
      area.focus()
      area.setSelectionRange(start + emoji.length, start + emoji.length)
    })
  }

  const onTextareaKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape' && (replyTo || emojiOpen)) {
      event.preventDefault()
      event.stopPropagation()
      if (replyTo) onCancelReply()
      else setEmojiOpen(false)
      return
    }
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !isTouchKeyboard()) {
      event.preventDefault()
      submitText()
    }
  }

  const sendSticker = (sticker: string) => {
    setAttachOpen(false)
    onSend({ kind: 'sticker', text: sticker })
  }

  const sendGif = (gif: ChatGif) => {
    setAttachOpen(false)
    onSend({ kind: 'gif', text: gif.id, posterUrl: gif.poster })
  }

  const onPhotoPicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setAttachOpen(false)
    try {
      const url = await fileToChatPhoto(file)
      onSend({ kind: 'photo', text: 'Photo', mediaUrl: url })
    } catch (error) {
      const reason = error instanceof Error ? error.message : ''
      onError(
        reason === 'too-large'
          ? 'That photo is too large. Pick one under 12 MB.'
          : 'Could not use that photo. Try another one.',
      )
    }
  }

  return (
    <>
      <form
        onSubmit={submit}
        className="mb-[var(--install-lift,0px)] shrink-0 border-t border-line bg-bg pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 md:pb-3"
      >
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2 px-3 md:px-4">
          {replyTo ? (
            <div className="flex items-center gap-2 rounded-[16px] border border-line bg-surface-2 px-3 py-2">
              <span className="h-8 w-0.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold leading-4 text-accent">Replying to {replyTo.name}</p>
                <p className="truncate text-meta text-text-2">{replyTo.preview}</p>
              </div>
              <button
                type="button"
                aria-label="Cancel reply"
                onClick={onCancelReply}
                className="grid size-8 shrink-0 place-items-center rounded-full text-text-2 transition-colors duration-100 hover:bg-surface-3 hover:text-text"
              >
                <X size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          {emojiOpen ? (
            <div
              className="no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-[18px] border border-line bg-surface-2 px-1.5 py-1"
              role="group"
              aria-label="Emoji"
            >
              {CHAT_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`Insert ${emoji}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insertEmoji(emoji)}
                  className="grid size-9 shrink-0 place-items-center rounded-full text-[20px] leading-none transition-colors duration-100 hover:bg-surface-3"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}

          {recording ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Cancel recording"
                onClick={() => stopRecorder(true)}
                className="grid size-10 shrink-0 place-items-center rounded-full text-danger transition-colors duration-100 hover:bg-surface-2 active:scale-95"
              >
                <Trash2 size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <div
                role="status"
                aria-live="polite"
                className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[22px] border border-line bg-surface-2 px-4"
              >
                <span className="rec-dot size-2.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                <span className="truncate text-body-sm text-text">Recording {formatDuration(seconds)}</span>
                <span className="ml-auto shrink-0 text-[11px] text-text-3">{formatDuration(VOICE_MAX_MS / 1000)} max</span>
              </div>
              <button
                type="button"
                aria-label="Send voice note"
                onClick={() => stopRecorder(false)}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-[transform,background-color] duration-150 hover:bg-accent-fill-hover active:scale-95"
              >
                <Check size={20} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="flex items-end gap-1">
              <IconButton
                type="button"
                label="Emoji"
                aria-expanded={emojiOpen}
                onClick={() => setEmojiOpen((value) => !value)}
                className={cn('size-10 text-text', emojiOpen && 'bg-surface-2')}
              >
                <Smile size={24} strokeWidth={1.75} aria-hidden="true" />
              </IconButton>

              <div className="flex min-h-10 min-w-0 flex-1 items-center rounded-[22px] border border-line bg-surface-2 pl-4 pr-0.5">
                <textarea
                  ref={inputRef}
                  value={text}
                  rows={1}
                  onChange={(event) => setText(event.target.value.slice(0, CHAT_MAX))}
                  onKeyDown={onTextareaKeyDown}
                  placeholder="Message..."
                  aria-label={`Message ${name}`}
                  maxLength={CHAT_MAX}
                  enterKeyHint="send"
                  autoComplete="off"
                  className="max-h-[96px] min-h-[38px] min-w-0 flex-1 resize-none bg-transparent py-[9px] text-[15px] leading-5 text-text outline-none placeholder:text-text-3"
                />
                <IconButton
                  type="button"
                  label="Photo, sticker or GIF"
                  aria-haspopup="dialog"
                  onClick={() => setAttachOpen(true)}
                  className="size-9 text-text"
                >
                  <ImagePlus size={22} strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
              </div>

              {hasText ? (
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={!hasText}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-fill text-on-accent transition-[transform,background-color,color] duration-150 hover:bg-accent-fill-hover active:scale-95"
                >
                  <ArrowUp size={22} strokeWidth={2.4} aria-hidden="true" />
                </button>
              ) : (
                <IconButton
                  type="button"
                  label="Record a voice note"
                  onClick={() => void startRecording()}
                  className="size-10 text-text"
                >
                  <Mic size={24} strokeWidth={1.75} aria-hidden="true" />
                </IconButton>
              )}
            </div>
          )}
        </div>
      </form>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => void onPhotoPicked(event)}
      />

      <Sheet
        open={attachOpen}
        onClose={() => setAttachOpen(false)}
        title="Send in chat"
        description="Photo, sticker or GIF"
      >
        <div className="flex flex-col gap-4 pb-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface-2 px-3 py-3 text-left transition-colors duration-100 hover:bg-surface-3"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
              <ImagePlus size={20} strokeWidth={1.75} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm font-semibold text-text">Photo</span>
              <span className="block text-meta text-text-2">Pick one from this device</span>
            </span>
          </button>

          <div>
            <p className="mb-2 text-meta font-semibold text-text-2">Stickers</p>
            <div className="grid grid-cols-4 gap-1.5">
              {CHAT_STICKERS.map((sticker) => (
                <button
                  key={sticker}
                  type="button"
                  aria-label={`Send sticker ${sticker}`}
                  onClick={() => sendSticker(sticker)}
                  className="grid aspect-square place-items-center rounded-[14px] bg-surface-2 text-[34px] leading-none transition-[background-color,transform] duration-100 hover:bg-surface-3 active:scale-95"
                >
                  {sticker}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-meta font-semibold text-text-2">GIFs</p>
            <div className="grid grid-cols-2 gap-2">
              {CHAT_GIFS.map((gif) => (
                <button
                  key={gif.id}
                  type="button"
                  aria-label={`Send GIF ${gif.label}`}
                  onClick={() => sendGif(gif)}
                  className="relative overflow-hidden rounded-[14px] border border-line bg-surface-2 transition-transform duration-100 active:scale-[0.97]"
                >
                  <img src={gif.poster} alt="" loading="lazy" decoding="async" className="block aspect-[4/5] w-full object-cover" />
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-overlay px-1.5 py-0.5 text-[10px] font-bold uppercase leading-4 tracking-wide text-white">
                    GIF
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </>
  )
}
