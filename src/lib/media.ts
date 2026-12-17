import type { Variant } from './types'
import { withBase } from './site'

/** Every image goes through /media, which checks passwords before serving it. */
export function mediaUrl(photoId: string, variant: Variant) {
  return withBase(`/media/${photoId}/${variant}`)
}

export function pad(n: number) {
  return String(n).padStart(2, '0')
}
