import type { Media } from '../types/models'

export interface MediaDims {
  width: number
  height: number
  aspect: '9:16' | '16:9' | '4:5' | '1:1' | '3:4'
}

const dims: MediaDims = { width: 1080, height: 1350, aspect: '4:5' }

/** Files are bundled under public/media, so the URL follows the app base. */
export function mediaUrl(path: string): string {
  return `${import.meta.env.BASE_URL}media/${path.replace(/^\//, '')}`
}

export function imageMedia(id: string, file: string, alt: string, size: MediaDims = dims, credit?: string): Media {
  const dimsFor = (aspect: MediaDims['aspect']): Pick<MediaDims, 'width' | 'height'> => {
    if (aspect === '9:16') return { width: 1080, height: 1920 }
    if (aspect === '16:9') return { width: 1280, height: 720 }
    if (aspect === '4:5') return { width: 1080, height: 1350 }
    if (aspect === '1:1') return { width: 1080, height: 1080 }
    return { width: 1080, height: 1440 }
  }
  return {
    id,
    type: 'image',
    url: mediaUrl(`photos/${file}.jpg`),
    ...dimsFor(size.aspect),
    alt,
    credit,
  }
}

export function videoMedia(
  id: string,
  kind: 'shorts' | 'videos',
  file: string,
  alt: string,
  size: MediaDims,
  credit?: string,
): Media {
  return {
    id,
    type: 'video',
    url: mediaUrl(`${kind}/${file}.mp4`),
    posterUrl: mediaUrl(`${kind}/${file}.jpg`),
    width: size.width,
    height: size.height,
    alt,
    credit,
  }
}

export function avatarUrl(file: string): string {
  return mediaUrl(`avatars/${file}.jpg`)
}

export const SHORT_SIZE: MediaDims = { width: 540, height: 960, aspect: '9:16' }
export const VIDEO_SIZE: MediaDims = { width: 640, height: 360, aspect: '16:9' }
