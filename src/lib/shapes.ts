import type { ContentItem, ContentShape } from '../types/models'

const SHAPE_ORDER: ContentShape[] = ['post', 'short', 'video']

export const SHAPE_LABEL: Record<ContentShape, string> = {
  post: 'Post',
  short: 'Short',
  video: 'Video',
}

export function isContentShape(value: unknown): value is ContentShape {
  return value === 'post' || value === 'short' || value === 'video'
}

/**
 * Every shape one item appears as. One upload can be a post, a Short and a long video at the
 * same time; it is still one item with one id and one caption. Seeds and older uploads use kind.
 */
export function getShapes(item: Pick<ContentItem, 'kind' | 'shapes'>): ContentShape[] {
  const picked = (item.shapes ?? []).filter(isContentShape)
  if (picked.length > 0) return SHAPE_ORDER.filter((shape) => picked.includes(shape))
  if (item.kind === 'story') return []
  return [item.kind]
}

export function hasShape(item: Pick<ContentItem, 'kind' | 'shapes'>, shape: ContentShape): boolean {
  return getShapes(item).includes(shape)
}
