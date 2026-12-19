import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { readText, writeText } from './storage'
import { emptyGallery, newLooseFolder, type Gallery } from './types'

const KEY = 'gallery.json'
export const GALLERY_TAG = 'gallery'

function parse(text: string | null): Gallery {
  const base = emptyGallery()
  if (!text) return base
  const data = JSON.parse(text) as Partial<Gallery>
  return {
    // Only known fields, so settings that were removed don't linger in the file.
    property: Object.fromEntries(
      Object.entries(base.property).map(([k, v]) => [k, (data.property as Record<string, unknown> | undefined)?.[k] ?? v]),
    ) as Gallery['property'],
    // Older saves have no main-page photos yet. The id, slug and lack of a password are fixed.
    loose: { ...newLooseFolder(), photos: data.loose?.photos ?? [], coverPhotoId: data.loose?.coverPhotoId ?? null },
    // Rooms saved before descriptions existed get an empty one.
    folders: (data.folders ?? []).map((f) => ({ ...f, description: typeof f.description === 'string' ? f.description : '' })),
    homeOrder: Array.isArray(data.homeOrder) ? data.homeOrder.filter((x) => typeof x === 'string') : [],
    updatedAt: data.updatedAt ?? base.updatedAt,
  }
}

/** Cached copy for the public pages. Admin changes expire it with updateTag. */
export async function getGallery(): Promise<Gallery> {
  'use cache'
  cacheLife('max')
  cacheTag(GALLERY_TAG)
  return parse(await readText(KEY))
}

/** Always-fresh copy, for the admin. */
export async function readGalleryFresh(): Promise<Gallery> {
  return parse(await readText(KEY))
}

// Serialise writes made by this server instance so two quick edits don't overwrite each other.
let queue: Promise<unknown> = Promise.resolve()

export function mutateGallery<T>(fn: (g: Gallery) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const g = await readGalleryFresh()
    const result = await fn(g)
    g.updatedAt = new Date().toISOString()
    await writeText(KEY, JSON.stringify(g))
    return result
  })
  queue = run.catch(() => {})
  return run
}
