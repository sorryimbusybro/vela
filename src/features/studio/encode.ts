import type { EditState, TextOverlay } from '../../types/models'
import { filterCss, OVERLAY_COLORS } from './filters'

/** Total output length in seconds after trim and speed. */
export function outputDuration(edit: Pick<EditState, 'trimStartSec' | 'trimEndSec' | 'speed'>): number {
  const span = Math.max(0, edit.trimEndSec - edit.trimStartSec)
  const speed = edit.speed > 0 ? edit.speed : 1
  return span / speed
}

/** True when this browser can draw a canvas stream into a recorder. */
export function canEncodeVideo(): boolean {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return false
  const canvas = document.createElement('canvas')
  return typeof canvas.captureStream === 'function' && typeof (canvas.getContext('2d') as CanvasRenderingContext2D | null)?.filter === 'string'
}

function pickMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? null
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function textColorValue(color: string): string {
  return OVERLAY_COLORS.find((entry) => entry.value.toLowerCase() === color.toLowerCase())?.value ?? color
}

/** Draw text overlays on a canvas the same way the preview lays them out. */
export function drawOverlays(
  ctx: CanvasRenderingContext2D,
  overlays: TextOverlay[],
  width: number,
  height: number,
  sourceTime: number | null,
) {
  for (const overlay of overlays) {
    if (!overlay.text.trim()) continue
    if (sourceTime !== null && (sourceTime < overlay.startSec || sourceTime > overlay.endSec)) continue
    // Overlay size is tuned at a 360px wide stage; scale to the real canvas.
    const fontSize = Math.max(10, (overlay.size * width) / 360)
    const lines = overlay.text.split('\n').slice(0, 4)
    ctx.save()
    ctx.font = `600 ${fontSize}px "Instrument Sans", system-ui, -apple-system, sans-serif`
    ctx.textBaseline = 'middle'
    ctx.textAlign = overlay.align
    const lineHeight = fontSize * 1.2
    const blockHeight = lineHeight * lines.length
    const cx = overlay.x * width
    const cy = overlay.y * height
    const padX = fontSize * 0.45
    const padY = fontSize * 0.28
    const widths = lines.map((line) => ctx.measureText(line).width)
    const maxWidth = Math.max(...widths, 1)
    const boxLeft = overlay.align === 'left' ? cx : overlay.align === 'center' ? cx - maxWidth / 2 : cx - maxWidth
    if (overlay.chip) {
      ctx.fillStyle = 'rgba(11, 11, 12, 0.78)'
      roundRect(ctx, boxLeft - padX, cy - blockHeight / 2 - padY, maxWidth + padX * 2, blockHeight + padY * 2, fontSize * 0.3)
      ctx.fill()
    }
    ctx.fillStyle = textColorValue(overlay.color)
    lines.forEach((line, index) => {
      const y = cy - blockHeight / 2 + lineHeight * (index + 0.5)
      const x = overlay.align === 'left' ? cx : overlay.align === 'center' ? cx : cx
      ctx.fillText(line, x, y)
    })
    ctx.restore()
  }
}

/** Read one video frame with the filter and overlays applied, as a small JPEG data URL. */
export async function renderFrameCover(
  blob: Blob,
  edit: Pick<EditState, 'trimStartSec' | 'filter' | 'filterStrength' | 'overlays'>,
  time: number | null,
): Promise<string | null> {
  const url = URL.createObjectURL(blob)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = url
  try {
    await new Promise<void>((resolve, reject) => {
      const done = () => resolve()
      video.addEventListener('loadeddata', done, { once: true })
      video.addEventListener('error', () => reject(new Error('video load failed')), { once: true })
      window.setTimeout(() => reject(new Error('timeout')), 5000)
    })
    const at = time ?? Math.min(edit.trimStartSec + 0.05, Math.max(0, video.duration - 0.05))
    if (Number.isFinite(at) && at > 0) {
      await new Promise<void>((resolve) => {
        video.addEventListener('seeked', () => resolve(), { once: true })
        video.currentTime = at
        window.setTimeout(resolve, 1200)
      })
    }
    const w = video.videoWidth || 540
    const h = video.videoHeight || 960
    const scale = Math.min(1, 360 / w)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(w * scale))
    canvas.height = Math.max(1, Math.round(h * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.filter = filterCss(edit.filter, edit.filterStrength)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    ctx.filter = 'none'
    drawOverlays(ctx, edit.overlays, canvas.width, canvas.height, at)
    return canvas.toDataURL('image/jpeg', 0.78)
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Encode the edited clip in the browser: canvas frames (filter + text overlays + cover) plus
 * audio (the bundled sound from its start offset at the chosen volume, or the original sound)
 * go into one MediaRecorder file. Throws when the browser cannot record.
 */
export async function encodeEditedVideo(
  original: Blob,
  edit: EditState,
  options: { soundUrl?: string | null; soundDurationSec?: number; onProgress?: (percent: number) => void },
): Promise<{ blob: Blob; mime: string; poster: string | null }> {
  const mime = pickMime()
  if (!mime || !canEncodeVideo()) throw new Error('This browser cannot encode video here.')
  const url = URL.createObjectURL(original)
  const video = document.createElement('video')
  video.src = url
  video.playsInline = true
  video.preload = 'auto'
  // Kept audible in the element, then routed through WebAudio so it never plays out of the speaker.
  video.volume = 1
  const audioContext = new AudioContext()
  const destination = audioContext.createMediaStreamDestination()
  let audioEl: HTMLAudioElement | null = null
  let audioUrl: string | null = null
  try {
    await new Promise<void>((resolve, reject) => {
      if (video.readyState >= 2) {
        resolve()
        return
      }
      video.addEventListener('loadeddata', () => resolve(), { once: true })
      video.addEventListener('error', () => reject(new Error('Could not read this clip.')), { once: true })
      window.setTimeout(() => reject(new Error('Could not read this clip.')), 6000)
    })
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : edit.trimEndSec
    const trimEnd = Math.min(edit.trimEndSec || duration, duration)
    const trimStart = Math.max(0, Math.min(edit.trimStartSec || 0, trimEnd - 0.2))
    const speed = edit.speed > 0 ? edit.speed : 1
    const outSeconds = Math.max(0.2, (trimEnd - trimStart) / speed)

    // Audio: either the picked sound (offset + volume) or the clip's own sound.
    if (options.soundUrl) {
      audioUrl = options.soundUrl
      audioEl = new Audio(options.soundUrl)
      audioEl.preload = 'auto'
      audioEl.loop = true
      audioEl.crossOrigin = 'anonymous'
      await new Promise<void>((resolve) => {
        audioEl!.addEventListener('canplay', () => resolve(), { once: true })
        audioEl!.addEventListener('error', () => resolve(), { once: true })
        window.setTimeout(resolve, 4000)
      })
      const source = audioContext.createMediaElementSource(audioEl)
      const gain = audioContext.createGain()
      gain.gain.value = Math.min(1, Math.max(0, edit.soundVolume / 100))
      source.connect(gain).connect(destination)
      try {
        audioEl.currentTime = Math.max(0, Math.min(edit.soundStartSec || 0, Math.max(0, (options.soundDurationSec ?? 20) - 0.3)))
      } catch {
        // The sound may not be seekable yet; start from the top.
      }
    } else {
      const source = audioContext.createMediaElementSource(video)
      source.connect(destination)
    }
    await audioContext.resume().catch(() => undefined)

    const width = Math.max(1, video.videoWidth || 540)
    const height = Math.max(1, video.videoHeight || 960)
    // Keep the output light: cap the long side at 720px, even numbers for the encoder.
    const scale = Math.min(1, 720 / Math.max(width, height))
    const outW = Math.max(2, Math.round((width * scale) / 2) * 2)
    const outH = Math.max(2, Math.round((height * scale) / 2) * 2)
    const canvas = document.createElement('canvas')
    canvas.width = outW
    canvas.height = outH
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot draw video here.')
    const filter = filterCss(edit.filter, edit.filterStrength)
    const stream = canvas.captureStream(30)
    // Only the audio that belongs in the edit goes into the file.
    for (const track of destination.stream.getAudioTracks()) stream.addTrack(track)

    // Poster frame: the cover the person picked, or the first frame of the cut with the filter on.
    video.currentTime = Math.min(trimEnd - 0.05, trimStart + 0.05)
    await new Promise<void>((resolve) => {
      video.addEventListener('seeked', () => resolve(), { once: true })
      window.setTimeout(resolve, 1000)
    })
    ctx.filter = filter
    ctx.drawImage(video, 0, 0, outW, outH)
    ctx.filter = 'none'
    drawOverlays(ctx, edit.overlays, outW, outH, trimStart)
    const poster = (() => {
      try {
        const small = document.createElement('canvas')
        const ps = Math.min(1, 360 / outW)
        small.width = Math.round(outW * ps)
        small.height = Math.round(outH * ps)
        small.getContext('2d')?.drawImage(canvas, 0, 0, small.width, small.height)
        return small.toDataURL('image/jpeg', 0.78)
      } catch {
        return null
      }
    })()

    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_200_000 })
    const chunks: Blob[] = []
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data)
    }
    const stopped = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve()
    })
    recorder.start(200)
    video.playbackRate = speed
    try {
      video.currentTime = trimStart
    } catch {
      // Ignore a refused first seek.
    }
    await audioEl?.play().catch(() => undefined)

    await new Promise<void>((resolve, reject) => {
      let finished = false
      let raf = 0
      const finish = () => {
        if (finished) return
        finished = true
        window.clearTimeout(guard)
        window.cancelAnimationFrame(raf)
        resolve()
      }
      const guard = window.setTimeout(finish, outSeconds * 1000 + 7000)
      const draw = () => {
        if (finished) return
        const time = video.currentTime
        const pct = Math.min(100, Math.max(0, ((time - trimStart) / (trimEnd - trimStart)) * 100))
        options.onProgress?.(pct)
        ctx.save()
        ctx.filter = filter
        ctx.drawImage(video, 0, 0, outW, outH)
        ctx.restore()
        drawOverlays(ctx, edit.overlays, outW, outH, time)
        if (video.ended || time >= trimEnd - 0.02) {
          finish()
          return
        }
        raf = window.requestAnimationFrame(draw)
      }
      video.onended = finish
      video.play().then(() => {
        raf = window.requestAnimationFrame(draw)
      }).catch(() => reject(new Error('Could not play this clip to encode it.')))
    })
    video.pause()
    audioEl?.pause()
    options.onProgress?.(100)
    recorder.stop()
    await stopped
    for (const track of stream.getTracks()) track.stop()
    const blob = new Blob(chunks, { type: mime })
    if (blob.size === 0) throw new Error('The encoded clip came out empty.')
    return { blob, mime, poster: edit.coverDataUrl ?? poster }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
    if (audioEl) {
      audioEl.pause()
      audioEl.removeAttribute('src')
      audioEl = null
    }
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    void audioContext.close().catch(() => undefined)
  }
}

/** Encode an edited photo: filter + text overlays drawn on a canvas, saved as JPEG. */
export async function encodeEditedImage(original: Blob, edit: EditState): Promise<{ blob: Blob; poster: string | null }> {
  const url = URL.createObjectURL(original)
  const image = new Image()
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new Error('Could not read this photo.'))
      image.src = url
    })
    const nw = image.naturalWidth || 1080
    const nh = image.naturalHeight || 1080
    const scale = Math.min(1, 1440 / Math.max(nw, nh))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(nw * scale))
    canvas.height = Math.max(1, Math.round(nh * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser cannot draw photos here.')
    ctx.filter = filterCss(edit.filter, edit.filterStrength)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    ctx.filter = 'none'
    drawOverlays(ctx, edit.overlays, canvas.width, canvas.height, null)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.9))
    if (!blob) throw new Error('Could not save the edited photo.')
    const small = document.createElement('canvas')
    const ps = Math.min(1, 320 / canvas.width)
    small.width = Math.round(canvas.width * ps)
    small.height = Math.round(canvas.height * ps)
    small.getContext('2d')?.drawImage(canvas, 0, 0, small.width, small.height)
    return { blob, poster: edit.coverDataUrl ?? small.toDataURL('image/jpeg', 0.78) }
  } finally {
    URL.revokeObjectURL(url)
  }
}
