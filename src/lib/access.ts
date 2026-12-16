import 'server-only'
import type { Unlocks } from './session'
import { allFolders, type Folder, type Gallery, type Photo, type PublicPhoto } from './types'

export function folderOpen(folder: Folder, u: Unlocks, admin = false) {
  return admin || !folder.passwordEnc || u.f[folder.id] === folder.passwordVersion
}

export function photoOpen(folder: Folder, photo: Photo, u: Unlocks, admin = false) {
  if (!folderOpen(folder, u, admin)) return false
  return admin || !photo.passwordEnc || u.p[photo.id] === photo.passwordVersion
}

/** Publicly visible = no folder password and no photo password. */
export function isPublicPhoto(folder: Folder, photo: Photo) {
  return !folder.passwordEnc && !photo.passwordEnc
}

export function findPhoto(g: Gallery, photoId: string) {
  for (const folder of allFolders(g)) {
    const photo = folder.photos.find((p) => p.id === photoId)
    if (photo) return { folder, photo }
  }
  return null
}

/** Strip everything a visitor's browser must not see. */
export function toPublicPhotos(folder: Folder, u: Unlocks, admin = false): PublicPhoto[] {
  return folder.photos.map((p, i) => ({
    id: p.id,
    n: i + 1,
    width: p.width,
    height: p.height,
    caption: photoOpen(folder, p, u, admin) ? p.caption : '',
    locked: !photoOpen(folder, p, u, admin),
    ownLock: Boolean(p.passwordEnc),
  }))
}

/** A cover anyone may see: never a protected photo. */
export function publicFolderCover(folder: Folder) {
  if (folder.passwordEnc) return undefined
  const chosen = folder.photos.find((p) => p.id === folder.coverPhotoId)
  if (chosen && !chosen.passwordEnc) return chosen
  return folder.photos.find((p) => !p.passwordEnc)
}

export function homeCover(g: Gallery): Photo | undefined {
  const c = g.property.cover
  if (c) {
    const folder = allFolders(g).find((f) => f.id === c.folderId)
    const photo = folder?.photos.find((p) => p.id === c.photoId)
    if (folder && photo && isPublicPhoto(folder, photo)) return photo
  }
  for (const f of allFolders(g)) {
    const p = publicFolderCover(f)
    if (p) return p
  }
  return undefined
}
