import 'server-only'
import { decryptSecret } from '@/lib/crypto'
import { readGalleryFresh } from '@/lib/gallery'
import { homeItems, type Folder } from '@/lib/types'
import type { AdminFolder, AdminGallery } from './types'

function reveal(enc: string | null) {
  if (!enc) return null
  try {
    return decryptSecret(enc)
  } catch {
    return '' // key changed: shown as protected with an unreadable password
  }
}

const toAdmin = ({ passwordEnc, ...f }: Folder): AdminFolder => ({
  ...f,
  password: reveal(passwordEnc),
  photos: f.photos.map(({ passwordEnc: pe, ...p }) => ({ ...p, password: reveal(pe) })),
})

/** Everything the admin screens show. Passwords are decrypted only here, after requireAdmin(). */
export async function adminGallery(): Promise<AdminGallery> {
  const g = await readGalleryFresh()
  return {
    property: g.property,
    loose: toAdmin(g.loose),
    folders: g.folders.map(toAdmin),
    homeOrder: homeItems(g).map((x) => x.id),
  }
}

export const brandName = (street: string) => street.trim() || 'House'
