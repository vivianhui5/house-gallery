import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdmin } from '@/lib/session'
import { adminGallery, brandName } from '../../data'
import { EditPhotoClient } from './EditPhotoClient'

export const metadata: Metadata = { title: 'Edit photo', robots: { index: false } }

export default function EditPhotoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="admin-loading-container"><p>Loading...</p></div>}>
      <EditPhoto params={params} />
    </Suspense>
  )
}

async function EditPhoto({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const { id } = await params
  const g = await adminGallery()
  const folder = [g.loose, ...g.folders].find((f) => f.photos.some((p) => p.id === id)) ?? null
  const photo = folder?.photos.find((p) => p.id === id) ?? null
  return (
    <EditPhotoClient
      key={photo ? `${photo.id}-${folder!.id}` : 'missing'}
      brand={brandName(g.property.street)}
      photo={photo}
      folderId={folder?.id ?? null}
      publicHref={folder && photo ? `/${folder.slug}/${folder.photos.indexOf(photo) + 1}` : null}
      galleries={g.folders.map((f) => ({ id: f.id, name: f.name, slug: f.slug, locked: f.password !== null, coverPhotoId: f.coverPhotoId }))}
      homeCoverId={g.property.cover?.photoId ?? null}
    />
  )
}
