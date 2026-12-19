'use client'

import Link from 'next/link'
import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { altText, mediaUrl } from '@/lib/media'
import type { ContactTarget } from '@/lib/contact'
import type { PublicPhoto } from '@/lib/types'
import { ContactLink } from './ContactLink'
import { Caption } from './Caption'
import { LockIcon } from './icons'
import { UnlockForm } from './UnlockForm'

/** Something other than a photo placed in the grid, such as a room card on the home page. */
export type GridSlot = { type: 'photo'; id: string } | { type: 'other'; id: string; node: ReactNode }

export function PhotoGrid({
  photos,
  roomSlug,
  roomName,
  contact,
  slots,
}: {
  photos: PublicPhoto[]
  roomSlug: string
  roomName: string
  contact: ContactTarget
  /** Mixed order of photos and other cards. Without it, just the photos in order. */
  slots?: GridSlot[]
}) {
  const [unlocking, setUnlocking] = useState<PublicPhoto | null>(null)

  useEffect(() => {
    if (!unlocking) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setUnlocking(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [unlocking])

  return (
    <>
      <div className="photo-grid">
        {(slots ?? photos.map((p): GridSlot => ({ type: 'photo', id: p.id }))).map((slot) => {
          if (slot.type === 'other') return <Fragment key={slot.id}>{slot.node}</Fragment>
          const p = photos.find((x) => x.id === slot.id)
          if (!p) return null
          return p.locked ? (
            <figure key={p.id}>
              <button
                type="button"
                className="photo-box blurred"
                onClick={() => setUnlocking(p)}
                aria-label={`Photo ${p.n} is private. Enter its password.`}
              >
                <img src={mediaUrl(p.id, 'tiny')} alt="" loading="lazy" />
                <span className="lock-overlay">
                  <LockIcon />
                  Private photo
                </span>
              </button>
            </figure>
          ) : (
            <figure key={p.id}>
              <Link href={`/${roomSlug}/${p.n}`} className="photo-box" aria-label={`${roomName}, photo ${p.n}`}>
                <img
                  src={mediaUrl(p.id, 'thumb')}
                  alt={altText(p.caption, `${roomName}, photo ${p.n}`)}
                  loading="lazy"
                  width={p.width || undefined}
                  height={p.height || undefined}
                />
              </Link>
              <Caption text={p.caption} />
            </figure>
          )
        })}
      </div>

      {unlocking && (
        <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && setUnlocking(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="unlock-photo-title">
            <div className="modal-top">
              <span id="unlock-photo-title" className="eyebrow">
                Private photo
              </span>
              <button type="button" className="icon-btn" aria-label="Close" onClick={() => setUnlocking(null)}>
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: '#444' }}>
              This photo is protected. Enter its password to see it.
            </p>
            <UnlockForm kind="photo" id={unlocking.id} autoFocus onUnlocked={() => setUnlocking(null)} />
            <div className="muted" style={{ fontSize: 14 }}>
              Need access?{' '}
              <ContactLink target={contact} className="ul">
                Contact the owner
              </ContactLink>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
