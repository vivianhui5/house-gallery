import type { Variant } from './types'

/** Every image goes through /media, which checks passwords before serving it. */
export function mediaUrl(photoId: string, variant: Variant) {
  return `/media/${photoId}/${variant}`
}

export function pad(n: number) {
  return String(n).padStart(2, '0')
}
