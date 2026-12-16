import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { folderOpen, toPublicPhotos } from '@/lib/access'
import { contactHref } from '@/lib/contact'
import { getGallery } from '@/lib/gallery'
import { getUnlocks, isAdmin } from '@/lib/session'
import { Viewer } from '@/components/Viewer'

export default function PhotoPage({ params }: PageProps<'/[room]/[photo]'>) {
  return (
    <Suspense fallback={<div className="viewer" />}>
      <PhotoView params={params} />
    </Suspense>
  )
}

async function PhotoView({ params }: { params: PageProps<'/[room]/[photo]'>['params'] }) {
  const { room, photo } = await params
  const [g, u, admin] = await Promise.all([getGallery(), getUnlocks(), isAdmin()])
  const folder = g.folders.find((f) => f.slug === room)
  if (!folder) notFound()
  if (!folderOpen(folder, u, admin)) redirect(`/${folder.slug}`)

  const n = Number(photo)
  const photos = toPublicPhotos(folder, u, admin)
  if (!Number.isInteger(n) || n < 1 || n > photos.length) notFound()

  return (
    <>
      <title>{`${folder.name} ${n} · ${g.property.street}`}</title>
      <Viewer
        roomSlug={folder.slug}
        roomName={folder.name}
        photos={photos}
        index={n - 1}
        contactHref={contactHref(g.property, `Password for a photo in ${folder.name}`)}
      />
    </>
  )
}
