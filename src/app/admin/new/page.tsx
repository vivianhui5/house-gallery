import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdmin } from '@/lib/session'
import { adminGallery, brandName } from '../data'
import { UploadClient } from './UploadClient'

export const metadata: Metadata = { title: 'Upload photos', robots: { index: false } }

export default function UploadPage() {
  return (
    <Suspense fallback={<div className="admin-loading-container"><p>Loading...</p></div>}>
      <Upload />
    </Suspense>
  )
}

async function Upload() {
  await requireAdmin()
  const g = await adminGallery()
  return (
    <UploadClient
      brand={brandName(g.property.street)}
      galleries={g.folders.map((f) => ({ id: f.id, name: f.name, locked: f.password !== null }))}
    />
  )
}
