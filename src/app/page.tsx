import Link from 'next/link'
import { Suspense } from 'react'
import { folderOpen, homeCover, toPublicPhotos } from '@/lib/access'
import { contactTarget } from '@/lib/contact'
import { ContactLink } from '@/components/ContactLink'
import { getGallery } from '@/lib/gallery'
import { mediaUrl, pad } from '@/lib/media'
import { getUnlocks, isAdmin } from '@/lib/session'
import type { Folder } from '@/lib/types'
import { PhotoGrid } from '@/components/PhotoGrid'
import { SiteHeader } from '@/components/SiteHeader'
import { LockIcon } from '@/components/icons'

export default function HomePage() {
  return (
    <Suspense fallback={<SiteHeader street="" />}>
      <Home />
    </Suspense>
  )
}

async function Home() {
  const [g, u, admin] = await Promise.all([getGallery(), getUnlocks(), isAdmin()])
  const p = g.property
  const cover = homeCover(g)
  const photoCount = g.folders.reduce((n, f) => n + f.photos.length, 0)
  const privateCount = g.folders.filter((f) => f.passwordEnc).length
  const loose = toPublicPhotos(g.loose, u, admin)
  const looseLocked = loose.filter((x) => x.locked).length

  // Google Maps search links open the Maps app on phones and the website elsewhere.
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [p.street, p.cityStateZip].filter(Boolean).join(', '),
  )}`

  const facts = [
    ['Asking price', p.price],
    ['Bedrooms', p.beds],
    ['Bathrooms', p.baths],
    ['Interior', p.sqft && `${p.sqft} sq ft`],
  ].filter(([, v]) => v)

  return (
    <>
      <SiteHeader street={p.street} contact={contactTarget(p)} />
      <main className="wrap">
        {cover && (
          <figure className="cover">
            <div className="photo-box">
              <img
                src={mediaUrl(cover.id, 'display')}
                alt={p.coverCaption || `Front of ${p.street}`}
                fetchPriority="high"
              />
            </div>
            {p.coverCaption && <figcaption>{p.coverCaption}</figcaption>}
          </figure>
        )}

        <section className="intro">
          <div className="intro-main">
            <a
              href={mapsHref}
              className="address"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${[p.street, p.cityStateZip].filter(Boolean).join(', ')}: open in Maps`}
            >
              <h1>{p.street}</h1>
              {p.cityStateZip && <div className="place">{p.cityStateZip}</div>}
              <span className="map-link">
                Open in Maps <span aria-hidden="true">↗</span>
              </span>
            </a>
            {p.description && <p className="desc">{p.description}</p>}
          </div>
          <div className="intro-side" id="contact">
            {facts.length > 0 && (
              <dl className="facts">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="contact">
              <ContactLink target={contactTarget(p)} className="btn lg block">
                Contact seller<span aria-hidden="true">→</span>
              </ContactLink>
              <div className="alt">
                {p.contactName && <span>{p.contactName}</span>}
                {p.contactEmail && (
                  <a href={`mailto:${p.contactEmail}`} className="ul">
                    {p.contactEmail}
                  </a>
                )}
                {p.contactPhone && (
                  <a href={`tel:${p.contactPhone.replace(/[^\d+]/g, '')}`} className="ul">
                    {p.contactPhone}
                  </a>
                )}
                {!p.contactEmail && !p.contactPhone && <span>Questions, offers or a private showing.</span>}
              </div>
            </div>
          </div>
        </section>

        {loose.length > 0 && (
          <section className="rooms" id="photos" aria-labelledby="photos-title">
            <div className="section-head">
              <h2 id="photos-title" className="eyebrow">
                Photos
              </h2>
              <span className="muted num" style={{ fontSize: 13 }}>
                {loose.length} {loose.length === 1 ? 'photo' : 'photos'}
                {looseLocked > 0 && ` · ${looseLocked} private`}
              </span>
            </div>
            <PhotoGrid
              photos={loose}
              roomSlug={g.loose.slug}
              roomName="Photos"
              contact={contactTarget(p, 'A private photo')}
            />
          </section>
        )}

        {(g.folders.length > 0 || loose.length === 0) && (
          <section className="rooms" id="rooms" aria-labelledby="rooms-title">
            <div className="section-head">
              <h2 id="rooms-title" className="eyebrow">
                Rooms
              </h2>
              <span className="muted num" style={{ fontSize: 13 }}>
                {pad(g.folders.length)} folders · {photoCount} photos
                {privateCount > 0 && ` · ${privateCount} private`}
              </span>
            </div>
            {g.folders.length === 0 ? (
              <p className="empty">Photos are on their way.</p>
            ) : (
              <div className="rooms-grid">
                {g.folders.map((f, i) => (
                  <RoomCard key={f.id} folder={f} n={i + 1} open={folderOpen(f, u, admin)} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </>
  )
}

function RoomCard({ folder, n, open }: { folder: Folder; n: number; open: boolean }) {
  const chosen = folder.photos.find((p) => p.id === folder.coverPhotoId) ?? folder.photos[0]
  const visible = open
    ? (folder.photos.find((p) => p.id === folder.coverPhotoId && !p.passwordEnc) ??
      folder.photos.find((p) => !p.passwordEnc))
    : undefined
  const locked = Boolean(folder.passwordEnc) && !open

  return (
    <Link href={`/${folder.slug}`} className="room-card">
      <div className={`photo-box${locked ? ' blurred' : ''}`}>
        {locked ? (
          <>
            {chosen?.tinyKey && <img src={mediaUrl(chosen.id, 'tiny')} alt="" loading="lazy" />}
            <span className="lock-overlay">
              <LockIcon size={26} stroke={1.5} />
              Enter password to view
            </span>
          </>
        ) : (
          visible && <img src={mediaUrl(visible.id, 'thumb')} alt="" loading="lazy" />
        )}
      </div>
      <div className="meta">
        <span>
          <span className="n num">{pad(n)}</span>
          {folder.name}
        </span>
        {folder.passwordEnc ? (
          <span className="eyebrow" style={{ fontSize: 11 }}>
            {open ? 'Unlocked' : 'Private'}
          </span>
        ) : (
          <span className="muted num" style={{ fontSize: 13 }}>
            {folder.photos.length}
          </span>
        )}
      </div>
    </Link>
  )
}
