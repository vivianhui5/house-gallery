import type { Metadata } from 'next'
import { Suspense } from 'react'
import { decryptSecret } from '@/lib/crypto'
import { readGalleryFresh } from '@/lib/gallery'
import { requireAdmin } from '@/lib/session'
import type { AdminGallery } from './types'
import { AdminApp } from './AdminApp'

export const metadata: Metadata = { title: 'Admin', robots: { index: false } }

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="admin-header"><span className="eyebrow">Admin</span></div>}>
      <Admin />
    </Suspense>
  )
}

function reveal(enc: string | null) {
  if (!enc) return null
  try {
    return decryptSecret(enc)
  } catch {
    return '' // key changed: shown as protected with an unreadable password
  }
}

async function Admin() {
  await requireAdmin()
  const g = await readGalleryFresh()
  // Passwords are decrypted only here, for the signed-in admin.
  const data: AdminGallery = {
    property: g.property,
    folders: g.folders.map(({ passwordEnc, ...f }) => ({
      ...f,
      password: reveal(passwordEnc),
      photos: f.photos.map(({ passwordEnc: pe, ...p }) => ({ ...p, password: reveal(pe) })),
    })),
  }
  return <AdminApp initial={data} />
}
