import type { NextRequest } from 'next/server'
import { findPhoto, isPublicPhoto, photoOpen } from '@/lib/access'
import { getGallery } from '@/lib/gallery'
import { getUnlocks, isAdmin } from '@/lib/session'
import { readLocalFile, signedGetUrl, usingR2 } from '@/lib/storage'
import type { Photo, Variant } from '@/lib/types'

const VARIANTS: Variant[] = ['original', 'display', 'thumb', 'tiny']

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
}

function keyFor(photo: Photo, variant: Variant) {
  switch (variant) {
    case 'original':
      return photo.originalKey
    case 'display':
      return photo.displayKey
    case 'thumb':
      return photo.thumbKey
    case 'tiny':
      return photo.tinyKey
  }
}

export async function GET(_req: NextRequest, ctx: RouteContext<'/media/[photoId]/[variant]'>) {
  const { photoId, variant } = await ctx.params
  if (!VARIANTS.includes(variant as Variant)) return new Response('Not found', { status: 404 })

  const found = findPhoto(await getGallery(), photoId)
  if (!found) return new Response('Not found', { status: 404 })
  const { folder, photo } = found

  // The tiny copy is only ever shown heavily blurred behind a lock, so anyone may load it.
  const open =
    variant === 'tiny' || photoOpen(folder, photo, await getUnlocks(), await isAdmin())
  if (!open) return new Response('Password required', { status: 403 })

  const key = keyFor(photo, variant as Variant)
  if (!key) return new Response('Not found', { status: 404 })

  const cacheControl =
    variant === 'tiny' || isPublicPhoto(folder, photo) ? 'public, max-age=600' : 'private, no-store'

  if (usingR2) {
    return new Response(null, {
      status: 302,
      headers: { Location: await signedGetUrl(key), 'Cache-Control': cacheControl },
    })
  }

  try {
    const body = await readLocalFile(key)
    const ext = key.split('.').pop()?.toLowerCase() ?? ''
    return new Response(new Uint8Array(body), {
      headers: { 'Content-Type': TYPES[ext] ?? 'application/octet-stream', 'Cache-Control': cacheControl },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
