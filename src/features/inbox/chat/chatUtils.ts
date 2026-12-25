import { mediaUrl } from '../../../lib/media'
import { dayKey, shiftDay } from '../../../lib/time'
import type { ContentKind } from '../../../types/models'

/** Emoji strip above the composer and in the reaction tray. */
export const CHAT_EMOJIS = ['😀', '😂', '🥹', '❤️', '🔥', '👏', '✨', '😊', '😭', '🙌', '👍', '☕']
export const REACTION_EMOJIS = ['❤️', '😂', '😮', '😢', '😍', '🙌', '🔥', '👏']
export const CHAT_STICKERS = ['❤️', '😂', '🥹', '🔥', '✨', '👏', '🥳', '💯', '☕', '🌊', '🌙', '👍']

export interface ChatGif {
  id: string
  label: string
  src: string
  poster: string
}

/** Small bundled loops used as GIFs. They are short clips from the seeded shorts. */
export const CHAT_GIFS: ChatGif[] = [
  { id: 's12', label: 'Guitar on a bench', src: mediaUrl('shorts/s12.mp4'), poster: mediaUrl('shorts/s12.jpg') },
  { id: 's02', label: 'Slow coffee pour', src: mediaUrl('shorts/s02.mp4'), poster: mediaUrl('shorts/s02.jpg') },
  { id: 's06', label: 'Watered plant leaves', src: mediaUrl('shorts/s06.mp4'), poster: mediaUrl('shorts/s06.jpg') },
  { id: 's10', label: 'Night walk', src: mediaUrl('shorts/s10.mp4'), poster: mediaUrl('shorts/s10.jpg') },
]

export function findChatGif(id: string): ChatGif | null {
  return CHAT_GIFS.find((gif) => gif.id === id) ?? null
}

/** Short preview line used in the chat list and on shared cards. */
export function contentShareLabel(kind: ContentKind): string {
  if (kind === 'video') return 'Shared a video'
  if (kind === 'short') return 'Shared a short'
  return 'Shared a post'
}

export function contentKindLabel(kind: ContentKind): string {
  if (kind === 'video') return 'Video'
  if (kind === 'short') return 'Short'
  if (kind === 'story') return 'Story'
  return 'Post'
}

/** Text shown for a message in the Forward sheet and the action sheet description. */
export function messagePreview(message: { kind: string; text: string }): string {
  if (message.kind === 'voice') return 'Voice note'
  if (message.kind === 'photo') return 'Photo'
  if (message.kind === 'gif') return 'GIF'
  if (message.kind === 'sticker') return `Sticker ${message.text}`
  return message.text
}

export const CHAT_PHOTO_MAX_BYTES = 12 * 1024 * 1024
const CHAT_PHOTO_MAX_SIDE = 960

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('decode'))
    image.src = src
  })
}

/** Resize a picked photo on a canvas and return a JPEG data URL that fits in local storage. */
export async function fileToChatPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('not-image')
  if (file.size > CHAT_PHOTO_MAX_BYTES) throw new Error('too-large')
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)
    const width = image.naturalWidth || 1
    const height = image.naturalHeight || 1
    const scale = Math.min(1, CHAT_PHOTO_MAX_SIDE / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('no-canvas')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.78)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** Turn a recorded voice blob into a data URL that can be stored with the message. */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(reader.error ?? new Error('read'))
    reader.readAsDataURL(blob)
  })
}

export function clockTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function dayLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Earlier'
  const key = dayKey(date)
  const today = dayKey()
  if (key === today) return 'Today'
  if (key === shiftDay(today, -1)) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
}
