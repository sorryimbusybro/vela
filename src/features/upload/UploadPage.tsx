import { CalendarClock, ChevronRight, CirclePlay, Image as ImageIcon, ImageUp, MapPin, MessageCircleQuestion, Music, Pause, PenLine, Play, Scissors, Users, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Chip } from '../../components/ui/Chip'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { MOODS } from '../../config'
import { repository } from '../../data/repository'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import { deleteLocalFile, getLocalFile, hasLocalFile, isQuotaError, makeMediaKey, MISSING_MEDIA_URL, putLocalFile } from '../../lib/localMedia'
import { getTagCounts } from '../../lib/search'
import { isContentShape, SHAPE_LABEL } from '../../lib/shapes'
import { extractHashtags } from '../../lib/tags'
import { actions, getState, useAppState } from '../../store/appStore'
import { getAllContent, getCommunityBySlug, getContentById, getSessionUser } from '../../store/selectors'
import type { ContentItem, ContentShape, Draft, EditState, Media, Mood, Poll, QaPost } from '../../types/models'
import { SoundPickerSheet } from '../sounds/SoundPickerSheet'
import { encodeEditedImage, encodeEditedVideo, outputDuration } from '../studio/encode'
import { FILTERS } from '../studio/filters'

type Kind = 'short' | 'video' | 'post'

const SHAPE_OPTIONS: ContentShape[] = ['post', 'short', 'video']

interface LocalFile {
  key: string
  type: 'video' | 'image'
  file: File
  url: string
}

const MAX_VIDEO_BYTES = 50 * 1024 * 1024
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_PHOTOS = 10
const CAPTION_MAX = 2200
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']

function localInputValue(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function newId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${random}`
}

function isVideoFile(file: File): boolean {
  if (file.type.startsWith('video/')) return true
  return !file.type && /\.(mp4|webm|mov|m4v)$/i.test(file.name)
}

function isImageFile(file: File): boolean {
  if (IMAGE_TYPES.includes(file.type)) return true
  return !file.type && /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name)
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Seek and wait for the frame. Resolves false when the browser does not deliver a frame in time. */
function seekVideo(video: HTMLVideoElement, time: number): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false
    const finish = (ok: boolean) => {
      if (done) return
      done = true
      video.removeEventListener('seeked', onSeeked)
      window.clearTimeout(timer)
      resolve(ok)
    }
    const onSeeked = () => finish(true)
    const timer = window.setTimeout(() => finish(false), 1500)
    video.addEventListener('seeked', onSeeked, { once: true })
    try {
      video.currentTime = time
    } catch {
      finish(false)
    }
  })
}

/** Grab a strip of small JPEG frames across the clip for the trim scrubber and cover picker. */
async function captureFrames(video: HTMLVideoElement, duration: number, count: number): Promise<string[]> {
  const width = 320
  const ratio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoHeight / video.videoWidth : 16 / 9
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.max(1, Math.min(568, Math.round(width * ratio)))
  const context = canvas.getContext('2d')
  if (!context) return []
  video.pause()
  const frames: string[] = []
  for (let index = 0; index < count; index += 1) {
    const time = (duration * (index + 0.5)) / count
    const ok = await seekVideo(video, time)
    if (!ok) break
    try {
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      frames.push(canvas.toDataURL('image/jpeg', 0.7))
    } catch {
      break
    }
  }
  try {
    video.currentTime = 0
  } catch {
    // Ignore a seek that the browser refuses while the clip is ending.
  }
  return frames
}

function captureCurrentFrame(video: HTMLVideoElement): string | null {
  try {
    const ratio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoHeight / video.videoWidth : 16 / 9
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = Math.max(1, Math.min(568, Math.round(320 * ratio)))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.78)
  } catch {
    return null
  }
}

function imageToSmallDataUrl(url: string, size = 240): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      try {
        const naturalWidth = image.naturalWidth || size
        const naturalHeight = image.naturalHeight || size
        const scale = Math.min(1, size / Math.max(naturalWidth, naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(naturalHeight * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          resolve(null)
          return
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

interface Suggest {
  type: '@' | '#'
  query: string
  start: number
  end: number
}

function detectSuggest(value: string, caret: number): Suggest | null {
  const before = value.slice(0, caret)
  const match = /(^|\s)([@#])([\p{L}\p{N}_.]*)$/u.exec(before)
  if (!match) return null
  const symbol = match[2] as '@' | '#'
  const query = match[3] ?? ''
  return { type: symbol, query, start: caret - query.length - 1, end: caret }
}

function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 py-2">
      <span className="w-[84px] shrink-0 text-body-sm font-medium text-text">{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}

/**
 * Create post: a TikTok-style create screen, not a form dump.
 * Pick one video or up to ten photos, trim and pick a cover, add caption and options,
 * choose shelves, then post or save a draft. Files live in IndexedDB, metadata in the store.
 */
export function UploadPage() {
  usePageTitle('Create post')
  const navigate = useNavigate()
  const toast = useToast()
  const state = useAppState()
  const me = getSessionUser(state)
  const [params] = useSearchParams()
  const draftId = params.get('draft')
  const initialType = params.get('type')
  // Remix links from Watch open Create with that sound already chosen.
  const initialSound = params.get('sound')
  // Entry points that carry context into the editor: video reply, duet and stitch.
  const replyContentId = params.get('reply')
  const replyCommentId = params.get('comment')
  const duetId = params.get('duet')
  const stitchId = params.get('stitch')
  const replyComment = replyCommentId ? state.comments.find((comment) => comment.id === replyCommentId) : undefined
  // Sources can be seed videos or local uploads, so resolve both the same way.
  const duetSource = duetId ? getContentById(state, duetId) : undefined
  const stitchSource = stitchId ? getContentById(state, stitchId) : undefined
  const replyHandle = replyComment ? (repository.getUser(replyComment.authorId)?.handle ?? replyComment.authorId) : (params.get('handle') ?? '')
  const replyText = replyComment?.text ?? params.get('text') ?? ''
  // Community composer: /upload?community=slug publishes into that community as a plain post.
  const communitySlug = params.get('community')
  const community = communitySlug ? getCommunityBySlug(state, communitySlug) : undefined

  const [files, setFilesState] = useState<LocalFile[]>([])
  const filesRef = useRef<LocalFile[]>([])
  const keepAliveRef = useRef<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)

  // One upload can go out as a post, a Short and a long video at the same time.
  // The first shape picked is the primary kind; the rest only add places where it shows.
  const [shapes, setShapes] = useState<ContentShape[]>(() =>
    community ? ['post'] : initialType === 'short' ? ['short'] : initialType === 'video' ? ['video'] : ['post'],
  )
  const kind: Kind = shapes[0] ?? 'post'
  const [caption, setCaption] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'followers'>('public')
  // New uploads follow Settings > Privacy > Who can comment: Nobody starts with comments off.
  const [commentsEnabled, setCommentsEnabled] = useState(state.settings.commentsAudience !== 'nobody')
  const [location, setLocation] = useState('')
  const [selectedShelves, setSelectedShelves] = useState<string[]>([])
  const [soundId, setSoundId] = useState<string | null>(() =>
    initialSound && SOUNDS_BY_ID[initialSound] ? initialSound : null,
  )
  const [soundOpen, setSoundOpen] = useState(false)
  const [moods, setMoods] = useState<Mood[]>([])
  const [creatingShelf, setCreatingShelf] = useState(false)
  const [newShelfName, setNewShelfName] = useState('')

  const [poster, setPoster] = useState<string | null>(null)
  const [frames, setFrames] = useState<string[]>([])
  const [duration, setDuration] = useState(0)
  const [trimStart, setTrimStart] = useState(0)
  const [trimEnd, setTrimEnd] = useState(0)
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [coverOpen, setCoverOpen] = useState(false)
  const [coverKey, setCoverKey] = useState<string | null>(null)

  const [dragOver, setDragOver] = useState(false)
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'post' | 'draft' | null>(null)

  const [suggest, setSuggest] = useState<Suggest | null>(null)
  const captionRef = useRef<HTMLTextAreaElement>(null)

  // Editor handoff: the studio saves the whole edit on the draft, Create post encodes it on Post.
  const [editState, setEditState] = useState<EditState | null>(null)
  const [encodeProgress, setEncodeProgress] = useState<number | null>(null)
  const [encodeNote, setEncodeNote] = useState<string | null>(null)
  // Post options: poll, Q&A and schedule.
  const [postType, setPostType] = useState<'post' | 'poll' | 'qa'>('post')
  const [pollQuestion, setPollQuestion] = useState('')
  const [pollOptions, setPollOptions] = useState<string[]>(['', ''])
  const [qaPrompt, setQaPrompt] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [stitchStart, setStitchStart] = useState(() => Math.max(0, Number(params.get('s') ?? 0) || 0))
  const [stitchEnd, setStitchEnd] = useState(() => Math.max(0, Number(params.get('e') ?? 5) || 5))

  const videoRef = useRef<HTMLVideoElement>(null)
  const captureTokenRef = useRef(0)
  const restoredTrimRef = useRef<{ start: number; end: number } | null>(null)
  const restoredPosterRef = useRef<string | null>(null)

  const trackRef = useRef<HTMLDivElement>(null)
  const dragHandleRef = useRef<'start' | 'end' | null>(null)
  const photoDragRef = useRef<{ index: number; pointerId: number; startX: number; moved: boolean } | null>(null)

  const videoFile = files.find((entry) => entry.type === 'video')
  const isVideo = !!videoFile
  const trimEnabled = isVideo && duration > 1
  const canPost = files.length > 0 && busy === null
  const sound = soundId ? SOUNDS_BY_ID[soundId] : undefined

  const tagSuggestions = useMemo(() => getTagCounts(getAllContent(state)).slice(0, 8), [state])

  const suggestions = useMemo(() => {
    if (!suggest) return []
    const query = suggest.query.toLowerCase()
    if (suggest.type === '@') {
      return repository
        .getUsers()
        .filter((user) => user.id !== state.sessionUserId && (user.handle.toLowerCase().includes(query) || user.name.toLowerCase().includes(query)))
        .slice(0, 5)
        .map((user) => ({ key: user.id, label: `@${user.handle}`, sub: user.name }))
    }
    return getTagCounts(getAllContent(state))
      .filter((tag) => tag.tag.startsWith(query))
      .slice(0, 6)
      .map((tag) => ({ key: tag.tag, label: `#${tag.tag}`, sub: `${tag.count} ${tag.count === 1 ? 'post' : 'posts'}` }))
  }, [suggest, state])

  // Resume a draft once. Files come back from IndexedDB as fresh object URLs.
  useEffect(() => {
    if (!draftId) return
    const draft = getState().drafts.find((entry) => entry.id === draftId)
    if (!draft) return
    let cancelled = false
    void (async () => {
      const loaded: LocalFile[] = []
      for (let index = 0; index < draft.mediaKeys.length; index += 1) {
        const key = draft.mediaKeys[index]
        const blob = await getLocalFile(key).catch(() => undefined)
        if (!blob) continue
        const type = draft.mediaTypes[index] ?? (blob.type.startsWith('video/') ? 'video' : 'image')
        const file = new File([blob], key, { type: blob.type || (type === 'video' ? 'video/mp4' : 'image/jpeg') })
        loaded.push({ key, type, file, url: URL.createObjectURL(blob) })
      }
      if (cancelled) {
        loaded.forEach((entry) => URL.revokeObjectURL(entry.url))
        return
      }
      const draftShapes = (draft.shapes ?? []).filter(isContentShape)
      setShapes(draftShapes.length > 0 ? draftShapes : [draft.kind])
      setCaption(draft.caption)
      setVisibility(draft.visibility === 'followers' ? 'followers' : 'public')
      setCommentsEnabled(draft.commentsEnabled)
      setLocation(draft.location)
      setSelectedShelves(draft.collectionIds)
      setSoundId(draft.soundId ?? null)
      setMoods(draft.mood ?? [])
      setPoster(draft.posterDataUrl)
      restoredPosterRef.current = draft.posterDataUrl
      setEditState(draft.edit ?? null)
      if (draft.poll) {
        setPostType('poll')
        setPollQuestion(draft.poll.question)
        setPollOptions(draft.poll.options.length >= 2 ? draft.poll.options.map((option) => option.label) : ['', ''])
      } else if (draft.qa) {
        setPostType('qa')
        setQaPrompt(draft.qa.prompt)
      }
      if (draft.scheduledAt) setScheduledAt(localInputValue(draft.scheduledAt))
      if (draft.mediaTypes.includes('video')) restoredTrimRef.current = { start: draft.trimStartSec, end: draft.trimEndSec }
      setFilesState(nextFiles(loaded))
      if (loaded.length === 0) setError('The files for this draft are no longer on this device.')
    })()
    return () => {
      cancelled = true
    }
    // nextFiles only touches refs, so draftId is the only dependency.
  }, [draftId])

  // Drop preview object URLs that were never posted or kept.
  useEffect(
    () => () => {
      for (const entry of filesRef.current) {
        if (!keepAliveRef.current.has(entry.url)) URL.revokeObjectURL(entry.url)
      }
    },
    [],
  )

  function nextFiles(next: LocalFile[]): LocalFile[] {
    const keep = new Set(next.map((entry) => entry.url))
    for (const entry of filesRef.current) {
      if (!keep.has(entry.url) && !keepAliveRef.current.has(entry.url)) URL.revokeObjectURL(entry.url)
    }
    filesRef.current = next
    setFilesState(next)
    return next
  }

  const setFiles = (next: LocalFile[]) => {
    nextFiles(next)
  }

  const resetVideoState = () => {
    captureTokenRef.current += 1
    restoredTrimRef.current = null
    restoredPosterRef.current = null
    setPoster(null)
    setFrames([])
    setDuration(0)
    setTrimStart(0)
    setTrimEnd(0)
    setCurrent(0)
    setPlaying(false)
    setCoverKey(null)
  }

  const openPicker = () => inputRef.current?.click()

  const handleFiles = (incoming: File[]) => {
    if (incoming.length === 0) return
    const messages: string[] = []
    const videos = incoming.filter(isVideoFile)
    const images = incoming.filter(isImageFile)
    const rejected = incoming.length - videos.length - images.length
    if (rejected > 0) messages.push('Some files were skipped. Use MP4, WebM, MOV, JPG, PNG, WebP, GIF or AVIF.')

    const goodVideos = videos.filter((file) => {
      if (file.size > MAX_VIDEO_BYTES) {
        messages.push('That video is larger than 50 MB. Pick a smaller clip.')
        return false
      }
      return true
    })
    const goodImages = images.filter((file) => {
      if (file.size > MAX_IMAGE_BYTES) {
        messages.push('Each photo must be 10 MB or smaller.')
        return false
      }
      return true
    })

    if (goodVideos.length > 0) {
      if (goodVideos.length > 1) messages.push('One video at a time. Using the first video.')
      const file = goodVideos[0]
      resetVideoState()
      setFiles([{ key: makeMediaKey('up'), type: 'video', file, url: URL.createObjectURL(file) }])
      setShapes((previous) =>
        previous.includes('short') || previous.includes('video') ? previous : initialType === 'short' ? ['short'] : ['video'],
      )
    } else if (goodImages.length > 0) {
      const hadVideo = filesRef.current.some((entry) => entry.type === 'video')
      const base = hadVideo ? [] : filesRef.current
      const room = MAX_PHOTOS - base.length
      let chosen = goodImages
      if (chosen.length > room) {
        messages.push(`You can add up to ${MAX_PHOTOS} photos.`)
        chosen = chosen.slice(0, Math.max(0, room))
      }
      if (chosen.length > 0) {
        if (hadVideo) resetVideoState()
        const entries: LocalFile[] = chosen.map((file) => ({ key: makeMediaKey('up'), type: 'image', file, url: URL.createObjectURL(file) }))
        setFiles([...base, ...entries])
        setShapes(['post'])
        if (hadVideo || base.length === 0) setPoster(null)
        if (hadVideo) setCoverKey(null)
      }
    }
    setError(messages.length > 0 ? messages.join(' ') : null)
  }

  const removePhoto = (key: string) => {
    const next = filesRef.current.filter((entry) => entry.key !== key)
    setFiles(next)
    if (coverKey === key) {
      setCoverKey(null)
      setPoster(null)
    }
    setError(null)
  }

  // Reorder photos by dragging: pointer down starts a drag, window listeners follow it (mouse and touch).
  const onPhotoPointerDown = (event: ReactPointerEvent<HTMLLIElement>, index: number) => {
    if ((event.target as HTMLElement).closest('button')) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const drag = { index, pointerId: event.pointerId, startX: event.clientX, moved: false }
    photoDragRef.current = drag
    const onMove = (native: PointerEvent) => {
      if (native.pointerId !== drag.pointerId) return
      if (!drag.moved) {
        if (Math.abs(native.clientX - drag.startX) < 8) return
        drag.moved = true
        setDraggingIndex(drag.index)
      }
      const element = document.elementFromPoint(native.clientX, native.clientY)?.closest('[data-photo-index]') as HTMLElement | null
      const target = element ? Number(element.dataset.photoIndex) : NaN
      if (Number.isInteger(target) && target >= 0 && target !== drag.index) {
        const next = [...filesRef.current]
        const [movedEntry] = next.splice(drag.index, 1)
        if (!movedEntry) return
        next.splice(target, 0, movedEntry)
        nextFiles(next)
        drag.index = next.findIndex((entry) => entry.key === movedEntry.key)
        setDraggingIndex(drag.index)
      }
    }
    const onUp = (native: PointerEvent) => {
      if (native.pointerId !== drag.pointerId) return
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      photoDragRef.current = null
      setDraggingIndex(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  // Caption helpers: autocomplete at the caret and hashtag suggestion chips.
  const onCaptionChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value
    setCaption(value)
    setSuggest(detectSuggest(value, event.target.selectionStart ?? value.length))
  }

  const refreshSuggest = () => {
    const element = captionRef.current
    if (!element) return
    setSuggest(detectSuggest(element.value, element.selectionStart ?? element.value.length))
  }

  const pickSuggestion = (text: string) => {
    if (!suggest) return
    const insert = `${text} `
    const next = caption.slice(0, suggest.start) + insert + caption.slice(suggest.end)
    setCaption(next)
    setSuggest(null)
    const caret = suggest.start + insert.length
    window.requestAnimationFrame(() => {
      const element = captionRef.current
      if (!element) return
      element.focus()
      element.setSelectionRange(caret, caret)
    })
  }

  const toggleTag = (tag: string) => {
    const pattern = new RegExp(`#${escapeRegExp(tag)}(?![\\p{L}\\p{N}_])`, 'iu')
    setCaption((previous) => {
      if (pattern.test(previous)) return previous.replace(new RegExp(`\\s*#${escapeRegExp(tag)}(?![\\p{L}\\p{N}_])`, 'giu'), '').trim()
      const trimmed = previous.trimEnd()
      return trimmed ? `${trimmed} #${tag}` : `#${tag}`
    })
  }

  // Video preview and trim.
  const onVideoMeta = () => {
    const video = videoRef.current
    if (!video) return
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0
    setDuration(total)
    const restored = restoredTrimRef.current
    restoredTrimRef.current = null
    if (restored && total > 0 && restored.end > restored.start && restored.end <= total + 0.05) {
      setTrimStart(Math.max(0, Math.min(restored.start, total)))
      setTrimEnd(Math.min(restored.end, total))
    } else {
      setTrimStart(0)
      setTrimEnd(total)
    }
    if (restoredPosterRef.current) {
      setPoster(restoredPosterRef.current)
      restoredPosterRef.current = null
    }
    if (total > 0) {
      const token = ++captureTokenRef.current
      void captureFrames(video, total, 8).then((result) => {
        if (token !== captureTokenRef.current) return
        setFrames(result)
        setCurrent(0)
        setPoster((previous) => previous ?? result[Math.floor(result.length / 2)] ?? null)
      })
    }
  }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      if (trimEnabled && video.currentTime >= trimEnd - 0.05) {
        try {
          video.currentTime = trimStart
        } catch {
          // Ignore a refused seek.
        }
      }
      void video.play().catch(() => setPlaying(false))
    } else {
      video.pause()
    }
  }

  const onVideoTime = () => {
    const video = videoRef.current
    if (!video) return
    if (trimEnabled && !video.paused && video.currentTime >= trimEnd - 0.03) {
      video.pause()
      try {
        video.currentTime = trimStart
      } catch {
        // Ignore a refused seek.
      }
      setCurrent(trimStart)
      return
    }
    setCurrent(video.currentTime)
  }

  const timeFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || duration <= 0) return 0
    const fraction = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
    return Math.round(fraction * duration * 10) / 10
  }

  const updateHandle = (which: 'start' | 'end', time: number) => {
    const video = videoRef.current
    if (which === 'start') {
      const next = Math.max(0, Math.min(time, trimEnd - 0.5))
      setTrimStart(next)
      if (video) {
        try {
          video.currentTime = next
        } catch {
          // Ignore a refused seek.
        }
      }
    } else {
      const next = Math.min(duration, Math.max(time, trimStart + 0.5))
      setTrimEnd(next)
      if (video) {
        try {
          video.currentTime = next
        } catch {
          // Ignore a refused seek.
        }
      }
    }
  }

  const onHandleKey = (which: 'start' | 'end', event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const step = (event.shiftKey ? 1 : 0.2) * (event.key === 'ArrowRight' ? 1 : -1)
    updateHandle(which, (which === 'start' ? trimStart : trimEnd) + step)
  }

  const handlePointerDown = (which: 'start' | 'end', event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragHandleRef.current = which
    updateHandle(which, timeFromClientX(event.clientX))
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const which = dragHandleRef.current
    if (!which) return
    updateHandle(which, timeFromClientX(event.clientX))
  }

  const handlePointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    dragHandleRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const pickCoverFrame = (frame: string) => {
    setPoster(frame)
    setCoverOpen(false)
  }

  const pickCurrentFrame = async () => {
    const video = videoRef.current
    if (!video) return
    const frame = captureCurrentFrame(video)
    if (!frame) {
      setError('Could not capture that frame. Pick one from the strip instead.')
      return
    }
    setPoster(frame)
    setCoverOpen(false)
  }

  const pickPhotoCover = async (entry: LocalFile) => {
    const data = (await imageToSmallDataUrl(entry.url, 320)) ?? MISSING_MEDIA_URL
    setCoverKey(entry.key)
    setPoster(data)
    setCoverOpen(false)
  }

  const coverPreview = poster ?? (isVideo ? null : files.find((entry) => entry.key === coverKey)?.url ?? files[0]?.url ?? null)

  const startPct = duration > 0 ? (trimStart / duration) * 100 : 0
  const endPct = duration > 0 ? (trimEnd / duration) * 100 : 100

  const close = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/')
  }

  const createShelfInline = () => {
    const clean = newShelfName.trim()
    if (!clean) return
    const id = actions.createCollection(clean)
    setSelectedShelves((previous) => [...previous, id])
    setNewShelfName('')
    setCreatingShelf(false)
    toast.show(`Shelf “${clean}” created`, { tone: 'success' })
  }

  const toggleShelf = (id: string) => {
    setSelectedShelves((previous) => (previous.includes(id) ? previous.filter((entry) => entry !== id) : [...previous, id]))
  }

  const toggleShape = (shape: ContentShape) => {
    if (community) return
    if (shape !== 'post' && !isVideo) return
    setShapes((previous) => {
      if (previous.includes(shape)) return previous.length === 1 ? previous : previous.filter((entry) => entry !== shape)
      return [...previous, shape]
    })
  }

  const toggleMood = (id: Mood) => {
    setMoods((previous) => {
      if (previous.includes(id)) return previous.filter((entry) => entry !== id)
      return previous.length >= 2 ? previous : [...previous, id]
    })
  }

  const saveWorkingDraft = async (): Promise<string | null> => {
    for (const entry of files) await putLocalFile(entry.key, entry.file)
    let draftPoster: string | null = editState?.coverDataUrl ?? poster ?? frames[Math.floor(frames.length / 2)] ?? null
    if (isVideo && !draftPoster && videoRef.current) draftPoster = captureCurrentFrame(videoRef.current)
    if (!isVideo && !draftPoster && files[0]) draftPoster = await imageToSmallDataUrl(files[0].url)
    const existing = draftId ? state.drafts.find((entry) => entry.id === draftId) : undefined
    const poll: Poll | null =
      postType === 'poll'
        ? { question: pollQuestion.trim(), options: pollOptions.map((label, index) => ({ id: `o${index}`, label: label.trim() })).filter((option) => option.label) }
        : null
    const qa: QaPost | null = postType === 'qa' ? { prompt: qaPrompt.trim() } : null
    const draft: Draft = {
      id: existing?.id ?? newId('dr'),
      kind,
      shapes: [...shapes],
      caption,
      visibility: visibility === 'followers' ? 'followers' : 'public',
      commentsEnabled,
      location: location.trim(),
      collectionIds: selectedShelves,
      mediaKeys: files.map((entry) => entry.key),
      mediaTypes: files.map((entry) => entry.type),
      posterDataUrl: draftPoster,
      soundId,
      mood: moods,
      trimStartSec: editState?.trimStartSec ?? trimStart,
      trimEndSec: editState?.trimEndSec || trimEnd,
      durationSec: isVideo && duration > 0 ? Math.max(0.1, Math.round(((editState?.trimEndSec || trimEnd) - (editState?.trimStartSec ?? trimStart)) * 10) / 10) : null,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      edit: editState ?? undefined,
      scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      poll,
      qa,
      replyToCommentId: replyCommentId ?? null,
      replyToHandle: replyCommentId ? replyHandle : null,
      replyToText: replyCommentId ? replyText.slice(0, 200) : null,
      replyToContentId: replyContentId ?? null,
      duetOfId: duetSource?.id ?? null,
      stitchOfId: stitchSource?.id ?? null,
      stitchStartSec: stitchSource ? stitchStart : undefined,
      stitchEndSec: stitchSource ? stitchEnd : undefined,
    }
    if (existing) {
      const stale = existing.mediaKeys.filter((key) => !files.some((entry) => entry.key === key))
      await Promise.all(stale.map((key) => deleteLocalFile(key)))
    }
    actions.addDraft(draft)
    return draft.id
  }

  const openEditor = async () => {
    if (files.length === 0 || busy) return
    setBusy('draft')
    setError(null)
    try {
      // Start the edit from the current trim and sound selection.
      const base: EditState = editState ?? {
        trimStartSec: trimStart,
        trimEndSec: trimEnd || duration,
        speed: 1,
        filter: 'original',
        filterStrength: 100,
        overlays: [],
        coverDataUrl: poster,
        soundStartSec: 0,
        soundVolume: 80,
        savedPositions: [],
        edited: true,
      }
      const next: EditState = { ...base, edited: true, trimStartSec: isVideo ? trimStart : 0, trimEndSec: isVideo ? trimEnd || duration : 0 }
      const id = await saveWorkingDraft()
      if (!id) throw new Error('no draft')
      // saveWorkingDraft reads the state from before this click, so write the fresh edit onto the draft.
      const saved = getState().drafts.find((entry) => entry.id === id)
      if (saved) actions.addDraft({ ...saved, edit: next, trimStartSec: next.trimStartSec, trimEndSec: next.trimEndSec })
      setEditState(next)
      navigate(`/studio/edit?draft=${id}`)
    } catch {
      setError('Could not open the editor. Check that this device allows local storage and try again.')
    } finally {
      setBusy(null)
    }
  }

  const handlePost = async () => {
    if (!canPost || busy) return
    setError(null)
    // Post option checks run before any encoding. Community posts go up as plain posts right away.
    const schedDate = !community && scheduledAt ? new Date(scheduledAt) : null
    if (schedDate && (!Number.isFinite(schedDate.getTime()) || schedDate.getTime() <= Date.now())) {
      setError('Pick a date and time in the future to schedule this post.')
      return
    }
    let poll: Poll | null = null
    if (postType === 'poll') {
      const question = pollQuestion.trim()
      const options = pollOptions.map((label) => label.trim()).filter(Boolean)
      if (!question) {
        setError('Add a poll question.')
        return
      }
      if (options.length < 2) {
        setError('A poll needs at least two answers.')
        return
      }
      poll = { question: question.slice(0, 120), options: options.slice(0, 4).map((label, index) => ({ id: `o${index}`, label: label.slice(0, 60) })) }
    }
    const qa: QaPost | null = postType === 'qa' ? { prompt: qaPrompt.trim().slice(0, 140) } : null
    setBusy('post')
    try {
      for (const entry of files) await putLocalFile(entry.key, entry.file)
      const id = newId('up')
      const stamp = new Date().toISOString()
      let finalPoster: string | null = poster ?? frames[Math.floor(frames.length / 2)] ?? null
      if (isVideo && !finalPoster && videoRef.current) finalPoster = captureCurrentFrame(videoRef.current)
      if (!isVideo && !finalPoster && files[0]) finalPoster = await imageToSmallDataUrl(files[0].url)
      const alt = (caption.trim().split('\n')[0] || 'Upload by you').slice(0, 100)

      // Publish the edited media, not the raw file: encode on this device, fall back to raw with a toast.
      const wantEdit = !!editState?.edited
      let encodeFailed = false
      let encodeFallbackMessage = ''
      const exportedFiles: Array<{ key: string; url: string; type: 'video' | 'image'; poster: string | null }> = []
      let outputSec: number | null = null
      if (wantEdit && editState) {
        setEncodeProgress(0)
        try {
          if (isVideo && videoFile) {
            const result = await encodeEditedVideo(videoFile.file, editState, {
              soundUrl: sound?.audioUrl ?? null,
              soundDurationSec: sound?.durationSec,
              onProgress: (percent) => setEncodeProgress(Math.min(99, Math.round(percent))),
            })
            const key = makeMediaKey('edit')
            await putLocalFile(key, new File([result.blob], key, { type: result.mime }))
            exportedFiles.push({ key, url: URL.createObjectURL(result.blob), type: 'video', poster: result.poster })
            outputSec = Math.max(0.1, Math.round(outputDuration(editState) * 10) / 10)
          } else {
            for (let index = 0; index < files.length; index += 1) {
              const entry = files[index]
              if (entry.type !== 'image') continue
              setEncodeProgress(Math.round((index / files.length) * 90))
              const result = await encodeEditedImage(entry.file, editState)
              const key = makeMediaKey('edit')
              await putLocalFile(key, new File([result.blob], key, { type: 'image/jpeg' }))
              exportedFiles.push({ key, url: URL.createObjectURL(result.blob), type: 'image', poster: result.poster })
            }
            setEncodeProgress(99)
          }
          if (exportedFiles.length === 0) throw new Error('nothing encoded')
          setEncodeProgress(100)
        } catch (encodeError) {
          // A failed encode or a file that did not stick must not leave stored files behind.
          const orphaned = exportedFiles.map((entry) => entry.key)
          encodeFailed = true
          exportedFiles.forEach((entry) => URL.revokeObjectURL(entry.url))
          exportedFiles.length = 0
          await Promise.all(orphaned.map((key) => deleteLocalFile(key)))
          encodeFallbackMessage = isQuotaError(encodeError)
            ? isVideo
              ? 'This device is out of storage space. Posted the original clip.'
              : 'This device is out of storage space. Posted the original photos.'
            : isVideo
              ? 'This browser could not encode the edit. Posted the original clip.'
              : 'This browser could not encode the edit. Posted the original photos.'
          setEncodeNote(encodeFallbackMessage)
        } finally {
          setEncodeProgress(null)
        }
      }

      let useExport = wantEdit && !encodeFailed && exportedFiles.length > 0
      // Never point a post at a key the store does not hold: read every exported file back first.
      // If one is gone, drop the export, remove what was written and post the raw file with the note.
      if (useExport) {
        const stored = await Promise.all(exportedFiles.map((entry) => hasLocalFile(entry.key)))
        if (stored.some((ok) => !ok)) {
          const lost = exportedFiles.map((entry) => entry.key)
          exportedFiles.forEach((entry) => URL.revokeObjectURL(entry.url))
          exportedFiles.length = 0
          useExport = false
          encodeFailed = true
          encodeFallbackMessage = isVideo
            ? 'This device did not keep the edited file. Posted the original clip.'
            : 'This device did not keep the edited files. Posted the original photos.'
          setEncodeNote(encodeFallbackMessage)
          await Promise.all(lost.map((key) => deleteLocalFile(key)))
        }
      }
      const posterFor = (entryPoster: string | null, index: number) => entryPoster ?? editState?.coverDataUrl ?? finalPoster ?? MISSING_MEDIA_URL ?? (index < 0 ? '' : null)
      const media: Media[] = useExport
        ? exportedFiles.map((entry, index) => ({
            id: `${id}_m${index}`,
            type: entry.type,
            url: entry.url,
            posterUrl: posterFor(entry.poster, index) ?? MISSING_MEDIA_URL,
            width: 0,
            height: 0,
            alt,
            storageKey: entry.key,
          }))
        : files.map((entry, index) => ({
            id: `${id}_m${index}`,
            type: entry.type,
            url: entry.url,
            posterUrl: posterFor(null, index) ?? MISSING_MEDIA_URL,
            width: 0,
            height: 0,
            alt,
            storageKey: entry.key,
          }))
      if (useExport) {
        for (const entry of exportedFiles) keepAliveRef.current.add(entry.url)
      }
      const firstLine = caption.trim().split('\n')[0].slice(0, 80)
      const trimmedDuration = Math.max(0.1, Math.round((trimEnd - trimStart) * 10) / 10)
      const clipShape = shapes.some((entry) => entry !== 'post')
      const isEditedVideo = useExport && isVideo
      const item: ContentItem = {
        id,
        kind,
        shapes: [...shapes],
        authorId: me.id,
        media,
        title: clipShape ? firstLine || 'New upload' : null,
        caption: caption.trim(),
        hashtags: extractHashtags(caption),
        mood: moods,
        durationSec: isVideo && duration > 0 ? (useExport && outputSec ? outputSec : trimmedDuration) : null,
        aspect: kind === 'short' ? '9:16' : kind === 'video' ? '16:9' : '1:1',
        topic: null,
        soundId: useExport && encodeFailed ? null : soundId,
        threadId: id,
        groupId: null,
        sourceItemId: null,
        communityId: community ? community.id : undefined,
        visibility: visibility === 'followers' ? 'followers' : 'public',
        createdAt: stamp,
        status: 'ready',
        location: location.trim() || null,
        commentsEnabled,
        scheduledAt: schedDate ? schedDate.toISOString() : null,
        poll,
        qa,
        replyToCommentId: replyCommentId ?? null,
        replyToHandle: replyCommentId ? replyHandle : null,
        replyToText: replyCommentId ? replyText.slice(0, 200) : null,
        replyToContentId: replyContentId ?? null,
        duetOfId: duetSource?.id ?? null,
        stitchOfId: stitchSource?.id ?? null,
        stitchStartSec: stitchSource ? Math.max(0, Math.min(stitchStart, stitchEnd - 0.5)) : undefined,
        stitchEndSec: stitchSource ? Math.max(stitchStart + 0.5, stitchEnd) : undefined,
        usedEditor: useExport,
        ...(isVideo && !isEditedVideo ? { trimStartSec: trimStart, trimEndSec: trimEnd } : {}),
      }
      for (const entry of files) keepAliveRef.current.add(entry.url)
      if (community) actions.addCommunityPost(item)
      else actions.addUpload(item)
      for (const shelfId of selectedShelves) actions.setSaveIn(id, shelfId, true)
      // Cleanup runs only after the post is saved, and only for keys nothing points at any more:
      // the saved post, every other draft and any kept media stay untouched.
      const kept = new Set<string>()
      for (const entry of media) if (entry.storageKey) kept.add(entry.storageKey)
      for (const entry of state.drafts) {
        if (entry.id === draftId) continue
        for (const key of entry.mediaKeys) kept.add(key)
      }
      const release = new Set<string>()
      if (useExport) {
        for (const entry of files) if (!kept.has(entry.key)) release.add(entry.key)
      }
      if (draftId) {
        const previousDraft = state.drafts.find((entry) => entry.id === draftId)
        if (previousDraft) {
          for (const key of previousDraft.mediaKeys) if (!kept.has(key)) release.add(key)
        }
        actions.removeDraft(draftId)
      }
      if (release.size > 0) await Promise.all([...release].map((key) => deleteLocalFile(key)))
      const openPath = community ? `/c/${community.slug}` : kind === 'video' ? `/watch/${id}` : kind === 'short' ? `/shorts/${id}` : `/p/${id}`
      if (community) {
        const mod = community.ownerId === state.sessionUserId || community.moderatorIds.includes(state.sessionUserId)
        toast.show(
          community.postApproval && !mod ? `Posted in ${community.name}. It waits for a moderator to approve it.` : `Posted in ${community.name}`,
          { tone: 'success' },
        )
        navigate(openPath)
      } else if (schedDate) {
        toast.show(`Scheduled for ${schedDate.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, {
          tone: 'success',
          action: { label: 'Scheduled', to: '/scheduled' },
        })
        navigate('/scheduled')
      } else {
        if (encodeFailed && encodeFallbackMessage) toast.show(encodeFallbackMessage, { tone: 'error', durationMs: 6000 })
        toast.show(shapes.length > 1 ? `Posted as ${shapes.map((entry) => SHAPE_LABEL[entry]).join(' + ')}` : 'Posted', {
          tone: 'success',
        })
        navigate(openPath)
      }
      setBusy(null)
    } catch (error) {
      setEncodeProgress(null)
      setError(
        isQuotaError(error)
          ? 'This device is out of storage space. Free some space, then try again.'
          : 'Could not save this post. Nothing was posted. Check that this device allows local storage and try again.',
      )
      setBusy(null)
    }
  }

  const saveDraft = async () => {
    if (files.length === 0 || busy) return
    setBusy('draft')
    setError(null)
    try {
      await saveWorkingDraft()
      toast.show('Saved to drafts', { tone: 'success', action: { label: 'Open', to: '/activity?view=drafts' } })
      navigate('/activity?view=drafts')
    } catch {
      setError('Could not save this draft. Check that this device allows local storage and try again.')
      setBusy(null)
    }
  }

  const editSummary = editState
    ? [
        ...(isVideo && (editState.trimStartSec > 0.05 || (editState.trimEndSec || duration) < duration - 0.05) ? ['trim'] : []),
        ...(isVideo && editState.speed !== 1 ? [`${editState.speed}x speed`] : []),
        ...(editState.filter !== 'original' ? [FILTERS.find((entry) => entry.id === editState.filter)?.label ?? 'filter'] : []),
        ...(editState.overlays.length > 0 ? [`${editState.overlays.length} text`] : []),
        ...(editState.coverDataUrl ? ['cover'] : []),
        ...(isVideo && soundId ? ['sound'] : []),
      ].join(' · ') || 'Studio opened'
    : ''
  const scheduleLabel = scheduledAt
    ? new Date(scheduledAt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : ''

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto grid h-10 w-full max-w-[760px] grid-cols-[44px_1fr_auto] items-center px-2 md:px-6">
          <IconButton label="Close create screen" onClick={close} className="text-text">
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
          <h1 className="truncate text-center text-title-1 text-text md:text-display">Create post</h1>
          <button
            type="button"
            onClick={() => void handlePost()}
            disabled={!canPost}
            className="inline-flex h-10 min-w-[52px] items-center justify-center rounded-sm px-2 text-body-strong font-semibold text-accent transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40"
          >
            {busy === 'post' ? (encodeProgress !== null ? `Encoding ${Math.round(Math.min(99, encodeProgress))}%` : 'Posting…') : 'Post'}
          </button>
        </div>
      </header>

      {community ? (
        <div className="mx-auto w-full max-w-[760px] px-4 pt-3 md:px-6">
          <div className="flex items-center gap-2.5 rounded-md border border-line bg-accent-soft px-3.5 py-2">
            <Users size={18} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-accent" />
            <p className="min-w-0 flex-1 text-body-sm text-text">
              Posting in <span className="font-semibold">{community.name}</span>
            </p>
            <button
              type="button"
              onClick={() => navigate(`/c/${community.slug}`)}
              className="inline-flex h-11 shrink-0 items-center rounded-sm px-2 text-body-sm font-semibold text-accent hover:underline"
            >
              Back to community
            </button>
          </div>
        </div>
      ) : null}

      {replyContentId || duetSource || stitchSource ? (
        <div className="mx-auto w-full max-w-[760px] px-4 pt-3 md:px-6">
          <div className="flex items-start gap-2.5 rounded-md border border-line bg-accent-soft px-3.5 py-3">
            <span className="mt-0.5 shrink-0 text-accent" aria-hidden="true">
              {replyContentId ? <MessageCircleQuestion size={18} strokeWidth={1.8} /> : duetSource ? <Users size={18} strokeWidth={1.8} /> : <Scissors size={18} strokeWidth={1.8} />}
            </span>
            <div className="min-w-0 flex-1">
              {replyContentId ? (
                <>
                  <p className="text-body-sm font-semibold text-text">Video reply to @{replyHandle || 'someone'}</p>
                  <p className="mt-0.5 line-clamp-2 break-words text-body-sm text-text-2">{replyText ? `“${replyText}”` : 'Their comment will be quoted with your reply.'}</p>
                </>
              ) : duetSource ? (
                <>
                  <p className="text-body-sm font-semibold text-text">Duet with @{repository.getUser(duetSource.authorId)?.handle ?? 'creator'}</p>
                  <p className="mt-0.5 line-clamp-2 text-body-sm text-text-2">{duetSource.title ?? (duetSource.caption.split('\n')[0] || 'Source video')} · plays side by side</p>
                </>
              ) : stitchSource ? (
                <>
                  <p className="text-body-sm font-semibold text-text">Stitch with @{repository.getUser(stitchSource.authorId)?.handle ?? 'creator'}</p>
                  <p className="mt-0.5 line-clamp-2 text-body-sm text-text-2">{stitchSource.title ?? (stitchSource.caption.split('\n')[0] || 'Source video')} · your clip plays after the segment</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    <label className="text-meta text-text-2">
                      Segment start (s)
                      <input
                        type="number"
                        min={0}
                        max={Math.max(0, stitchEnd - 0.5)}
                        step={0.5}
                        value={stitchStart}
                        onChange={(event) => setStitchStart(Math.max(0, Math.min(Number(event.target.value) || 0, stitchEnd - 0.5)))}
                        aria-label="Stitch segment start in seconds"
                        className="mt-1 block h-10 w-24 rounded-md border border-line bg-bg px-2 text-body-sm text-text tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                      />
                    </label>
                    <label className="text-meta text-text-2">
                      Segment end (s)
                      <input
                        type="number"
                        min={stitchStart + 0.5}
                        step={0.5}
                        value={stitchEnd}
                        onChange={(event) => setStitchEnd(Math.max(stitchStart + 0.5, Number(event.target.value) || 0))}
                        aria-label="Stitch segment end in seconds"
                        className="mt-1 block h-10 w-24 rounded-md border border-line bg-bg px-2 text-body-sm text-text tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                      />
                    </label>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept="video/*,image/*"
        multiple
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          if (event.target.files) handleFiles(Array.from(event.target.files))
          event.target.value = ''
        }}
      />

      <div className="mx-auto w-full max-w-[760px] px-4 pb-32 pt-3 md:px-6 md:pt-6">
        {files.length === 0 ? (
          <button
            type="button"
            onClick={openPicker}
            onDragOver={(event: DragEvent<HTMLButtonElement>) => {
              event.preventDefault()
              setDragOver(true)
            }}
            onDragEnter={(event: DragEvent<HTMLButtonElement>) => {
              event.preventDefault()
              setDragOver(true)
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event: DragEvent<HTMLButtonElement>) => {
              event.preventDefault()
              setDragOver(false)
              handleFiles(Array.from(event.dataTransfer.files))
            }}
            className={cn(
              'flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed px-6 text-center transition-colors duration-[120ms] ease-out md:aspect-video',
              dragOver ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface-2 hover:border-text-3',
            )}
          >
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-accent-soft text-accent">
              <ImageUp size={20} strokeWidth={1.8} />
            </span>
            <span className="text-body-strong font-semibold text-text">Select video or photo</span>
            <span className="max-w-[320px] text-meta text-text-2">
              MP4, WebM or MOV up to 50 MB. Up to 10 photos, 10 MB each. Drag and drop works on desktop.
            </span>
          </button>
        ) : isVideo && videoFile ? (
          <div className="overflow-hidden rounded-md border border-line bg-bg">
            <div className="relative aspect-video w-full bg-scrim-strong">
              <video
                key={videoFile.key}
                ref={videoRef}
                src={videoFile.url}
                poster={poster ?? undefined}
                playsInline
                muted
                preload="auto"
                className="size-full object-contain"
                onLoadedMetadata={onVideoMeta}
                onTimeUpdate={onVideoTime}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
              />
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playing ? 'Pause preview' : 'Play preview'}
                className={cn(
                  'absolute inset-0 grid place-items-center transition-colors duration-[120ms]',
                  playing ? 'bg-transparent' : 'bg-scrim-strong/30 text-on-accent',
                )}
              >
                {!playing ? (
                  <span className="grid size-10 place-items-center rounded-full bg-scrim-strong/70">
                    <CirclePlay size={22} strokeWidth={1.6} aria-hidden="true" />
                  </span>
                ) : null}
              </button>
            </div>

            <div className="px-3 pb-3 pt-2.5">
              {duration > 0 ? (
                <>
                  {/* The strip clips the frames and the shade; the two trim handles sit outside the clip so the full grab area stays visible at 0% and 100%. */}
                  <div ref={trackRef} className="relative h-10 w-full touch-none select-none rounded-sm bg-surface-2">
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-sm">
                    <div className="absolute inset-0 flex">
                      {frames.map((frame, index) => (
                        <img key={index} src={frame} alt="" decoding="async" draggable={false} className="h-full min-w-0 flex-1 object-cover" />
                      ))}
                    </div>
                    {trimEnabled ? (
                      <>
                        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-scrim-strong/60" style={{ width: `${startPct}%` }} />
                        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 bg-scrim-strong/60" style={{ width: `${100 - endPct}%` }} />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 border-x-2 border-on-accent"
                          style={{ left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }}
                        />
                      </>
                    ) : null}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-on-accent"
                      style={{ left: `${Math.min(100, Math.max(0, duration > 0 ? (current / duration) * 100 : 0))}%` }}
                    />
                    </div>
                    {trimEnabled ? (
                      <>
                        <button
                          type="button"
                          role="slider"
                          aria-label="Trim start"
                          aria-valuemin={0}
                          aria-valuemax={Math.round(trimEnd * 10) / 10}
                          aria-valuenow={Math.round(trimStart * 10) / 10}
                          aria-valuetext={formatDuration(trimStart)}
                          onPointerDown={(event) => handlePointerDown('start', event)}
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          onPointerCancel={handlePointerUp}
                          onKeyDown={(event) => onHandleKey('start', event)}
                          className="absolute inset-y-0 z-10 grid w-7 -translate-x-1/2 cursor-ew-resize touch-none place-items-center focus-visible:outline-none"
                          style={{ left: `${startPct}%` }}
                        >
                          <span aria-hidden="true" className="pointer-events-none grid h-10 w-2 place-items-center rounded-sm border border-line-strong bg-bg">
                            <span className="h-4 w-0.5 rounded-full bg-text-3" />
                          </span>
                        </button>
                        <button
                          type="button"
                          role="slider"
                          aria-label="Trim end"
                          aria-valuemin={Math.round(trimStart * 10) / 10}
                          aria-valuemax={Math.round(duration * 10) / 10}
                          aria-valuenow={Math.round(trimEnd * 10) / 10}
                          aria-valuetext={formatDuration(trimEnd)}
                          onPointerDown={(event) => handlePointerDown('end', event)}
                          onPointerMove={handlePointerMove}
                          onPointerUp={handlePointerUp}
                          onPointerCancel={handlePointerUp}
                          onKeyDown={(event) => onHandleKey('end', event)}
                          className="absolute inset-y-0 z-10 grid w-7 -translate-x-1/2 cursor-ew-resize touch-none place-items-center focus-visible:outline-none"
                          style={{ left: `${endPct}%` }}
                        >
                          <span aria-hidden="true" className="pointer-events-none grid h-10 w-2 place-items-center rounded-sm border border-line-strong bg-bg">
                            <span className="h-4 w-0.5 rounded-full bg-text-3" />
                          </span>
                        </button>
                      </>
                    ) : null}
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <IconButton label={playing ? 'Pause' : 'Play'} onClick={togglePlay} variant="tonal" size="sm" className="size-9">
                      {playing ? <Pause size={16} strokeWidth={2} aria-hidden="true" /> : <Play size={16} strokeWidth={2} fill="currentColor" aria-hidden="true" />}
                    </IconButton>
                    <p className="min-w-0 flex-1 text-meta tabular-nums text-text-2" aria-live="polite">
                      {trimEnabled
                        ? `Trim ${formatDuration(trimStart)} – ${formatDuration(trimEnd)} · ${formatDuration(Math.max(0, trimEnd - trimStart))}`
                        : `${formatDuration(current)} / ${formatDuration(duration)}`}
                    </p>
                    <button type="button" onClick={openPicker} className="text-meta font-semibold text-accent hover:underline">
                      Replace video
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-meta text-text-2">Loading preview…</p>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-3 pb-2">
              <p className="text-meta text-text-2">
                {files.length} {files.length === 1 ? 'photo' : 'photos'} · drag to reorder
              </p>
              <button type="button" onClick={openPicker} className="text-meta font-semibold text-accent hover:underline">
                Add photos
              </button>
            </div>
            <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Selected photos">
              {files.map((entry, index) => (
                <li
                  key={entry.key}
                  data-photo-index={index}
                  onPointerDown={(event) => onPhotoPointerDown(event, index)}
                  className={cn(
                    'relative aspect-square w-24 shrink-0 cursor-grab touch-none select-none overflow-hidden rounded-sm border border-line bg-surface-2 active:cursor-grabbing md:w-28',
                    draggingIndex === index && 'opacity-60',
                  )}
                >
                  <img src={entry.url} alt={`Photo ${index + 1}`} decoding="async" draggable={false} className="size-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => removePhoto(entry.key)}
                    className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-scrim-strong/70 text-on-accent transition-colors duration-[120ms] hover:bg-scrim-strong"
                  >
                    <X size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                  {entry.key === (coverKey ?? files[0]?.key) ? (
                    <span className="pointer-events-none absolute bottom-1 left-1 rounded-xs bg-scrim-strong/70 px-1 py-0.5 text-micro font-medium leading-3 text-on-accent">
                      Cover
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        )}

        {error ? (
          <p role="alert" className="mt-3 text-meta text-danger">
            {error}
          </p>
        ) : null}

        {encodeNote ? (
          <p role="status" className="mt-3 rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-meta text-text-2">
            {encodeNote}
          </p>
        ) : null}

        {files.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
              <Scissors size={17} strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body-sm font-semibold text-text">{editState?.edited ? 'Edited in the studio' : 'Edit before posting'}</p>
              <p className="truncate text-meta text-text-2">{editState?.edited ? editSummary : isVideo ? 'Trim, speed, filters, text, cover and sound.' : 'Filters, text overlays and cover.'}</p>
            </div>
            <Button variant="secondary" size="sm" className="h-10" onClick={() => void openEditor()} disabled={busy !== null}>
              <PenLine size={15} aria-hidden="true" />
              {editState?.edited ? 'Edit again' : 'Open editor'}
            </Button>
          </div>
        ) : null}

        {files.length > 0 ? (
          <>
            <div className="mt-3 flex gap-3">
              <div className="min-w-0 flex-1">
                {/* The @ and # list floats over the fields below, so closing it on blur never shifts a chip under a finger. */}
                <div className="relative">
                <textarea
                  ref={captionRef}
                  value={caption}
                  onChange={onCaptionChange}
                  onClick={refreshSuggest}
                  onKeyUp={(event) => {
                    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') refreshSuggest()
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && suggest) {
                      event.stopPropagation()
                      setSuggest(null)
                    }
                  }}
                  onBlur={() => setSuggest(null)}
                  rows={3}
                  maxLength={CAPTION_MAX}
                  placeholder="Write a caption. Add @ to mention someone or # for tags."
                  aria-label="Caption"
                  className="min-h-[92px] w-full resize-y rounded-md border border-line bg-surface-2 px-3.5 py-2.5 text-body text-text placeholder:text-text-3"
                />
                {suggest && suggestions.length > 0 ? (
                  <ul
                    role="listbox"
                    aria-label={suggest.type === '@' ? 'People' : 'Tags'}
                    className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-md border border-line bg-surface"
                  >
                    {suggestions.map((entry) => (
                      <li key={entry.key}>
                        <button
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => pickSuggestion(entry.label)}
                          className="flex h-10 w-full items-center gap-2 px-3 text-left text-body-sm transition-colors duration-[120ms] hover:bg-surface-2"
                        >
                          <span className="shrink-0 font-medium text-text">{entry.label}</span>
                          <span className="min-w-0 flex-1 truncate text-meta text-text-2">{entry.sub}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-meta text-text-2">Tap a tag to add it. Type @ or # for suggestions.</p>
                  <p className={cn('shrink-0 text-meta tabular-nums', caption.length >= CAPTION_MAX * 0.9 ? 'text-danger' : 'text-text-2')}>
                    {caption.length}/{CAPTION_MAX}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCoverOpen(true)}
                aria-label="Choose cover"
                className="relative block aspect-[3/4] w-[72px] shrink-0 overflow-hidden rounded-sm border border-line bg-surface-2 transition-colors duration-[120ms] hover:border-line-strong md:w-[84px]"
              >
                {coverPreview ? (
                  <img src={coverPreview} alt="" decoding="async" className="size-full object-cover" />
                ) : (
                  <span className="grid size-full place-items-center text-text-3" aria-hidden="true">
                    <ImageIcon size={18} strokeWidth={1.8} />
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-scrim-strong/70 px-1 py-0.5 text-center text-micro font-medium leading-4 text-on-accent">
                  Cover
                </span>
              </button>
            </div>

            {tagSuggestions.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Hashtag suggestions">
                {tagSuggestions.map((tag) => {
                  const active = new RegExp(`#${escapeRegExp(tag.tag)}(?![\\p{L}\\p{N}_])`, 'iu').test(caption)
                  return (
                    <Chip key={tag.tag} selected={active} onClick={() => toggleTag(tag.tag)} className="h-7 px-2.5">
                      #{tag.tag}
                    </Chip>
                  )
                })}
              </div>
            ) : null}

            <section className="mt-5" aria-label="Post type">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1.5 text-meta text-text-3">Post type</span>
                <Chip selected={postType === 'post'} onClick={() => setPostType('post')}>
                  Post
                </Chip>
                <Chip selected={postType === 'poll'} onClick={() => setPostType('poll')}>
                  Poll
                </Chip>
                <Chip selected={postType === 'qa'} onClick={() => setPostType('qa')}>
                  Q&amp;A
                </Chip>
              </div>
              {postType === 'poll' ? (
                <div className="mt-2.5 flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                  <label htmlFor="poll-question" className="text-meta font-medium text-text">
                    Poll question
                  </label>
                  <input
                    id="poll-question"
                    value={pollQuestion}
                    onChange={(event) => setPollQuestion(event.target.value)}
                    maxLength={120}
                    placeholder="e.g. Which one should I post next?"
                    className="h-10 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                  />
                  {pollOptions.map((option, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        value={option}
                        onChange={(event) => setPollOptions((previous) => previous.map((entry, entryIndex) => (entryIndex === index ? event.target.value : entry)))}
                        maxLength={60}
                        placeholder={`Option ${index + 1}`}
                        aria-label={`Poll option ${index + 1}`}
                        className="h-10 min-w-0 flex-1 rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                      />
                      {pollOptions.length > 2 ? (
                        <button
                          type="button"
                          aria-label={`Remove option ${index + 1}`}
                          onClick={() => setPollOptions((previous) => previous.filter((_, entryIndex) => entryIndex !== index))}
                          className="grid size-9 shrink-0 place-items-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
                        >
                          <X size={17} strokeWidth={1.8} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                  {pollOptions.length < 4 ? (
                    <Button type="button" variant="ghost" size="sm" className="h-10 w-fit" onClick={() => setPollOptions((previous) => [...previous, ''])}>
                      Add option
                    </Button>
                  ) : null}
                  <p className="text-meta text-text-2">One vote per person on this device. Results show after voting.</p>
                </div>
              ) : null}
              {postType === 'qa' ? (
                <div className="mt-2.5 flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
                  <label htmlFor="qa-prompt" className="text-meta font-medium text-text">
                    Question prompt
                  </label>
                  <input
                    id="qa-prompt"
                    value={qaPrompt}
                    onChange={(event) => setQaPrompt(event.target.value)}
                    maxLength={140}
                    placeholder="e.g. Ask me anything about film photography"
                    className="h-10 w-full rounded-md border border-line bg-surface-2 px-3 text-body-sm text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                  />
                  <p className="text-meta text-text-2">People type a question in the box on your post. You answer in the comments or with a video reply.</p>
                </div>
              ) : null}
              {postType === 'post' ? <p className="mt-1.5 text-meta text-text-2">Poll adds a vote to this post. Q&amp;A adds a question box.</p> : null}
            </section>

            <div className="mt-5 flex flex-col divide-y divide-line border-y border-line">
              <FieldRow label="Post as">
                {SHAPE_OPTIONS.map((option) => (
                  <Chip
                    key={option}
                    selected={shapes.includes(option)}
                    disabled={option !== 'post' && !isVideo}
                    onClick={() => toggleShape(option)}
                  >
                    {SHAPE_LABEL[option]}
                  </Chip>
                ))}
                <span className="w-full text-meta text-text-2">
                  {isVideo
                    ? 'Pick one or more. One upload, one caption: each shape shows in its own feeds.'
                    : 'Photos post as a post. Add a video to post as a Short or a Video too.'}
                </span>
              </FieldRow>
              <div className="flex flex-col gap-2 py-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1.5 text-meta text-text-3">Mood</span>
                  {MOODS.map((entry) => (
                    <Chip key={entry.id} selected={moods.includes(entry.id)} onClick={() => toggleMood(entry.id)}>
                      {entry.label}
                    </Chip>
                  ))}
                </div>
                <p className="text-meta text-text-2">Pick up to two. The post then shows in these mood feeds on Home and in the Mood pages.</p>
              </div>
              <FieldRow label="Visibility">
                <Chip selected={visibility === 'public'} onClick={() => setVisibility('public')}>
                  Everyone
                </Chip>
                <Chip selected={visibility === 'followers'} onClick={() => setVisibility('followers')}>
                  Followers
                </Chip>
              </FieldRow>
              <FieldRow label="Comments">
                <button
                  type="button"
                  role="switch"
                  aria-checked={commentsEnabled}
                  aria-label="Allow comments"
                  onClick={() => setCommentsEnabled((previous) => !previous)}
                  className={cn(
                    'relative h-6 w-10 shrink-0 rounded-sm border transition-colors duration-[120ms] ease-out',
                    commentsEnabled ? 'border-accent-fill bg-accent-fill' : 'border-line-strong bg-surface-2',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute left-0.5 top-0.5 size-[18px] rounded-full transition-transform duration-[120ms] ease-out',
                      commentsEnabled ? 'translate-x-5 bg-on-accent' : 'translate-x-0 bg-text-3',
                    )}
                  />
                </button>
                <span className="text-meta text-text-2">{commentsEnabled ? 'On, anyone can comment' : 'Off, comments are closed'}</span>
              </FieldRow>
              <FieldRow label="Schedule">
                <button
                  type="button"
                  onClick={() => setScheduleOpen(true)}
                  aria-label={scheduledAt ? `Scheduled for ${scheduleLabel}. Change schedule` : 'Schedule post'}
                  className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-sm border border-line bg-surface-2 px-2 text-left transition-colors duration-[120ms] ease-out hover:border-line-strong focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <CalendarClock size={16} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-text-2" />
                  <span className="min-w-0 flex-1 truncate text-body-sm text-text">{scheduledAt ? `Goes live ${scheduleLabel}` : 'Post now'}</span>
                  <span className="shrink-0 text-meta font-semibold text-accent">{scheduledAt ? 'Change' : 'Schedule'}</span>
                </button>
              </FieldRow>
              {scheduledAt ? (
                <p className="-mt-2 pb-3 text-meta text-text-3">
                  Local only: goes live on this device when Vela is open, or next opened after that time.{' '}
                  <button type="button" onClick={() => navigate('/scheduled')} className="font-semibold text-accent hover:underline">
                    Scheduled posts
                    <ChevronRight size={13} aria-hidden="true" className="inline" />
                  </button>
                </p>
              ) : null}
              <FieldRow label="Sound">
                <button
                  type="button"
                  onClick={() => setSoundOpen(true)}
                  aria-label={sound ? `Sound: ${sound.title} by ${sound.artist}. Change sound` : 'Add sound'}
                  className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-sm border border-line bg-surface-2 px-2 text-left transition-colors duration-[120ms] ease-out hover:border-line-strong focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {sound ? (
                    <img src={sound.coverUrl} alt="" width={28} height={28} loading="lazy" decoding="async" className="size-7 shrink-0 rounded-xs border border-line object-cover" />
                  ) : (
                    <span className="grid size-7 shrink-0 place-items-center rounded-xs border border-line bg-surface text-text-2" aria-hidden="true">
                      <Music size={14} strokeWidth={1.8} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-body-sm text-text">
                    {sound ? `${sound.title} · ${sound.artist}` : 'Original audio'}
                  </span>
                  <span className="shrink-0 text-meta font-semibold text-accent">{sound ? 'Change' : 'Add sound'}</span>
                </button>
              </FieldRow>
              <FieldRow label="Location">
                <Input
                  icon={MapPin}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={60}
                  placeholder="Add a location"
                  aria-label="Location"
                  className="h-10"
                  wrapperClassName="min-w-0 flex-1"
                />
              </FieldRow>
            </div>

            <section className="mt-5" aria-label="Add to shelf">
              <h2 className="text-meta font-medium text-text">Add to shelf</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {state.collections.map((collection) => (
                  <Chip key={collection.id} selected={selectedShelves.includes(collection.id)} onClick={() => toggleShelf(collection.id)}>
                    {collection.name}
                  </Chip>
                ))}
                {!creatingShelf ? <Chip onClick={() => setCreatingShelf(true)}>New shelf</Chip> : null}
              </div>
              {creatingShelf ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    createShelfInline()
                  }}
                  className="mt-3 flex items-end gap-2"
                >
                  <Input
                    label="New shelf name"
                    value={newShelfName}
                    onChange={(event) => setNewShelfName(event.target.value)}
                    maxLength={24}
                    placeholder="e.g. Weekend watch"
                    wrapperClassName="min-w-0 flex-1"
                  />
                  <Button type="submit" disabled={!newShelfName.trim()}>
                    Create
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setCreatingShelf(false)
                      setNewShelfName('')
                    }}
                  >
                    Cancel
                  </Button>
                </form>
              ) : null}
            </section>
          </>
        ) : null}
      </div>

      {files.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg md:pl-[76px] xl:pl-[232px]">
          <div className="mx-auto w-full max-w-[760px] px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 md:px-6">
            {encodeProgress !== null ? (
              <div className="pb-2.5" role="status" aria-live="polite">
                <p className="mb-1 text-meta text-text-2">
                  Encoding the edit on this device… {Math.round(Math.min(99, encodeProgress))}%
                </p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-accent-fill transition-[width] duration-200" style={{ width: `${Math.max(3, Math.min(100, encodeProgress))}%` }} />
                </div>
              </div>
            ) : null}
            <div className="flex gap-2">
              <Button variant="outline" className="min-w-0 flex-1" disabled={busy !== null} onClick={() => void saveDraft()}>
                {busy === 'draft' ? 'Saving…' : 'Save to drafts'}
              </Button>
              <Button variant="primary" className="min-w-0 flex-1" disabled={!canPost} onClick={() => void handlePost()}>
                {busy === 'post' ? (encodeProgress !== null ? `Encoding ${Math.round(Math.min(99, encodeProgress))}%` : 'Posting…') : 'Post'}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <Sheet
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        title="Schedule post"
        description="Local only: the post goes live on this device when Vela is open, or the next time you open it after this time."
      >
        <div className="flex flex-col gap-3 pt-1">
          <label className="block">
            <span className="mb-1 block text-meta text-text-2">Date and time</span>
            <input
              type="datetime-local"
              value={scheduledAt}
              min={localInputValue(new Date().toISOString())}
              onChange={(event) => setScheduledAt(event.target.value)}
              aria-label="Schedule date and time"
              className="h-10 w-full rounded-md border border-line bg-surface-2 px-3 text-body text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
            />
          </label>
          <p className="text-meta text-text-2">Scheduled posts stay out of every feed until then. Edit or cancel them any time in Scheduled posts.</p>
          <Button
            type="button"
            className="w-full"
            disabled={!scheduledAt}
            onClick={() => {
              const date = new Date(scheduledAt)
              if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
                toast.show('Pick a time in the future', { tone: 'error' })
                return
              }
              setScheduleOpen(false)
              toast.show(`Scheduled for ${date.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`, {
                tone: 'success',
                action: { label: 'Scheduled', to: '/scheduled' },
              })
            }}
          >
            Schedule
          </Button>
          {scheduledAt ? (
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={() => {
                setScheduledAt('')
                setScheduleOpen(false)
              }}
            >
              Post now instead
            </Button>
          ) : null}
        </div>
      </Sheet>

      <SoundPickerSheet
        open={soundOpen}
        onClose={() => setSoundOpen(false)}
        selectedId={soundId}
        onSelect={(next) => {
          setSoundId(next)
          setSoundOpen(false)
        }}
      />

      <Sheet open={coverOpen} onClose={() => setCoverOpen(false)} title="Choose cover">
        {isVideo ? (
          <>
            <Button variant="secondary" className="w-full" onClick={() => void pickCurrentFrame()}>
              Use current frame
            </Button>
            {frames.length > 0 ? (
              <ul className="mt-3 grid grid-cols-4 gap-1.5">
                {frames.map((frame, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      aria-label={`Cover frame ${index + 1}`}
                      aria-pressed={poster === frame}
                      onClick={() => pickCoverFrame(frame)}
                      className={cn(
                        'block aspect-[4/3] w-full overflow-hidden rounded-sm border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                        poster === frame ? 'border-accent outline-2 -outline-offset-2 outline-accent' : 'border-line',
                      )}
                    >
                      <img src={frame} alt="" decoding="async" className="size-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-meta text-text-2">Frames are still loading. Use the current frame instead.</p>
            )}
          </>
        ) : (
          <ul className="grid grid-cols-3 gap-1.5">
            {files.map((entry, index) => (
              <li key={entry.key}>
                <button
                  type="button"
                  aria-label={`Cover photo ${index + 1}`}
                  aria-pressed={coverKey === entry.key}
                  onClick={() => void pickPhotoCover(entry)}
                  className={cn(
                    'block aspect-square w-full overflow-hidden rounded-sm border focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                    (coverKey ?? files[0]?.key) === entry.key ? 'border-accent outline-2 -outline-offset-2 outline-accent' : 'border-line',
                  )}
                >
                  <img src={entry.url} alt="" decoding="async" className="size-full object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  )
}
