import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { folderOpen, toPublicPhotos } from '@/lib/access'
import { contactTarget } from '@/lib/contact'
import { ContactLink } from '@/components/ContactLink'
import { getGallery } from '@/lib/gallery'
import { mediaUrl, pad } from '@/lib/media'
import { getUnlocks, isAdmin } from '@/lib/session'
import { LOOSE_SLUG, type Folder, type Gallery } from '@/lib/types'
import { LockAgainButton } from '@/components/LockAgainButton'
import { PhotoGrid } from '@/components/PhotoGrid'
import { SiteHeader } from '@/components/SiteHeader'
import { UnlockForm } from '@/components/UnlockForm'
import { LockIcon } from '@/components/icons'
import { Caption } from '@/components/Caption'

export default function RoomPage({ params }: PageProps<'/[room]'>) {
  return (
    <Suspense fallback={<SiteHeader street="" />}>
      <Room params={params} />
    </Suspense>
  )
}

async function Room({ params }: { params: PageProps<'/[room]'>['params'] }) {
  const { room } = await params
  if (room === LOOSE_SLUG) redirect('/#gallery') // main-page photos live on the home page
  const [g, u, admin] = await Promise.all([getGallery(), getUnlocks(), isAdmin()])
  const index = g.folders.findIndex((f) => f.slug === room)
  if (index < 0) notFound()
  const folder = g.folders[index]

  if (!folderOpen(folder, u, admin)) return <LockedFolder g={g} folder={folder} />

  const photos = toPublicPhotos(folder, u, admin)
  const firstOpen = photos.find((p) => !p.locked)
  const prev = g.folders[index - 1]
  const next = g.folders[index + 1]
  const privateCount = photos.filter((p) => p.locked).length

  return (
    <>
      <title>{`${folder.name} · ${g.property.street}`}</title>
      <SiteHeader street={g.property.street} contact={contactTarget(g.property)} />
      <div className="wrap room-layout">
        <nav className="room-index" aria-label="Rooms">
          {g.folders.map((f, i) => (
            <Link key={f.id} href={`/${f.slug}`} aria-current={f.id === folder.id ? 'page' : undefined}>
              <span>
                <span className="n num">{pad(i + 1)}</span>
                {f.name}
              </span>
              <span className="num" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                {f.passwordEnc && <LockIcon size={13} stroke={2} />}
                {f.photos.length}
              </span>
            </Link>
          ))}
        </nav>

        <main className="room-main">
          <div className="room-head">
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
              <h1>{folder.name}</h1>
              <span className="muted" style={{ fontSize: 14 }}>
                {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                {privateCount > 0 && ` · ${privateCount} private`}
              </span>
            </div>
            {folder.description && <Caption key={folder.id} text={folder.description} variant="description" />}
            {folder.passwordEnc && !admin ? (
              <div className="unlocked-note">
                <LockIcon size={14} stroke={2} open />
                Unlocked on this device · <LockAgainButton folderId={folder.id} />
              </div>
            ) : (
              firstOpen && (
                <Link href={`/${folder.slug}/${firstOpen.n}`} className="ul" style={{ fontSize: 14, fontWeight: 500 }}>
                  View photos full screen →
                </Link>
              )
            )}
          </div>

          {photos.length === 0 ? (
            <p className="empty">No photos in this folder yet.</p>
          ) : (
            <PhotoGrid
              photos={photos}
              roomSlug={folder.slug}
              roomName={folder.name}
              contact={contactTarget(g.property, `A photo in ${folder.name}`)}
            />
          )}

          <div className="pager">
            {prev && (
              <Link href={`/${prev.slug}`}>
                <span className="eyebrow muted" style={{ fontSize: 11 }}>Previous</span>← {prev.name}
              </Link>
            )}
            {next && (
              <Link href={`/${next.slug}`}>
                <span className="eyebrow muted" style={{ fontSize: 11 }}>Next</span>
                {next.name} →
              </Link>
            )}
          </div>
        </main>
      </div>
    </>
  )
}

function LockedFolder({ g, folder }: { g: Gallery; folder: Folder }) {
  const previews = folder.photos.filter((p) => p.tinyKey).slice(0, 9)
  const n = folder.photos.length
  return (
    <>
      <title>{`Private folder · ${g.property.street}`}</title>
      <SiteHeader street={g.property.street} contact={contactTarget(g.property)} />
      <div className="lock-stage">
        <div className="backdrop" aria-hidden="true">
          {(previews.length ? previews : Array.from({ length: 6 }, () => null)).map((p, i) => (
            <div key={p?.id ?? i}>{p && <img src={mediaUrl(p.id, 'tiny')} alt="" />}</div>
          ))}
        </div>
        <div className="scrim">
          <div className="lock-panel">
            <div className="eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <LockIcon />
              Private folder
            </div>
            <div>
              <h1>{folder.name}</h1>
              <p style={{ marginTop: 8 }}>
                The owner has password-protected {n === 1 ? 'this photo' : `these ${n} photos`}. Enter the password to
                continue.
              </p>
            </div>
            <UnlockForm kind="folder" id={folder.id} autoFocus />
            <div className="foot">
              <span className="muted">Don’t have the password?</span>
              <ContactLink target={contactTarget(g.property, `${folder.name} photos`)} className="ul">
                Contact the owner
              </ContactLink>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
