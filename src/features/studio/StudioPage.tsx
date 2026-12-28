import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  Check,
  CirclePlay,
  Gauge,
  Image as ImageIcon,
  ImageUp,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import { getLocalFile } from '../../lib/localMedia'
import { actions, getState } from '../../store/appStore'
import type { Draft, EditState, SavedPosition, TextOverlay } from '../../types/models'
import { SoundPickerSheet } from '../sounds/SoundPickerSheet'
import { filterCss, FILTERS, OVERLAY_COLORS } from './filters'
import { outputDuration, renderFrameCover } from './encode'

type Tool = 'trim' | 'speed' | 'filter' | 'text' | 'cover' | 'sound'

const SPEEDS = [0.5, 1, 1.5, 2]
const MAX_OVERLAYS = 4
const OVERLAY_START_SIZE = 22

interface StudioFile {
  key: string
  type: 'video' | 'image'
  url: string
  blob: Blob
}

function defaultEdit(draft: Draft): EditState {
  return (
    draft.edit ?? {
      trimStartSec: 0,
      trimEndSec: draft.trimEndSec || 0,
      speed: 1,
      filter: 'original',
      filterStrength: 100,
      overlays: [],
      coverDataUrl: draft.posterDataUrl,
      soundStartSec: 0,
      soundVolume: 80,
      savedPositions: [],
      edited: true,
    }
  )
}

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
    const timer = window.setTimeout(() => finish(false), 1400)
    video.addEventListener('seeked', onSeeked, { once: true })
    try {
      video.currentTime = time
    } catch {
      finish(false)
    }
  })
}

async function captureStrip(video: HTMLVideoElement, duration: number, count: number): Promise<string[]> {
  const width = 240
  const ratio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoHeight / video.videoWidth : 16 / 9
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.max(1, Math.min(426, Math.round(width * ratio)))
  const context = canvas.getContext('2d')
  if (!context) return []
  const wasTime = video.currentTime
  const frames: string[] = []
  for (let index = 0; index < count; index += 1) {
    const time = (duration * (index + 0.5)) / count
    const ok = await seekVideo(video, time)
    if (!ok) break
    try {
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      frames.push(canvas.toDataURL('image/jpeg', 0.66))
    } catch {
      break
    }
  }
  try {
    video.currentTime = wasTime
  } catch {
    // Ignore a refused seek.
  }
  return frames
}

function imageToSmallDataUrl(url: string, size = 320): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => {
      try {
        const nw = image.naturalWidth || size
        const nh = image.naturalHeight || size
        const scale = Math.min(1, size / Math.max(nw, nh))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(nw * scale))
        canvas.height = Math.max(1, Math.round(nh * scale))
        const context = canvas.getContext('2d')
        if (!context) return resolve(null)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.76))
      } catch {
        resolve(null)
      }
    }
    image.onerror = () => resolve(null)
    image.src = url
  })
}

function ToolButton({ active, label, icon: Icon, onClick }: { active: boolean; label: string; icon: typeof Scissors; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'flex h-12 min-w-[50px] flex-1 shrink-0 flex-col items-center justify-center gap-0.5 rounded-sm px-1 text-[11px] font-medium leading-3 transition-colors duration-[120ms]',
        active ? 'bg-accent-soft text-accent' : 'text-text-2 hover:bg-surface-2 hover:text-text',
      )}
    >
      <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
      {label}
    </button>
  )
}

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  valueText,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (next: number) => void
  valueText?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-meta text-text-2">
        <span>{label}</span>
        <span className="tabular-nums text-text">{valueText ?? Math.round(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-8 w-full cursor-pointer accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
      />
    </label>
  )
}

/**
 * The studio: a CapCut-lite editor that opens on a draft (handed over by Create post) and saves
 * the whole edit back to the draft. Video: trim with filmstrip, speed, eight filters with strength,
 * draggable timed text overlays, cover picker and sound with start offset and volume.
 * Photos: filter, text overlays and cover. Export happens on Post in Create post.
 */
export function StudioPage() {
  usePageTitle('Edit')
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const draftId = params.get('draft')

  const [draft, setDraft] = useState<Draft | null | undefined>(undefined)
  const [files, setFiles] = useState<StudioFile[]>([])
  const [edit, setEditState] = useState<EditState | null>(null)
  const [savedEdit, setSavedEdit] = useState<EditState | null>(null)
  const [tool, setTool] = useState<Tool>('trim')
  const [discardOpen, setDiscardOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  // Video preview state
  const [duration, setDuration] = useState(0)
  const [current, setCurrent] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [frames, setFrames] = useState<string[]>([])
  const [dims, setDims] = useState({ w: 0, h: 0 })

  // Text overlay state
  const [selectedOverlay, setSelectedOverlay] = useState<string | null>(null)
  const [undoStack, setUndoStack] = useState<TextOverlay[][]>([])
  const [dragOverlay, setDragOverlay] = useState<string | null>(null)
  const dragRef = useRef<{ id: string; startX: number; startY: number; originX: number; originY: number; x: number; y: number } | null>(null)

  // Sound picker
  const [soundOpen, setSoundOpen] = useState(false)
  const [soundId, setSoundId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const dragHandleRef = useRef<'start' | 'end' | null>(null)
  const frameTokenRef = useRef(0)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const stageOuterRef = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState({ w: 320, h: 320 })

  const videoFile = files.find((entry) => entry.type === 'video')
  const isVideo = !!videoFile
  const photoFile = files.find((entry) => entry.type === 'image')
  const sound = soundId ? SOUNDS_BY_ID[soundId] : undefined
  const dirty = useMemo(() => JSON.stringify(edit) !== JSON.stringify(savedEdit), [edit, savedEdit])

  // Load the draft and its files once.
  useEffect(() => {
    if (!draftId) {
      setDraft(null)
      return
    }
    const found = getState().drafts.find((entry) => entry.id === draftId)
    if (!found) {
      setDraft(null)
      return
    }
    setDraft(found)
    setSoundId(found.soundId ?? null)
    const initial = { ...defaultEdit(found), edited: true }
    setEditState(initial)
    setSavedEdit(initial)
    let cancelled = false
    const loaded: StudioFile[] = []
    void (async () => {
      for (let index = 0; index < found.mediaKeys.length; index += 1) {
        const key = found.mediaKeys[index]
        const blob = await getLocalFile(key).catch(() => undefined)
        if (blob) loaded.push({ key, type: found.mediaTypes[index] ?? (blob.type.startsWith('video/') ? 'video' : 'image'), url: URL.createObjectURL(blob), blob })
      }
      if (cancelled) {
        loaded.forEach((entry) => URL.revokeObjectURL(entry.url))
        return
      }
      setFiles(loaded)
    })()
    return () => {
      cancelled = true
      loaded.forEach((entry) => URL.revokeObjectURL(entry.url))
    }
  }, [draftId])

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  // Fit the stage inside its box at the media's own aspect ratio.
  useEffect(() => {
    const node = stageOuterRef.current
    if (!node) return
    const ratio = dims.w > 0 && dims.h > 0 ? dims.w / dims.h : 1
    const fit = () => {
      const rect = node.getBoundingClientRect()
      let w = rect.width
      let h = w / ratio
      if (h > rect.height) {
        h = rect.height
        w = h * ratio
      }
      setStage({ w: Math.max(1, Math.floor(w)), h: Math.max(1, Math.floor(h)) })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(node)
    return () => observer.disconnect()
  }, [dims, isVideo])

  const updateEdit = useCallback((patch: Partial<EditState>) => {
    setEditState((prev) => (prev ? { ...prev, ...patch } : prev))
  }, [])

  const updateOverlays = useCallback((next: TextOverlay[], remember = true) => {
    setEditState((prev) => {
      if (!prev) return prev
      if (remember) setUndoStack((stack) => [...stack.slice(-19), prev.overlays])
      return { ...prev, overlays: next }
    })
  }, [])

  const onVideoMeta = () => {
    const video = videoRef.current
    if (!video || !edit) return
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0
    setDuration(total)
    setDims({ w: video.videoWidth || 16, h: video.videoHeight || 9 })
    const end = edit.trimEndSec > 0 && edit.trimEndSec <= total + 0.05 ? edit.trimEndSec : total
    const start = Math.min(edit.trimStartSec, Math.max(0, end - 0.5))
    updateEdit({ trimStartSec: start, trimEndSec: end })
    setSavedEdit((prev) => (prev ? { ...prev, trimStartSec: start, trimEndSec: end } : prev))
    const token = ++frameTokenRef.current
    void captureStrip(video, total, 8).then((result) => {
      if (token !== frameTokenRef.current) return
      setFrames(result)
    })
  }

  // Photo dimensions for the stage.
  useEffect(() => {
    if (isVideo || !photoFile) return
    const image = new Image()
    image.onload = () => setDims({ w: image.naturalWidth || 1, h: image.naturalHeight || 1 })
    image.src = photoFile.url
  }, [isVideo, photoFile])

  // Sound preview element follows the picked sound.
  useEffect(() => {
    audioRef.current?.pause()
    audioRef.current = null
    if (!sound) return
    const audio = new Audio(sound.audioUrl)
    audio.loop = true
    audio.preload = 'auto'
    audioRef.current = audio
    return () => {
      audio.pause()
      audioRef.current = null
    }
  }, [sound])

  useEffect(
    () => () => {
      audioRef.current?.pause()
    },
    [],
  )

  if (draft === undefined) return <div className="min-h-dvh bg-bg" />
  if (!draft || !edit) {
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 py-12">
        <EmptyState
          icon={Scissors}
          title="This draft is not here"
          help="Open a draft from Your activity, Drafts, or start a new post from Create."
          action={
            <Button type="button" onClick={() => navigate('/upload')}>
              Create post
            </Button>
          }
        />
      </div>
    )
  }

  const trimEnabled = isVideo && duration > 1
  const trimStart = Math.min(edit.trimStartSec, edit.trimEndSec)
  const trimEnd = Math.max(trimStart + 0.1, edit.trimEndSec || duration)
  const speed = edit.speed || 1

  const startPct = duration > 0 ? (trimStart / duration) * 100 : 0
  const endPct = duration > 0 ? (trimEnd / duration) * 100 : 100
  const outLength = isVideo ? outputDuration({ trimStartSec: trimStart, trimEndSec: trimEnd, speed }) : 0

  const close = () => {
    if (dirty) setDiscardOpen(true)
    else leave()
  }

  const leave = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate('/upload')
  }

  const save = (then: 'back' | 'stay' = 'back') => {
    const next: EditState = { ...edit, edited: true, trimStartSec: isVideo ? trimStart : 0, trimEndSec: isVideo ? trimEnd : 0 }
    actions.addDraft({
      ...draft,
      edit: next,
      posterDataUrl: next.coverDataUrl ?? draft.posterDataUrl,
      trimStartSec: next.trimStartSec,
      trimEndSec: next.trimEndSec,
      updatedAt: new Date().toISOString(),
    })
    setSavedEdit(next)
    if (then === 'back') {
      toast.show('Edit saved', { tone: 'success' })
      navigate(`/upload?draft=${draft.id}`)
    } else {
      toast.show('Edit saved to this draft', { tone: 'success' })
    }
  }

  // ----- Video preview controls -----
  const startPlayback = () => {
    const video = videoRef.current
    if (!video) return
    if (video.currentTime >= trimEnd - 0.05 || video.currentTime < trimStart - 0.05) {
      try {
        video.currentTime = trimStart
      } catch {
        // Ignore a refused seek.
      }
    }
    video.playbackRate = speed
    video.muted = !!sound
    void video.play().catch(() => setPlaying(false))
    if (audioRef.current && sound) {
      const audio = audioRef.current
      audio.volume = Math.min(1, Math.max(0, edit.soundVolume / 100))
      try {
        audio.currentTime = Math.max(0, Math.min(edit.soundStartSec, Math.max(0, sound.durationSec - 0.3)))
      } catch {
        // The sound may not be seekable yet.
      }
      void audio.play().catch(() => undefined)
    }
  }

  const pausePlayback = () => {
    videoRef.current?.pause()
    audioRef.current?.pause()
  }

  const togglePlay = () => {
    if (videoRef.current?.paused) startPlayback()
    else pausePlayback()
  }

  const applySpeed = (next: number) => {
    updateEdit({ speed: next })
    if (videoRef.current) videoRef.current.playbackRate = next
  }

  const onVideoTime = () => {
    const video = videoRef.current
    if (!video) return
    if (!video.paused && video.currentTime >= trimEnd - 0.03) {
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
    const rect = stripRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || duration <= 0) return 0
    return Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * duration * 10) / 10
  }

  const setHandle = (which: 'start' | 'end', time: number) => {
    const video = videoRef.current
    if (which === 'start') {
      const next = Math.max(0, Math.min(time, trimEnd - 0.5))
      updateEdit({ trimStartSec: next })
      if (video) {
        try {
          video.currentTime = next
        } catch {
          // Ignore.
        }
        setCurrent(next)
      }
    } else {
      const next = Math.min(duration, Math.max(time, trimStart + 0.5))
      updateEdit({ trimEndSec: next })
      if (video) {
        try {
          video.currentTime = next
        } catch {
          // Ignore.
        }
        setCurrent(next)
      }
    }
  }

  const onHandleDown = (which: 'start' | 'end', event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragHandleRef.current = which
    pausePlayback()
    setHandle(which, timeFromClientX(event.clientX))
  }

  const onHandleMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragHandleRef.current) return
    setHandle(dragHandleRef.current, timeFromClientX(event.clientX))
  }

  const onHandleUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    dragHandleRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }

  const scrubTo = (clientX: number) => {
    const next = timeFromClientX(clientX)
    const clamped = Math.min(trimEnd, Math.max(trimStart, next))
    const video = videoRef.current
    if (video) {
      pausePlayback()
      try {
        video.currentTime = clamped
      } catch {
        // Ignore.
      }
    }
    setCurrent(clamped)
  }

  // ----- Text overlays -----
  const addOverlay = () => {
    if (edit.overlays.length >= MAX_OVERLAYS) {
      setNotice(`Up to ${MAX_OVERLAYS} text overlays. Remove one to add another.`)
      return
    }
    const overlay: TextOverlay = {
      id: `tx_${Date.now().toString(36)}`,
      text: 'Your text',
      x: 0.5,
      y: 0.3,
      color: '#FFFFFF',
      size: OVERLAY_START_SIZE,
      align: 'center',
      chip: true,
      startSec: isVideo ? Math.round(trimStart * 10) / 10 : 0,
      endSec: isVideo ? Math.round(trimEnd * 10) / 10 : 0,
    }
    updateOverlays([...edit.overlays, overlay])
    setSelectedOverlay(overlay.id)
    setTool('text')
    setNotice(null)
  }

  const patchOverlay = (id: string, patch: Partial<TextOverlay>, remember = true) => {
    updateOverlays(
      edit.overlays.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
      remember,
    )
  }

  const removeOverlay = (id: string) => {
    updateOverlays(edit.overlays.filter((entry) => entry.id !== id))
    if (selectedOverlay === id) setSelectedOverlay(null)
  }

  const undoOverlay = () => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack
      const previous = stack[stack.length - 1]
      setEditState((prev) => (prev ? { ...prev, overlays: previous } : prev))
      return stack.slice(0, -1)
    })
  }

  const rememberPosition = (pos: SavedPosition) => {
    const rounded = { x: Math.round(pos.x * 1000) / 1000, y: Math.round(pos.y * 1000) / 1000 }
    setEditState((prev) => {
      if (!prev) return prev
      const list = prev.savedPositions.filter((entry) => Math.abs(entry.x - rounded.x) > 0.02 || Math.abs(entry.y - rounded.y) > 0.02)
      return { ...prev, savedPositions: [...list, rounded].slice(-3) }
    })
  }

  const onOverlayPointerDown = (event: ReactPointerEvent<HTMLDivElement>, overlay: TextOverlay) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelectedOverlay(overlay.id)
    setTool('text')
    dragRef.current = { id: overlay.id, startX: event.clientX, startY: event.clientY, originX: overlay.x, originY: overlay.y, x: overlay.x, y: overlay.y }
    setDragOverlay(overlay.id)
  }

  const onOverlayPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const nx = Math.min(0.92, Math.max(0.08, drag.originX + (event.clientX - drag.startX) / stage.w))
    const ny = Math.min(0.92, Math.max(0.08, drag.originY + (event.clientY - drag.startY) / stage.h))
    drag.x = nx
    drag.y = ny
    updateOverlays(
      edit.overlays.map((entry) => (entry.id === drag.id ? { ...entry, x: nx, y: ny } : entry)),
      false,
    )
  }

  const onOverlayPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    dragRef.current = null
    setDragOverlay(null)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    // The pointer handlers can run one render behind the drag, so the final spot comes from the drag itself.
    setEditState((prev) => {
      if (!prev) return prev
      setUndoStack((stack) => [
        ...stack.slice(-19),
        prev.overlays.map((entry) => (entry.id === drag.id ? { ...entry, x: drag.originX, y: drag.originY } : entry)),
      ])
      return { ...prev, overlays: prev.overlays.map((entry) => (entry.id === drag.id ? { ...entry, x: drag.x, y: drag.y } : entry)) }
    })
    if (Math.abs(drag.x - drag.originX) > 0.005 || Math.abs(drag.y - drag.originY) > 0.005) {
      rememberPosition({ x: drag.x, y: drag.y })
    }
  }

  // ----- Cover -----
  const takeCurrentFrame = async () => {
    if (!videoFile || !videoRef.current) return
    const time = Math.min(trimEnd, Math.max(trimStart, videoRef.current.currentTime || trimStart))
    const cover = await renderFrameCover(videoFile.blob, { trimStartSec: trimStart, filter: edit.filter, filterStrength: edit.filterStrength, overlays: edit.overlays }, time)
    if (!cover) {
      setNotice('Could not capture that frame. Try again or upload a cover photo.')
      return
    }
    updateEdit({ coverDataUrl: cover })
    setNotice(null)
  }

  const onCoverFile = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setNotice('Pick a JPG, PNG or WebP image for the cover.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setNotice('The cover photo must be 10 MB or smaller.')
      return
    }
    const url = URL.createObjectURL(file)
    const data = await imageToSmallDataUrl(url, 360)
    URL.revokeObjectURL(url)
    if (!data) {
      setNotice('Could not read that cover photo.')
      return
    }
    updateEdit({ coverDataUrl: data })
    setNotice(null)
  }

  const visibleOverlays = edit.overlays.filter((overlay) => {
    if (!isVideo) return true
    return current >= overlay.startSec - 0.02 && current <= overlay.endSec + 0.02
  })
  const activeOverlay = edit.overlays.find((entry) => entry.id === selectedOverlay) ?? null

  const tools: Array<{ id: Tool; label: string; icon: typeof Scissors; show: boolean }> = [
    { id: 'trim', label: 'Trim', icon: Scissors, show: isVideo },
    { id: 'speed', label: 'Speed', icon: Gauge, show: isVideo },
    { id: 'filter', label: 'Filter', icon: SlidersHorizontal, show: true },
    { id: 'text', label: 'Text', icon: Type, show: true },
    { id: 'cover', label: 'Cover', icon: ImageIcon, show: true },
    { id: 'sound', label: 'Sound', icon: Music, show: isVideo },
  ]

  const previewFilter = filterCss(edit.filter, edit.filterStrength)

  return (
    <div className="min-h-dvh bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto grid h-14 w-full max-w-[980px] grid-cols-[44px_1fr_auto] items-center px-2 md:px-6">
          <IconButton label={dirty ? 'Close editor and discard or keep changes' : 'Close editor'} onClick={close} className="text-text">
            <ArrowLeft size={24} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
          <h1 className="truncate text-center text-[16px] font-semibold leading-6 text-text">Edit</h1>
          <div className="flex items-center justify-end gap-1">
            {dirty ? (
              <span className="hidden text-meta text-text-3 sm:inline">Unsaved</span>
            ) : null}
            <button
              type="button"
              onClick={() => save('back')}
              className="inline-flex h-11 min-w-[52px] items-center justify-center rounded-sm px-2 text-body-strong font-semibold text-accent transition-colors duration-[120ms] ease-out hover:bg-surface-2"
            >
              Done
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[980px] px-4 pb-40 pt-3 md:px-6">
        {files.length === 0 ? (
          <p className="py-10 text-center text-body-sm text-text-2">Loading your draft…</p>
        ) : (
          <>
            {/* Stage: video or photo with the live filter and draggable text overlays. */}
            <div ref={stageOuterRef} className="flex h-[44dvh] w-full items-center justify-center overflow-hidden rounded-md bg-scrim-strong md:h-[52dvh]">
              <div className="relative overflow-hidden" style={{ width: stage.w, height: stage.h }}>
                {isVideo && videoFile ? (
                  <video
                    key={videoFile.key}
                    ref={videoRef}
                    src={videoFile.url}
                    playsInline
                    preload="auto"
                    className="size-full object-contain"
                    style={{ filter: previewFilter }}
                    onLoadedMetadata={onVideoMeta}
                    onTimeUpdate={onVideoTime}
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={() => setPlaying(false)}
                    onClick={togglePlay}
                  />
                ) : photoFile ? (
                  <img src={photoFile.url} alt="Preview" className="size-full object-contain" style={{ filter: previewFilter }} draggable={false} />
                ) : null}

                {visibleOverlays.map((overlay) => {
                  const fontPx = Math.max(10, (overlay.size * stage.w) / 360)
                  const selected = overlay.id === selectedOverlay
                  return (
                    <div
                      key={overlay.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Text overlay: ${overlay.text}. Drag to move.`}
                      onPointerDown={(event) => onOverlayPointerDown(event, overlay)}
                      onPointerMove={onOverlayPointerMove}
                      onPointerUp={onOverlayPointerUp}
                      onPointerCancel={onOverlayPointerUp}
                      onKeyDown={(event) => {
                        if (event.key === 'Delete' || event.key === 'Backspace') {
                          event.preventDefault()
                          removeOverlay(overlay.id)
                        }
                      }}
                      className={cn(
                        'absolute z-10 max-w-[92%] cursor-grab touch-none select-none whitespace-pre-wrap break-words rounded-sm font-semibold leading-[1.2] active:cursor-grabbing',
                        overlay.chip && 'bg-scrim-strong/80',
                        selected && 'outline-2 outline-dashed outline-on-accent',
                        dragOverlay === overlay.id && 'opacity-90',
                      )}
                      style={{
                        left: `${overlay.x * 100}%`,
                        top: `${overlay.y * 100}%`,
                        transform: 'translate(-50%, -50%)',
                        fontSize: fontPx,
                        color: overlay.color,
                        textAlign: overlay.align,
                        padding: overlay.chip ? `${fontPx * 0.28}px ${fontPx * 0.45}px` : 0,
                      }}
                    >
                      {overlay.text || ' '}
                    </div>
                  )
                })}

                {isVideo ? (
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? 'Pause preview' : 'Play preview'}
                    className={cn(
                      'absolute inset-0 z-0 grid place-items-center transition-colors duration-[120ms]',
                      playing ? 'bg-transparent' : 'bg-scrim-strong/25 text-on-accent',
                    )}
                  >
                    {!playing ? (
                      <span className="grid size-14 place-items-center rounded-full bg-scrim-strong/70">
                        <CirclePlay size={32} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                ) : null}
              </div>
            </div>

            {/* Preview readout: time, speed and output length. */}
            <div className="flex items-center gap-2.5 pb-1 pt-2">
              {isVideo ? (
                <IconButton label={playing ? 'Pause' : 'Play'} onClick={togglePlay} variant="tonal" size="sm" className="size-9">
                  {playing ? <Pause size={16} strokeWidth={2} aria-hidden="true" /> : <Play size={16} strokeWidth={2} fill="currentColor" aria-hidden="true" />}
                </IconButton>
              ) : null}
              <p className="min-w-0 flex-1 text-meta tabular-nums text-text-2">
                {isVideo
                  ? `${formatDuration(current)} · ${speed}x · output ${formatDuration(outLength)}`
                  : `${files.length} ${files.length === 1 ? 'photo' : 'photos'} · filter ${FILTERS.find((entry) => entry.id === edit.filter)?.label ?? 'Original'}`}
              </p>
              {edit.overlays.length > 0 ? (
                <span className="shrink-0 text-meta text-text-3">{edit.overlays.length} text</span>
              ) : null}
            </div>

            {notice ? (
              <p role="alert" className="pb-1 text-meta text-danger">
                {notice}
              </p>
            ) : null}

            {/* Tool panel */}
            <section className="mt-2 rounded-md border border-line bg-surface" aria-label={`${tool} tools`}>
              {tool === 'trim' && isVideo ? (
                <div className="p-3">
                  {duration > 0 ? (
                    <>
                      <div
                        ref={stripRef}
                        className="relative h-16 w-full touch-none select-none rounded-sm bg-surface-2"
                        onPointerDown={(event) => {
                          if ((event.target as HTMLElement).closest('button')) return
                          scrubTo(event.clientX)
                        }}
                      >
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-sm">
                          <div className="absolute inset-0 flex">
                            {frames.length > 0 ? (
                              frames.map((frame, index) => (
                                <img key={index} src={frame} alt="" decoding="async" draggable={false} className="h-full min-w-0 flex-1 object-cover" />
                              ))
                            ) : (
                              <span className="grid size-full place-items-center text-meta text-text-3">Building filmstrip…</span>
                            )}
                          </div>
                          {trimEnabled ? (
                            <>
                              <div className="absolute inset-y-0 left-0 bg-scrim-strong/60" style={{ width: `${startPct}%` }} />
                              <div className="absolute inset-y-0 right-0 bg-scrim-strong/60" style={{ width: `${100 - endPct}%` }} />
                              <div className="absolute inset-y-0 border-x-2 border-on-accent" style={{ left: `${startPct}%`, width: `${Math.max(0, endPct - startPct)}%` }} />
                            </>
                          ) : null}
                          <div
                            className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-on-accent"
                            style={{ left: `${duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0}%` }}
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
                              onPointerDown={(event) => onHandleDown('start', event)}
                              onPointerMove={onHandleMove}
                              onPointerUp={onHandleUp}
                              onPointerCancel={onHandleUp}
                              className="absolute inset-y-0 z-10 grid w-9 -translate-x-1/2 cursor-ew-resize touch-none place-items-center focus-visible:outline-none"
                              style={{ left: `clamp(18px, ${startPct}%, calc(100% - 18px))` }}
                            >
                              <span aria-hidden="true" className="pointer-events-none grid h-11 w-2.5 place-items-center rounded-full border border-line-strong bg-bg">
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
                              onPointerDown={(event) => onHandleDown('end', event)}
                              onPointerMove={onHandleMove}
                              onPointerUp={onHandleUp}
                              onPointerCancel={onHandleUp}
                              className="absolute inset-y-0 z-10 grid w-9 -translate-x-1/2 cursor-ew-resize touch-none place-items-center focus-visible:outline-none"
                              style={{ left: `clamp(18px, ${endPct}%, calc(100% - 18px))` }}
                            >
                              <span aria-hidden="true" className="pointer-events-none grid h-11 w-2.5 place-items-center rounded-full border border-line-strong bg-bg">
                                <span className="h-4 w-0.5 rounded-full bg-text-3" />
                              </span>
                            </button>
                          </>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" className="h-9" onClick={() => setHandle('start', current)}>
                          Start at playhead
                        </Button>
                        <Button variant="secondary" size="sm" className="h-9" onClick={() => setHandle('end', current)}>
                          End at playhead
                        </Button>
                        <span className="text-meta tabular-nums text-text-2">
                          {formatDuration(trimStart)} – {formatDuration(trimEnd)} · {formatDuration(trimEnd - trimStart)} before speed
                        </span>
                      </div>
                      <p className="mt-1.5 text-meta text-text-3">Drag the two handles, or tap the strip to move the playhead. The cut is applied on export.</p>
                    </>
                  ) : (
                    <p className="py-4 text-meta text-text-2">Loading preview…</p>
                  )}
                </div>
              ) : null}

              {tool === 'speed' && isVideo ? (
                <div className="p-3">
                  <div role="group" aria-label="Playback speed" className="flex flex-wrap gap-1.5">
                    {SPEEDS.map((entry) => (
                      <button
                        key={entry}
                        type="button"
                        aria-pressed={speed === entry}
                        onClick={() => applySpeed(entry)}
                        className={cn(
                          'inline-flex h-11 min-w-[72px] items-center justify-center rounded-full px-4 text-[13px] font-medium transition-colors duration-[120ms]',
                          speed === entry ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text-2 hover:bg-surface-3 hover:text-text',
                        )}
                      >
                        {entry === 1 ? '1x (Normal)' : `${entry}x`}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-meta text-text-2">
                    Output will be {formatDuration(outLength)} long. Speed changes the preview and the exported file.
                  </p>
                </div>
              ) : null}

              {tool === 'filter' ? (
                <div className="p-3">
                  <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filters">
                    {FILTERS.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        aria-pressed={edit.filter === entry.id}
                        onClick={() => updateEdit({ filter: entry.id })}
                        className="flex shrink-0 flex-col items-center gap-1"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'block h-16 w-16 overflow-hidden rounded-sm border-2 bg-surface-2',
                            edit.filter === entry.id ? 'border-accent' : 'border-transparent',
                          )}
                        >
                          {photoFile ? (
                            <img src={photoFile.url} alt="" className="size-full object-cover" style={{ filter: filterCss(entry.id, 100) }} draggable={false} />
                          ) : (
                            <span className="grid size-full place-items-center text-meta font-medium text-text-2" style={{ filter: filterCss(entry.id, 100) }}>
                              {entry.label}
                            </span>
                          )}
                        </span>
                        <span className={cn('text-[12px] leading-4', edit.filter === entry.id ? 'font-semibold text-text' : 'font-medium text-text-2')}>
                          {entry.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="mt-2">
                    <Slider
                      label="Strength"
                      value={edit.filterStrength}
                      min={0}
                      max={100}
                      onChange={(next) => updateEdit({ filterStrength: next })}
                      valueText={`${edit.filterStrength}%`}
                    />
                  </div>
                </div>
              ) : null}

              {tool === 'text' ? (
                <div className="p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" className="h-10" onClick={addOverlay} disabled={edit.overlays.length >= MAX_OVERLAYS}>
                      <Plus size={16} aria-hidden="true" />
                      Add text
                    </Button>
                    <Button variant="ghost" size="sm" className="h-10" onClick={undoOverlay} disabled={undoStack.length === 0}>
                      <Undo2 size={16} aria-hidden="true" />
                      Undo
                    </Button>
                  </div>
                  {edit.overlays.length === 0 ? (
                    <p className="mt-2 text-meta text-text-2">Add text, then drag it on the preview. Keep up to 4 overlays, each with its own start and end time.</p>
                  ) : (
                    <>
                      <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Text overlays">
                        {edit.overlays.map((overlay, index) => (
                          <button
                            key={overlay.id}
                            type="button"
                            aria-pressed={selectedOverlay === overlay.id}
                            onClick={() => setSelectedOverlay(overlay.id)}
                            className={cn(
                              'inline-flex h-10 max-w-[160px] shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium',
                              selectedOverlay === overlay.id ? 'bg-accent-fill text-on-accent' : 'bg-surface-2 text-text-2 hover:text-text',
                            )}
                          >
                            <span className="truncate">
                              {index + 1}. {overlay.text || 'Text'}
                            </span>
                          </button>
                        ))}
                      </div>
                      {activeOverlay ? (
                        <div className="mt-2 flex flex-col gap-3">
                          <label className="block">
                            <span className="mb-1 block text-meta text-text-2">Text</span>
                            <textarea
                              value={activeOverlay.text}
                              rows={2}
                              maxLength={80}
                              onChange={(event) => patchOverlay(activeOverlay.id, { text: event.target.value })}
                              aria-label="Overlay text"
                              className="w-full resize-none rounded-md border border-line bg-surface-2 px-3 py-2 text-body text-text placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
                            />
                          </label>
                          <div>
                            <p className="mb-1.5 text-meta text-text-2">Colour</p>
                            <div className="flex flex-wrap gap-2" role="group" aria-label="Text colour">
                              {OVERLAY_COLORS.map((entry) => (
                                <button
                                  key={entry.id}
                                  type="button"
                                  aria-label={entry.label}
                                  aria-pressed={activeOverlay.color === entry.value}
                                  onClick={() => patchOverlay(activeOverlay.id, { color: entry.value })}
                                  className={cn(
                                    'grid size-11 place-items-center rounded-full border-2 transition-transform active:scale-95',
                                    activeOverlay.color === entry.value ? 'border-accent' : 'border-line',
                                  )}
                                >
                                  <span className="size-7 rounded-full border border-line" style={{ background: entry.value }} aria-hidden="true" />
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-end gap-4">
                            <div>
                              <p className="mb-1.5 text-meta text-text-2">Align</p>
                              <div role="group" aria-label="Text alignment" className="inline-flex items-center rounded-full bg-surface-2 p-[3px]">
                                {(
                                  [
                                    ['left', AlignLeft, 'Align left'],
                                    ['center', AlignCenter, 'Align centre'],
                                    ['right', AlignRight, 'Align right'],
                                  ] as const
                                ).map(([value, Icon, label]) => (
                                  <button
                                    key={value}
                                    type="button"
                                    aria-label={label}
                                    aria-pressed={activeOverlay.align === value}
                                    onClick={() => patchOverlay(activeOverlay.id, { align: value })}
                                    className={cn('grid size-10 place-items-center rounded-full', activeOverlay.align === value ? 'bg-bg text-text' : 'text-text-2 hover:text-text')}
                                  >
                                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={activeOverlay.chip}
                              onClick={() => patchOverlay(activeOverlay.id, { chip: !activeOverlay.chip })}
                              className="inline-flex h-11 items-center gap-2 rounded-full px-1 text-[13px] font-medium text-text-2 hover:text-text"
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-[120ms]',
                                  activeOverlay.chip ? 'border-accent-fill bg-accent-fill' : 'border-line-strong bg-surface-2',
                                )}
                              >
                                <span
                                  className={cn(
                                    'absolute left-0.5 top-0.5 size-[18px] rounded-full bg-on-accent transition-transform duration-[120ms]',
                                    activeOverlay.chip ? 'translate-x-5' : 'translate-x-0 bg-text-3',
                                  )}
                                />
                              </span>
                              Background chip
                            </button>
                            <button
                              type="button"
                              onClick={() => removeOverlay(activeOverlay.id)}
                              className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-danger hover:bg-surface-2"
                            >
                              <Trash2 size={16} aria-hidden="true" />
                              Remove
                            </button>
                          </div>
                          <Slider
                            label="Size"
                            value={activeOverlay.size}
                            min={12}
                            max={44}
                            onChange={(next) => patchOverlay(activeOverlay.id, { size: next })}
                            valueText={`${activeOverlay.size}`}
                          />
                          {edit.savedPositions.length > 0 ? (
                            <div>
                              <p className="mb-1.5 text-meta text-text-2">Remembered positions</p>
                              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Remembered positions">
                                {edit.savedPositions.map((pos, index) => (
                                  <button
                                    key={`${pos.x}_${pos.y}_${index}`}
                                    type="button"
                                    onClick={() => patchOverlay(activeOverlay.id, { x: pos.x, y: pos.y })}
                                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-[13px] font-medium text-text-2 hover:bg-surface-3 hover:text-text"
                                  >
                                    Position {index + 1}
                                    <span className="text-[11px] text-text-3">
                                      {Math.round(pos.x * 100)}%, {Math.round(pos.y * 100)}%
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <p className="text-meta text-text-3">Drag the text on the preview to remember its position. The last 3 spots show here.</p>
                          )}
                          {isVideo ? (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              <Slider
                                label="Show from"
                                value={activeOverlay.startSec}
                                min={trimStart}
                                max={Math.max(trimStart + 0.1, trimEnd - 0.1)}
                                step={0.1}
                                onChange={(next) => patchOverlay(activeOverlay.id, { startSec: Math.min(next, activeOverlay.endSec - 0.1) })}
                                valueText={formatDuration(activeOverlay.startSec)}
                              />
                              <Slider
                                label="Show until"
                                value={activeOverlay.endSec}
                                min={Math.min(trimEnd - 0.1, activeOverlay.startSec + 0.1)}
                                max={trimEnd}
                                step={0.1}
                                onChange={(next) => patchOverlay(activeOverlay.id, { endSec: Math.max(next, activeOverlay.startSec + 0.1) })}
                                valueText={formatDuration(activeOverlay.endSec)}
                              />
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <p className="mt-2 text-meta text-text-2">Tap a text chip to edit it, or add a new one.</p>
                      )}
                    </>
                  )}
                </div>
              ) : null}

              {tool === 'cover' ? (
                <div className="flex flex-wrap items-start gap-3 p-3">
                  <span className="block h-28 w-20 shrink-0 overflow-hidden rounded-sm border border-line bg-surface-2">
                    {edit.coverDataUrl ? (
                      <img src={edit.coverDataUrl} alt="Chosen cover" decoding="async" className="size-full object-cover" />
                    ) : (
                      <span className="grid size-full place-items-center text-text-3" aria-hidden="true">
                        <ImageIcon size={20} strokeWidth={1.75} />
                      </span>
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    {isVideo ? (
                      <Button variant="secondary" size="sm" className="h-10 w-fit" onClick={() => void takeCurrentFrame()}>
                        Use current frame ({formatDuration(current)})
                      </Button>
                    ) : null}
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      tabIndex={-1}
                      aria-hidden="true"
                      className="sr-only"
                      onChange={(event) => {
                        void onCoverFile(event.target.files?.[0])
                        event.target.value = ''
                      }}
                    />
                    <Button variant="secondary" size="sm" className="h-10 w-fit" onClick={() => coverInputRef.current?.click()}>
                      <ImageUp size={16} aria-hidden="true" />
                      Upload cover photo
                    </Button>
                    <p className="text-meta text-text-2">The cover shows in the feed and on Watch. Scrub the playhead first, then use the current frame, or upload a photo.</p>
                  </div>
                </div>
              ) : null}

              {tool === 'sound' && isVideo ? (
                <div className="flex flex-col gap-3 p-3">
                  <div className="flex items-center gap-2.5">
                    {sound ? (
                      <img src={sound.coverUrl} alt="" width={36} height={36} loading="lazy" decoding="async" className="size-9 shrink-0 rounded-xs border border-line object-cover" />
                    ) : (
                      <span className="grid size-9 shrink-0 place-items-center rounded-xs border border-line bg-surface-2 text-text-2" aria-hidden="true">
                        <Music size={16} strokeWidth={1.75} />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 truncate text-body-sm text-text">{sound ? `${sound.title} · ${sound.artist}` : 'Original sound (from the clip)'}</span>
                    <Button variant="secondary" size="sm" className="h-10" onClick={() => setSoundOpen(true)}>
                      {sound ? 'Change' : 'Pick sound'}
                    </Button>
                  </div>
                  {sound ? (
                    <>
                      <Slider
                        label="Sound starts at"
                        value={Math.min(edit.soundStartSec, Math.max(0, sound.durationSec - 1))}
                        min={0}
                        max={Math.max(0, sound.durationSec - 1)}
                        step={0.5}
                        onChange={(next) => {
                          updateEdit({ soundStartSec: next })
                          if (audioRef.current) {
                            try {
                              audioRef.current.currentTime = next
                            } catch {
                              // Ignore.
                            }
                          }
                        }}
                        valueText={`${formatDuration(edit.soundStartSec)} of ${formatDuration(sound.durationSec)}`}
                      />
                      <Slider
                        label="Sound volume"
                        value={edit.soundVolume}
                        min={0}
                        max={100}
                        onChange={(next) => {
                          updateEdit({ soundVolume: next })
                          if (audioRef.current) audioRef.current.volume = next / 100
                        }}
                        valueText={`${edit.soundVolume}%`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          actions.addDraft({ ...draft, soundId: null, updatedAt: new Date().toISOString() })
                          setDraft({ ...draft, soundId: null })
                          setSoundId(null)
                          updateEdit({ soundStartSec: 0 })
                        }}
                        className="h-10 w-fit rounded-sm text-meta font-semibold text-text-2 hover:text-text"
                      >
                        Use original sound instead
                      </button>
                    </>
                  ) : (
                    <p className="text-meta text-text-2">The clip plays with its own sound. Pick a bundled sound to use that instead, with its own start point and volume.</p>
                  )}
                  <p className="text-meta text-text-3">Sounds are bundled demo tracks in the app. Credit stays as listed in CREDITS.md.</p>
                </div>
              ) : null}
            </section>

            <p className="mt-3 text-meta text-text-3">
              Edits save into this draft. When you post, the clip is encoded on this device with the trim, speed, filter, text and sound; if the browser cannot encode, the original file is posted instead and a note tells you.
            </p>
          </>
        )}
      </div>

      {/* Bottom tool rail */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg md:pl-[76px] xl:pl-[232px]">
        <div className="mx-auto w-full max-w-[980px] px-2 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-1.5 md:px-6">
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="Editing tools">
            {tools
              .filter((entry) => entry.show)
              .map((entry) => (
                <ToolButton
                  key={entry.id}
                  active={tool === entry.id}
                  label={entry.label}
                  icon={entry.icon}
                  onClick={() => {
                    if (entry.id === 'text' && !selectedOverlay && edit.overlays[0]) setSelectedOverlay(edit.overlays[0].id)
                    setTool(entry.id)
                  }}
                />
              ))}
          </div>
          <div className="mt-1.5 flex gap-2">
            <Button variant="outline" className="h-11 min-w-0 flex-1" onClick={() => save('back')}>
              Save edit
            </Button>
            <Button variant="primary" className="h-11 min-w-0 flex-1" onClick={() => save('back')}>
              Done
            </Button>
          </div>
        </div>
      </div>

      <SoundPickerSheet
        open={soundOpen}
        onClose={() => setSoundOpen(false)}
        selectedId={soundId}
        onSelect={(next) => {
          setSoundId(next)
          setSoundOpen(false)
          if (next) {
            actions.addDraft({ ...draft, soundId: next, updatedAt: new Date().toISOString() })
            setDraft({ ...draft, soundId: next })
            if ((edit?.soundStartSec ?? 0) === 0) {
              // Keep the chosen start point; new sounds start at the top.
            }
          } else {
            actions.addDraft({ ...draft, soundId: null, updatedAt: new Date().toISOString() })
            setDraft({ ...draft, soundId: null })
          }
        }}
      />

      <Sheet open={discardOpen} onClose={() => setDiscardOpen(false)} title="Discard your edits?" description="This draft has changes that are not saved.">
        <div className="flex flex-col gap-2 pt-1">
          <Button variant="primary" className="w-full" onClick={() => { setDiscardOpen(false); save('back') }}>
            <Check size={18} aria-hidden="true" />
            Save edits and go back
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              if (savedEdit) setEditState(savedEdit)
              setDiscardOpen(false)
              setUndoStack([])
            }}
          >
            <RotateCcw size={18} aria-hidden="true" />
            Reset to last saved
          </Button>
          <Button
            variant="ghost"
            className="w-full text-danger"
            onClick={() => {
              setDiscardOpen(false)
              setSavedEdit(edit)
              leave()
            }}
          >
            <X size={18} aria-hidden="true" />
            Leave without saving
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
