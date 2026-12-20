/** Hashtags and mentions are derived from plain caption text at save time. */

export function extractHashtags(text: string): string[] {
  const found = text.match(/#[\p{L}\p{N}_]+/gu) ?? []
  const seen = new Set<string>()
  const tags: string[] = []
  for (const raw of found) {
    const tag = raw.slice(1).toLowerCase()
    if (!tag || seen.has(tag)) continue
    seen.add(tag)
    tags.push(tag)
  }
  return tags
}

export function extractMentions(text: string): string[] {
  const found = text.match(/@[a-zA-Z0-9_.]+/g) ?? []
  return Array.from(new Set(found.map((raw) => raw.slice(1).toLowerCase())))
}
