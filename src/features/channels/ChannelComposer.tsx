import { ImagePlus, Link2, ListChecks, Mic, Send, Square, Video, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { blobToDataUrl, fileToChatPhoto } from '../inbox/chat/chatUtils'
import {
  CHANNEL_POLL_OPTION_MAX,
  CHANNEL_POLL_OPTIONS_MAX,
  CHANNEL_POLL_OPTIONS_MIN,
  CHANNEL_POLL_QUESTION_MAX,
  CHANNEL_TEXT_MAX,
  channelsActions,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import type { ChannelPostKind } from '../../types/models'

/** Stored media is a data URL in localStorage. Keep it small so the channel store stays healthy. */
const STORED_MEDIA_MAX_CHARS = 2_500_000
const VOICE_MAX_MS = 60_000
const VIDEO_ACCEPT_MAX_BYTES = 2_000_000

type Mode = 'text' | 'image' | 'video' | 'voice' | 'poll' | 'link'

const MODES: Array<{ mode: Mode; label: string; icon: typeof ImagePlus }> = [
  { mode: 'image', label: 'Photo', icon: ImagePlus },
  { mode: 'video', label: 'Video', icon: Video },
  { mode: 'voice', label: 'Voice note', icon: Mic },
  { mode: 'poll', label: 'Poll', icon: ListChecks },
  { mode: 'link', label: 'Link', icon: Link2 },
]

const FIELD =
  'h-9 w-full rounded-sm border border-line bg-surface px-2.5 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** Owner-only composer: one update at a time. No drafts, no schedule, no rich text editor. */
export function ChannelComposer({ channelId, userId }: { channelId: string; userId: string }) {
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('text')
  const [text, setText] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null)
  const [voiceSeconds, setVoiceSeconds] = useState(0)
  const [recording, setRecording] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState<string[]>(['', ''])
  const [linkUrl, setLinkUrl] = useState('')
  const [linkTitle, setLinkTitle] = useState('')
  const [linkDescription, setLinkDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const photoInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const recorderRef = useRef<{ recorder: MediaRecorder; stream: MediaStream; chunks: Blob[] } | null>(null)
  const recordTimer = useRef<number | null>(null)

  const stopRecording = () => {
    if (recordTimer.current !== null) {
      window.clearInterval(recordTimer.current)
      recordTimer.current = null
    }
    const active = recorderRef.current
    if (!active) return
    recorderRef.current = null
    try {
      if (active.recorder.state !== 'inactive') active.recorder.stop()
    } catch {
      // Recorder already stopped.
    }
    for (const track of active.stream.getTracks()) track.stop()
    setRecording(false)
    setRecordSeconds(0)
  }

  useEffect(() => {
    return () => {
      if (recordTimer.current !== null) window.clearInterval(recordTimer.current)
      const active = recorderRef.current
      recorderRef.current = null
      if (active) {
        try {
          if (active.recorder.state !== 'inactive') active.recorder.stop()
        } catch {
          // Ignore.
        }
        for (const track of active.stream.getTracks()) track.stop()
      }
    }
  }, [])

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.show('Voice recording is not available in this browser.', { tone: 'error' })
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((type) =>
        MediaRecorder.isTypeSupported(type),
      )
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      const chunks: Blob[] = []
      const startedAt = Date.now()
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = () => {
        void (async () => {
          const seconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
          const blob = new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' })
          if (blob.size === 0) {
            toast.show('Nothing was recorded.', { tone: 'error' })
            return
          }
          try {
            const url = await blobToDataUrl(blob)
            if (url.length > STORED_MEDIA_MAX_CHARS) {
              toast.show('That voice note is too large to store on this device.', { tone: 'error' })
              return
            }
            setVoiceUrl(url)
            setVoiceSeconds(seconds)
            setMode('voice')
          } catch {
            toast.show('Could not save the voice note.', { tone: 'error' })
          }
        })()
      }
      recorder.start()
      recorderRef.current = { recorder, stream, chunks }
      setRecording(true)
      setRecordSeconds(0)
      recordTimer.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt
        setRecordSeconds(Math.floor(elapsed / 1000))
        if (elapsed >= VOICE_MAX_MS) stopRecording()
      }, 250)
    } catch {
      toast.show('Microphone access was blocked.', { tone: 'error' })
    }
  }

  const onPhoto = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    try {
      const url = await fileToChatPhoto(file)
      if (url.length > STORED_MEDIA_MAX_CHARS) {
        toast.show('That photo is too large to store on this device.', { tone: 'error' })
        return
      }
      setImageUrl(url)
      setMode('image')
    } catch {
      toast.show('Could not use that photo. Try a smaller image.', { tone: 'error' })
    } finally {
      setBusy(false)
      if (photoInput.current) photoInput.current.value = ''
    }
  }

  const onVideo = async (file: File | undefined) => {
    if (!file) return
    if (file.size > VIDEO_ACCEPT_MAX_BYTES) {
      toast.show('That video is too large to store on this device. Pick one under 2 MB.', { tone: 'error' })
      if (videoInput.current) videoInput.current.value = ''
      return
    }
    setBusy(true)
    try {
      const url = await blobToDataUrl(file)
      if (url.length > STORED_MEDIA_MAX_CHARS) {
        toast.show('That video is too large to store on this device.', { tone: 'error' })
        return
      }
      setVideoUrl(url)
      setMode('video')
    } catch {
      toast.show('Could not use that video.', { tone: 'error' })
    } finally {
      setBusy(false)
      if (videoInput.current) videoInput.current.value = ''
    }
  }

  const pickMode = (next: Mode) => {
    if (next === 'voice' && recording) {
      stopRecording()
      return
    }
    if (recording) return
    if (next === 'image' && !imageUrl) {
      photoInput.current?.click()
      return
    }
    if (next === 'video' && !videoUrl) {
      videoInput.current?.click()
      return
    }
    if (next === 'voice' && !voiceUrl) {
      void startRecording()
      return
    }
    setMode(next)
  }

  const reset = () => {
    setMode('text')
    setText('')
    setImageUrl(null)
    setVideoUrl(null)
    setVoiceUrl(null)
    setVoiceSeconds(0)
    setPollQuestion('')
    setPollOptions(['', ''])
    setLinkUrl('')
    setLinkTitle('')
    setLinkDescription('')
  }

  const canSend =
    mode === 'text'
      ? text.trim().length > 0
      : mode === 'image'
        ? !!imageUrl
        : mode === 'video'
          ? !!videoUrl
          : mode === 'voice'
            ? !!voiceUrl
            : mode === 'poll'
              ? pollQuestion.trim().length > 0 && pollOptions.filter((option) => option.trim()).length >= CHANNEL_POLL_OPTIONS_MIN
              : linkUrl.trim().length > 0

  const publish = () => {
    const kind: ChannelPostKind = mode
    const result = channelsActions.publishPost({
      channelId,
      userId,
      kind,
      text,
      mediaUrl: mode === 'image' ? imageUrl : mode === 'video' ? videoUrl : mode === 'voice' ? voiceUrl : null,
      durationSec: mode === 'voice' ? voiceSeconds : null,
      link: mode === 'link' ? { url: linkUrl, title: linkTitle, description: linkDescription } : null,
      poll: mode === 'poll' ? { question: pollQuestion, options: pollOptions } : null,
    })
    if (!result.ok) {
      toast.show(result.reason, { tone: 'error' })
      return
    }
    reset()
    toast.show('Posted', { tone: 'success' })
  }

  return (
    <section aria-label="New channel post" className="border-b border-line px-4 py-3 md:px-6">
      <input ref={photoInput} type="file" accept="image/*" className="hidden" tabIndex={-1} aria-hidden="true" onChange={(event) => void onPhoto(event.target.files?.[0])} />
      <input ref={videoInput} type="file" accept="video/*" className="hidden" tabIndex={-1} aria-hidden="true" onChange={(event) => void onVideo(event.target.files?.[0])} />

      {mode === 'poll' ? (
        <div className="mb-2 flex flex-col gap-2 rounded-md border border-line bg-surface-2 p-2.5">
          <label className="block text-meta font-medium text-text-2">
            Poll question
            <input
              type="text"
              value={pollQuestion}
              maxLength={CHANNEL_POLL_QUESTION_MAX}
              onChange={(event) => setPollQuestion(event.target.value.slice(0, CHANNEL_POLL_QUESTION_MAX))}
              placeholder="Ask one question"
              className={cn(FIELD, 'mt-1')}
            />
          </label>
          {pollOptions.map((option, index) => (
            <div key={index} className="flex items-center gap-1.5">
              <label className="min-w-0 flex-1 text-meta font-medium text-text-2">
                <span className="sr-only">Choice {index + 1}</span>
                <input
                  type="text"
                  value={option}
                  maxLength={CHANNEL_POLL_OPTION_MAX}
                  onChange={(event) =>
                    setPollOptions((current) => current.map((entry, i) => (i === index ? event.target.value.slice(0, CHANNEL_POLL_OPTION_MAX) : entry)))
                  }
                  placeholder={`Choice ${index + 1}`}
                  className={FIELD}
                />
              </label>
              {pollOptions.length > CHANNEL_POLL_OPTIONS_MIN ? (
                <button
                  type="button"
                  onClick={() => setPollOptions((current) => current.filter((_, i) => i !== index))}
                  aria-label={`Remove choice ${index + 1}`}
                  className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface text-text-2 hover:bg-surface-3 hover:text-text"
                >
                  <X size={16} strokeWidth={1.8} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ))}
          <div className="flex items-center justify-between gap-2">
            {pollOptions.length < CHANNEL_POLL_OPTIONS_MAX ? (
              <Button variant="secondary" size="sm" onClick={() => setPollOptions((current) => [...current, ''])}>
                Add choice
              </Button>
            ) : (
              <span className="text-micro text-text-3">Four choices is the max.</span>
            )}
            <span className="text-micro text-text-3">Closes 24 hours after posting</span>
          </div>
        </div>
      ) : null}

      {mode === 'link' ? (
        <div className="mb-2 flex flex-col gap-2 rounded-md border border-line bg-surface-2 p-2.5">
          <label className="block text-meta font-medium text-text-2">
            Link URL
            <input type="url" value={linkUrl} inputMode="url" onChange={(event) => setLinkUrl(event.target.value)} placeholder="https://" className={cn(FIELD, 'mt-1')} />
          </label>
          <label className="block text-meta font-medium text-text-2">
            Title (optional)
            <input type="text" value={linkTitle} maxLength={80} onChange={(event) => setLinkTitle(event.target.value.slice(0, 80))} className={cn(FIELD, 'mt-1')} />
          </label>
          <label className="block text-meta font-medium text-text-2">
            Short note (optional)
            <input
              type="text"
              value={linkDescription}
              maxLength={160}
              onChange={(event) => setLinkDescription(event.target.value.slice(0, 160))}
              className={cn(FIELD, 'mt-1')}
            />
          </label>
        </div>
      ) : null}

      {mode === 'image' && imageUrl ? (
        <div className="mb-2 flex items-start gap-2">
          <img src={imageUrl} alt="Photo ready to post" className="h-20 w-20 rounded-sm border border-line object-cover" />
          <button
            type="button"
            onClick={() => setImageUrl(null)}
            aria-label="Remove photo"
            className="grid size-9 place-items-center rounded-sm border border-line bg-surface text-text-2 hover:bg-surface-3 hover:text-text"
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {mode === 'video' && videoUrl ? (
        <div className="mb-2 flex items-start gap-2">
          <video src={videoUrl} muted playsInline preload="metadata" aria-label="Video ready to post" className="h-20 w-28 rounded-sm border border-line bg-black object-cover" />
          <button
            type="button"
            onClick={() => setVideoUrl(null)}
            aria-label="Remove video"
            className="grid size-9 place-items-center rounded-sm border border-line bg-surface text-text-2 hover:bg-surface-3 hover:text-text"
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {mode === 'voice' && voiceUrl ? (
        <div className="mb-2 flex items-center gap-2 rounded-md border border-line bg-surface-2 px-2.5 py-2">
          <Mic size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-accent" />
          <span className="min-w-0 flex-1 truncate text-meta text-text">Voice note ready · {formatDuration(voiceSeconds)}</span>
          <button
            type="button"
            onClick={() => {
              setVoiceUrl(null)
              setVoiceSeconds(0)
              setMode('text')
            }}
            aria-label="Remove voice note"
            className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface text-text-2 hover:bg-surface-3 hover:text-text"
          >
            <X size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <label className="sr-only" htmlFor="channel-composer-text">
        {mode === 'text' ? 'Post text' : 'Caption (optional)'}
      </label>
      <textarea
        id="channel-composer-text"
        value={text}
        rows={2}
        maxLength={CHANNEL_TEXT_MAX}
        onChange={(event) => setText(event.target.value.slice(0, CHANNEL_TEXT_MAX))}
        placeholder={mode === 'text' ? 'Write an update for your channel' : mode === 'poll' ? 'Add a note (optional)' : 'Add a caption (optional)'}
        className="block min-h-[64px] w-full resize-y rounded-md border border-line bg-surface px-3 py-2 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {MODES.map(({ mode: entry, label, icon: Icon }) => {
          const active = mode === entry
          return (
            <button
              key={entry}
              type="button"
              onClick={() => pickMode(entry)}
              aria-pressed={active}
              aria-label={entry === 'voice' && recording ? 'Stop recording voice note' : label}
              disabled={busy || (recording && entry !== 'voice')}
              className={cn(
                'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border px-2 text-meta font-medium transition-colors duration-[120ms] ease-out disabled:opacity-40',
                active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-surface text-text-2 hover:bg-surface-2 hover:text-text',
              )}
            >
              {entry === 'voice' && recording ? <Square size={14} strokeWidth={2} aria-hidden="true" /> : <Icon size={15} strokeWidth={1.8} aria-hidden="true" />}
              <span>{entry === 'voice' && recording ? `Stop ${formatDuration(recordSeconds)}` : label}</span>
            </button>
          )
        })}
        <span className="ml-auto flex items-center gap-2">
          <span className="text-micro tabular-nums text-text-3" aria-live="polite">
            {text.length}/{CHANNEL_TEXT_MAX}
          </span>
        </span>
      </div>

      {recording ? (
        <p className="mt-2 text-meta text-text-2" role="status">
          Recording voice note. Tap stop when done.
        </p>
      ) : null}

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-micro text-text-3">One way: only you can post here.</span>
        <Button variant="primary" size="sm" onClick={publish} disabled={!canSend || busy || recording} icon={<Send size={14} strokeWidth={2} aria-hidden="true" />}>
          Send
        </Button>
      </div>
    </section>
  )
}
