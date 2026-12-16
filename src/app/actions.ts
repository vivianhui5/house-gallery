'use server'

import { refresh } from 'next/cache'
import { folderOpen } from '@/lib/access'
import { matchesSecret } from '@/lib/crypto'
import { getGallery } from '@/lib/gallery'
import { allFolders } from '@/lib/types'
import { getUnlocks, saveUnlocks } from '@/lib/session'

export type UnlockResult = { ok: true } | { ok: false; error: string }

const WRONG = 'That password isn’t right. Check with the owner and try again.'
const slowDown = () => new Promise((r) => setTimeout(r, 700))

export async function unlockFolder(folderId: string, password: string): Promise<UnlockResult> {
  const folder = (await getGallery()).folders.find((f) => f.id === folderId)
  if (!folder?.passwordEnc) return { ok: true }
  if (!matchesSecret(password.trim(), folder.passwordEnc)) {
    await slowDown()
    return { ok: false, error: WRONG }
  }
  const u = await getUnlocks()
  u.f[folder.id] = folder.passwordVersion
  await saveUnlocks(u)
  refresh()
  return { ok: true }
}

export async function unlockPhoto(photoId: string, password: string): Promise<UnlockResult> {
  const g = await getGallery()
  const u = await getUnlocks()
  for (const folder of allFolders(g)) {
    const photo = folder.photos.find((p) => p.id === photoId)
    if (!photo) continue
    if (!folderOpen(folder, u)) return { ok: false, error: 'Unlock the folder first.' }
    if (!photo.passwordEnc) return { ok: true }
    if (!matchesSecret(password.trim(), photo.passwordEnc)) {
      await slowDown()
      return { ok: false, error: WRONG }
    }
    u.p[photo.id] = photo.passwordVersion
    await saveUnlocks(u)
    refresh()
    return { ok: true }
  }
  return { ok: false, error: 'Photo not found.' }
}

export async function lockFolder(folderId: string) {
  const g = await getGallery()
  const u = await getUnlocks()
  delete u.f[folderId]
  for (const p of g.folders.find((f) => f.id === folderId)?.photos ?? []) delete u.p[p.id]
  await saveUnlocks(u)
  refresh()
}
