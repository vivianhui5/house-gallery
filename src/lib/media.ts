import type { Variant } from './types'
import { withBase } from './site'

/** Every image goes through /media, which checks passwords before serving it. */
export function mediaUrl(photoId: string, variant: Variant) {
  return withBase(`/media/${photoId}/${variant}`)
}

export function pad(n: number) {
  return String(n).padStart(2, '0')
}

/** Short image description for screen readers: the caption's first line, cut at a word near 120 characters. */
export function altText(caption: string, fallback: string) {
  const line = caption.split('\n')[0].trim()
  if (!line) return fallback
  if (line.length <= 120) return line
  return `${line.slice(0, 120).replace(/\s+\S*$/, '')}…`
}
