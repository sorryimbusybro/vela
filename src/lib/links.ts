import type { ContentItem } from '../types/models'

/** In-app path for one item. Posts get their own page so shared links can open them. */
export function contentPath(item: Pick<ContentItem, 'id' | 'kind'>): string {
  if (item.kind === 'video') return `/watch/${item.id}`
  if (item.kind === 'short') return `/shorts/${item.id}`
  if (item.kind === 'story') return `/stories/${item.id}`
  return `/p/${item.id}`
}

/** Full URL for sharing, with the Vite base path included. */
export function absoluteUrl(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return `${window.location.origin}${base}${path}`
}

/** Link that opens a post and anchors one comment: comments sheet open, thread expanded. */
export function commentShareUrl(item: Pick<ContentItem, 'id' | 'kind'>, commentId: string): string {
  return absoluteUrl(`${contentPath(item)}?comments=1&comment=${encodeURIComponent(commentId)}`)
}

/** Copy text with a legacy fallback for browsers where the async clipboard is blocked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '-1000px'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    } catch {
      return false
    }
  }
}
