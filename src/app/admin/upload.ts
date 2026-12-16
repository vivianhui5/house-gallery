'use client'

import { addPhoto, createUploadTarget } from './actions'
import type { AdminPhoto } from './types'

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif'

type Variants = { display: Blob; thumb: Blob; tiny: Blob; width: number; height: number }

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode image'))), 'image/jpeg', quality),
  )
}

async function resize(bitmap: ImageBitmap, maxEdge: number, quality: number) {
  const ratio = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return toBlob(canvas, quality)
}

/** Smaller copies for fast browsing; the original is always kept untouched. */
async function makeVariants(file: File): Promise<Variants | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const [display, thumb, tiny] = await Promise.all([
      resize(bitmap, 2560, 0.86),
      resize(bitmap, 900, 0.8),
      resize(bitmap, 40, 0.6),
    ])
    const out = { display, thumb, tiny, width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return out
  } catch {
    return null // the browser can't decode it; the original is used everywhere
  }
}

function put(url: string, body: Blob, type: string, onProgress?: (loaded: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', type)
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded)
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)))
    xhr.onerror = () => reject(new Error('Upload failed: check your connection and the R2 CORS settings'))
    xhr.send(body)
  })
}

// Saving photo records one at a time keeps two uploads from overwriting each other.
let saveChain: Promise<unknown> = Promise.resolve()
function serially<T>(fn: () => Promise<T>) {
  const run = saveChain.then(fn)
  saveChain = run.catch(() => {})
  return run
}

// `after` resolves when the previous file in the batch has been saved, so photos
// keep the order they were picked in even when a later one finishes uploading first.
export async function uploadPhoto(
  folderId: string,
  file: File,
  onProgress: (fraction: number) => void,
  after: Promise<unknown> = Promise.resolve(),
  extras: { caption?: string; password?: string | null } = {},
): Promise<AdminPhoto> {
  const variants = await makeVariants(file)
  const target = await createUploadTarget(folderId, { type: file.type, hasVariants: Boolean(variants) })

  const parts: { url: string; blob: Blob; type: string }[] = [{ url: target.original.url, blob: file, type: file.type }]
  if (variants && target.display && target.thumb && target.tiny) {
    parts.push(
      { url: target.display.url, blob: variants.display, type: 'image/jpeg' },
      { url: target.thumb.url, blob: variants.thumb, type: 'image/jpeg' },
      { url: target.tiny.url, blob: variants.tiny, type: 'image/jpeg' },
    )
  }
  const total = parts.reduce((n, p) => n + p.blob.size, 0)
  const loaded = parts.map(() => 0)
  await Promise.all(
    parts.map((p, i) =>
      put(p.url, p.blob, p.type, (l) => {
        loaded[i] = l
        onProgress(Math.min(0.99, loaded.reduce((a, b) => a + b, 0) / total))
      }),
    ),
  )

  const original = target.original.key
  await after
  const photo = await serially(() =>
    addPhoto(folderId, {
      id: target.photoId,
      originalKey: original,
      displayKey: target.display?.key ?? original,
      thumbKey: target.thumb?.key ?? target.display?.key ?? original,
      tinyKey: target.tiny?.key ?? null,
      width: variants?.width ?? 0,
      height: variants?.height ?? 0,
      fileName: file.name,
    }, extras),
  )
  onProgress(1)
  return {
    id: photo.id,
    originalKey: photo.originalKey,
    displayKey: photo.displayKey,
    thumbKey: photo.thumbKey,
    tinyKey: photo.tinyKey,
    width: photo.width,
    height: photo.height,
    caption: photo.caption,
    fileName: photo.fileName,
    passwordVersion: photo.passwordVersion,
    password: extras.password ?? null,
  }
}

const WORDS = [
  'maple', 'cedar', 'harbor', 'linen', 'copper', 'meadow', 'willow', 'garden', 'porch', 'stone',
  'river', 'amber', 'slate', 'birch', 'ivory', 'quiet', 'north', 'field', 'lantern', 'window',
  'orchard', 'pine', 'hearth', 'brick', 'velvet', 'clover', 'summit', 'harvest', 'canyon', 'ember',
]

export function generatePassword() {
  const r = crypto.getRandomValues(new Uint32Array(3))
  return `${WORDS[r[0] % WORDS.length]}-${WORDS[r[1] % WORDS.length]}-${10 + (r[2] % 90)}`
}
