'use server'

import { randomBytes } from 'node:crypto'
import { updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { GALLERY_TAG, mutateGallery } from '@/lib/gallery'
import { encryptSecret } from '@/lib/crypto'
import { checkCredentials, endSession, requireAdmin, startSession } from '@/lib/session'
import { slugify } from '@/lib/slug'
import { deleteKeys, uploadUrl } from '@/lib/storage'
import { allFolders, LOOSE_ID, type Folder, type Gallery, type Photo, type Property } from '@/lib/types'

const id = () => randomBytes(6).toString('hex')

/** Any photo holder, including the main-page photos. */
function findFolder(g: Gallery, folderId: string) {
  const f = allFolders(g).find((x) => x.id === folderId)
  if (!f) throw new Error('Folder not found')
  return f
}

/** A real room: the main-page photos can't be renamed, deleted or password-protected as a whole. */
function findRoom(g: Gallery, folderId: string) {
  if (folderId === LOOSE_ID) throw new Error('Main page photos can’t be changed that way.')
  return findFolder(g, folderId)
}

function photoKeys(p: Photo) {
  return [p.originalKey, p.displayKey, p.thumbKey, p.tinyKey].filter((k): k is string => Boolean(k))
}

function cleanPassword(password: string | null) {
  const p = (password ?? '').trim()
  if (!p) return null
  if (p.length < 4) throw new Error('Passwords need at least 4 characters.')
  return p.slice(0, 200)
}

async function done() {
  updateTag(GALLERY_TAG)
}

// ---------- sign in ----------

export type LoginState = { error: string | null; email: string }

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get('email') ?? '').slice(0, 200)
  const password = String(formData.get('password') ?? '').slice(0, 500)
  if (!checkCredentials(email, password)) {
    await new Promise((r) => setTimeout(r, 800)) // slow down guessing
    return { error: 'Invalid email or password', email }
  }
  await startSession()
  redirect('/admin')
}

export async function logout() {
  await endSession()
  redirect('/admin/login')
}

// ---------- property ----------

const PROPERTY_FIELDS = [
  'street', 'cityStateZip', 'price', 'beds', 'baths', 'sqft', 'description',
  'contactName', 'contactEmail', 'contactPhone', 'coverCaption',
] as const

export async function saveProperty(values: Partial<Record<(typeof PROPERTY_FIELDS)[number], string>>) {
  await requireAdmin()
  await mutateGallery((g) => {
    for (const k of PROPERTY_FIELDS) {
      if (typeof values[k] === 'string') (g.property as Property)[k] = values[k]!.slice(0, 5000)
    }
  })
  await done()
}

export async function setHomeCover(folderId: string, photoId: string) {
  await requireAdmin()
  await mutateGallery((g) => {
    findFolder(g, folderId)
    g.property.cover = { folderId, photoId }
  })
  await done()
}

// ---------- folders ----------

export async function createFolder(name: string, password: string | null = null): Promise<Folder> {
  await requireAdmin()
  const clean = name.trim().slice(0, 80) || 'New folder'
  const pw = cleanPassword(password)
  const folder = await mutateGallery((g) => {
    const f: Folder = {
      id: id(),
      slug: slugify(clean, g.folders.map((x) => x.slug)),
      name: clean,
      coverPhotoId: null,
      passwordEnc: pw ? encryptSecret(pw) : null,
      passwordVersion: id(),
      photos: [],
    }
    g.folders.push(f)
    return f
  })
  await done()
  return folder
}

export async function renameFolder(folderId: string, name: string) {
  await requireAdmin()
  const clean = name.trim().slice(0, 80)
  if (!clean) return
  await mutateGallery((g) => {
    const f = findRoom(g, folderId)
    f.name = clean
    f.slug = slugify(clean, g.folders.filter((x) => x.id !== folderId).map((x) => x.slug))
  })
  await done()
}

export async function deleteFolder(folderId: string) {
  await requireAdmin()
  const keys = await mutateGallery((g) => {
    const f = findRoom(g, folderId)
    g.folders = g.folders.filter((x) => x.id !== folderId)
    if (g.property.cover?.folderId === folderId) g.property.cover = null
    return f.photos.flatMap(photoKeys)
  })
  await deleteKeys(keys)
  await done()
}

export async function reorderFolders(ids: string[]) {
  await requireAdmin()
  await mutateGallery((g) => {
    const order = new Map(ids.map((x, i) => [x, i]))
    g.folders.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9))
  })
  await done()
}

// ---------- photos ----------

export type UploadTarget = {
  photoId: string
  original: { key: string; url: string }
  display: { key: string; url: string } | null
  thumb: { key: string; url: string } | null
  tiny: { key: string; url: string } | null
}

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heif',
}

/** Signed upload URLs so the browser sends files straight to storage at full quality. */
export async function createUploadTarget(
  folderId: string,
  file: { type: string; hasVariants: boolean },
): Promise<UploadTarget> {
  await requireAdmin()
  const ext = EXT[file.type]
  if (!ext) throw new Error('Unsupported file type')
  if (!/^[a-z0-9]{1,40}$/.test(folderId)) throw new Error('Folder not found')
  const photoId = id()
  const prefix = `photos/${folderId}/${photoId}`
  const originalKey = `${prefix}/original.${ext}`
  const target: UploadTarget = {
    photoId,
    original: { key: originalKey, url: await uploadUrl(originalKey, file.type) },
    display: null,
    thumb: null,
    tiny: null,
  }
  if (file.hasVariants) {
    target.display = { key: `${prefix}/display.jpg`, url: await uploadUrl(`${prefix}/display.jpg`, 'image/jpeg') }
    target.thumb = { key: `${prefix}/thumb.jpg`, url: await uploadUrl(`${prefix}/thumb.jpg`, 'image/jpeg') }
    target.tiny = { key: `${prefix}/tiny.jpg`, url: await uploadUrl(`${prefix}/tiny.jpg`, 'image/jpeg') }
  }
  return target
}

export async function addPhoto(
  folderId: string,
  input: Pick<Photo, 'id' | 'originalKey' | 'displayKey' | 'thumbKey' | 'tinyKey' | 'width' | 'height' | 'fileName'>,
  extras: { caption?: string; password?: string | null } = {},
): Promise<Photo> {
  await requireAdmin()
  const pw = cleanPassword(extras.password ?? null)
  const prefix = `photos/${folderId}/${input.id}/`
  for (const k of [input.originalKey, input.displayKey, input.thumbKey, input.tinyKey]) {
    if (k !== null && !k.startsWith(prefix)) throw new Error('Bad photo key')
  }
  const photo: Photo = {
    id: input.id,
    originalKey: input.originalKey,
    displayKey: input.displayKey,
    thumbKey: input.thumbKey,
    tinyKey: input.tinyKey,
    width: Math.round(input.width) || 0,
    height: Math.round(input.height) || 0,
    fileName: String(input.fileName).slice(0, 200),
    caption: String(extras.caption ?? '').slice(0, 5000),
    passwordEnc: pw ? encryptSecret(pw) : null,
    passwordVersion: id(),
  }
  await mutateGallery((g) => {
    const f = findFolder(g, folderId)
    if (!f.photos.some((p) => p.id === photo.id)) f.photos.push(photo)
  })
  await done()
  return photo
}

export async function updateCaption(folderId: string, photoId: string, caption: string) {
  await requireAdmin()
  await mutateGallery((g) => {
    const p = findFolder(g, folderId).photos.find((x) => x.id === photoId)
    if (p) p.caption = caption.slice(0, 5000)
  })
  await done()
}

export async function setFolderCover(folderId: string, photoId: string | null) {
  await requireAdmin()
  await mutateGallery((g) => {
    const f = findFolder(g, folderId)
    if (photoId !== null && !f.photos.some((p) => p.id === photoId)) throw new Error('Photo not found')
    f.coverPhotoId = photoId
  })
  await done()
}

export async function deletePhoto(folderId: string, photoId: string) {
  await requireAdmin()
  const keys = await mutateGallery((g) => {
    const f = findFolder(g, folderId)
    const p = f.photos.find((x) => x.id === photoId)
    f.photos = f.photos.filter((x) => x.id !== photoId)
    if (f.coverPhotoId === photoId) f.coverPhotoId = null
    if (g.property.cover?.photoId === photoId) g.property.cover = null
    return p ? photoKeys(p) : []
  })
  await deleteKeys(keys)
  await done()
}

export async function reorderPhotos(folderId: string, ids: string[]) {
  await requireAdmin()
  await mutateGallery((g) => {
    const order = new Map(ids.map((x, i) => [x, i]))
    findFolder(g, folderId).photos.sort((a, b) => (order.get(a.id) ?? 1e9) - (order.get(b.id) ?? 1e9))
  })
  await done()
}

/** Moves a photo to another folder, or to the main page (LOOSE_ID). Its stored files stay where they are. */
export async function movePhoto(fromId: string, photoId: string, toId: string) {
  await requireAdmin()
  if (fromId === toId) return
  await mutateGallery((g) => {
    const from = findFolder(g, fromId)
    const to = findFolder(g, toId)
    const p = from.photos.find((x) => x.id === photoId)
    if (!p) throw new Error('Photo not found')
    from.photos = from.photos.filter((x) => x.id !== photoId)
    if (from.coverPhotoId === photoId) from.coverPhotoId = null
    to.photos.push(p)
    if (g.property.cover?.photoId === photoId) g.property.cover = { folderId: toId, photoId }
  })
  await done()
}

/**
 * The home page shows rooms and main-page photos in one grid, in this order.
 * Rooms and photos are also sorted to match, so room lists and the photo viewer agree with it.
 */
export async function reorderHome(ids: string[]) {
  await requireAdmin()
  await mutateGallery((g) => {
    const known = new Set([...g.folders.map((f) => f.id), ...g.loose.photos.map((p) => p.id)])
    g.homeOrder = [...new Set(ids.filter((x) => typeof x === 'string' && known.has(x)))]
    const pos = new Map(g.homeOrder.map((x, i) => [x, i]))
    g.folders.sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9))
    g.loose.photos.sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9))
  })
  await done()
}

// ---------- passwords ----------

/** null or empty = anyone with the link can see it. */
export async function setFolderPassword(folderId: string, password: string | null) {
  await requireAdmin()
  const clean = cleanPassword(password)
  await mutateGallery((g) => {
    const f = findRoom(g, folderId)
    f.passwordEnc = clean ? encryptSecret(clean) : null
    f.passwordVersion = id() // everyone who unlocked before must enter the new password
  })
  await done()
}

export async function setPhotoPassword(folderId: string, photoId: string, password: string | null) {
  await requireAdmin()
  const clean = cleanPassword(password)
  await mutateGallery((g) => {
    const p = findFolder(g, folderId).photos.find((x) => x.id === photoId)
    if (!p) throw new Error('Photo not found')
    p.passwordEnc = clean ? encryptSecret(clean) : null
    p.passwordVersion = id()
  })
  await done()
}
