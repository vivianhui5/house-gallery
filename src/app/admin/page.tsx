import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireAdmin } from '@/lib/session'
import { adminGallery, brandName } from './data'
import { ManageClient } from './ManageClient'

export const metadata: Metadata = { title: 'Admin', robots: { index: false } }

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="admin-loading-container"><p>Loading...</p></div>}>
      <Admin />
    </Suspense>
  )
}

async function Admin() {
  await requireAdmin()
  const data = await adminGallery()
  return <ManageClient data={data} brand={brandName(data.property.street)} />
}
