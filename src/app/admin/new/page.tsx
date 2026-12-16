import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdmin } from '@/lib/session'
import { adminGallery, brandName } from '../data'
import { UploadClient } from './UploadClient'

export const metadata: Metadata = { title: 'New post', robots: { index: false } }

export default function NewPostPage() {
  return (
    <Suspense fallback={<div className="admin-loading-container"><p>Loading...</p></div>}>
      <NewPost />
    </Suspense>
  )
}

async function NewPost() {
  await requireAdmin()
  const g = await adminGallery()
  return (
    <UploadClient
      brand={brandName(g.property.street)}
      galleries={g.folders.map((f) => ({ id: f.id, name: f.name, locked: f.password !== null }))}
    />
  )
}
