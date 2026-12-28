import type { Media } from '../types/models'
import { MISSING_MEDIA_URL } from './localMedia'

/**
 * True when a media entry has no usable file: the store lost it, the boot check marked it
 * missing, or it only has the 1x1 pixel fallback. Posts use this to show a clear notice.
 */
export function isMediaMissing(media: Media | undefined | null): boolean {
  if (!media) return true
  return media.missing === true || !media.url || media.url === MISSING_MEDIA_URL
}
