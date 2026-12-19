'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { TransformComponent, TransformWrapper, type ReactZoomPanPinchContentRef } from 'react-zoom-pan-pinch'
import { altText, mediaUrl, pad } from '@/lib/media'
import type { ContactTarget } from '@/lib/contact'
import type { PublicPhoto } from '@/lib/types'
import { ContactLink } from './ContactLink'
import { Caption } from './Caption'
import { Chevron } from './icons'
import { UnlockForm } from './UnlockForm'

export function Viewer({
  roomSlug,
  roomName,
  photos,
  index,
  contact,
  closeHref,
}: {
  /** Where Close and Escape go. Defaults to the room page. */
  closeHref?: string
  roomSlug: string
  roomName: string
  photos: PublicPhoto[]
  index: number
  contact: ContactTarget
}) {
  const router = useRouter()
  const back = closeHref ?? `/${roomSlug}`
  const photo = photos[index]
  const prev = photos[index - 1]
  const next = photos[index + 1]
  const zoomRef = useRef<ReactZoomPanPinchContentRef>(null)
  // Zoom state belongs to one photo; moving to another starts fresh.
  const [zoom, setZoom] = useState({ id: photo.id, scale: 1, hiRes: false })
  const current = zoom.id === photo.id ? zoom : { id: photo.id, scale: 1, hiRes: false }
  const { scale, hiRes } = current
  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const go = useCallback(
    (p: PublicPhoto | undefined) => {
      if (p) router.replace(`/${roomSlug}/${p.n}`, { scroll: false })
    },
    [router, roomSlug],
  )

  // Load the full-quality original once the visitor zooms in.
  useEffect(() => {
    if (photo.locked || hiRes || scale < 1.4) return
    const img = new Image()
    img.onload = () => setZoom((z) => ({ id: photo.id, scale: z.id === photo.id ? z.scale : 1, hiRes: true }))
    img.src = mediaUrl(photo.id, 'original')
  }, [scale, hiRes, photo])

  // Warm up the neighbours so arrows feel instant.
  useEffect(() => {
    for (const p of [prev, next]) if (p && !p.locked) new Image().src = mediaUrl(p.id, 'display')
  }, [prev, next])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea')) return
      if (e.key === 'ArrowLeft') go(prev)
      else if (e.key === 'ArrowRight') go(next)
      else if (e.key === 'Escape') router.push(back, { scroll: false })
      else if (e.key === '+' || e.key === '=') zoomRef.current?.zoomIn(0.5)
      else if (e.key === '-') zoomRef.current?.zoomOut(0.5)
      else if (e.key === '0') zoomRef.current?.resetTransform()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, prev, next, router, back])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`${roomName}, photo ${photo.n} of ${photos.length}`}>
      <div className="viewer-top">
        <Link href={back} className="close" scroll={false}>
          ✕ <span>Close</span>
        </Link>
        <div className="viewer-title">
          <span style={{ fontWeight: 500 }}>{roomName}</span>
          <span className="count num">
            {pad(photo.n)} / {pad(photos.length)}
          </span>
        </div>
        <span />
      </div>

      <div className="viewer-stage">
        <button type="button" className="viewer-arrow" aria-label="Previous photo" disabled={!prev} onClick={() => go(prev)}>
          <Chevron dir="left" />
        </button>

        <div
          className="viewer-canvas"
          onTouchStart={(e) => {
            if (scale > 1.01 || e.touches.length !== 1) return (touchStart.current = null)
            touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
          }}
          onTouchEnd={(e) => {
            const s = touchStart.current
            touchStart.current = null
            if (!s || scale > 1.01) return
            const dx = e.changedTouches[0].clientX - s.x
            const dy = e.changedTouches[0].clientY - s.y
            if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? next : prev)
          }}
        >
          {photo.locked ? (
            <div className="viewer-locked">
              <img src={mediaUrl(photo.id, 'tiny')} alt="" />
              <div className="modal">
                <span className="eyebrow">Private photo</span>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: '#444' }}>
                  This photo is protected. Enter its password to see it.
                </p>
                <UnlockForm kind="photo" id={photo.id} />
                <div style={{ fontSize: 14, color: 'var(--muted)' }}>
                  Need access?{' '}
                  <ContactLink target={contact} className="ul">
                    Contact the owner
                  </ContactLink>
                </div>
              </div>
            </div>
          ) : (
            <TransformWrapper
              key={photo.id}
              ref={zoomRef}
              minScale={1}
              maxScale={8}
              centerOnInit
              doubleClick={{ mode: 'toggle', step: 1.5 }}
              wheel={{ step: 0.15 }}
              panning={{ disabled: scale <= 1.01 }}
              onTransform={(_ref, state) =>
                setZoom((z) => ({ id: photo.id, scale: state.scale, hiRes: z.id === photo.id && z.hiRes }))
              }
            >
              <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={{ width: '100%', height: '100%' }}>
                <img
                  src={mediaUrl(photo.id, hiRes ? 'original' : 'display')}
                  alt={altText(photo.caption, `${roomName}, photo ${photo.n}`)}
                  draggable={false}
                />
              </TransformComponent>
            </TransformWrapper>
          )}
        </div>

        <button type="button" className="viewer-arrow" aria-label="Next photo" disabled={!next} onClick={() => go(next)}>
          <Chevron dir="right" />
        </button>
      </div>

      <div className="viewer-bottom">
        {photo.caption ? (
          <Caption key={photo.id} text={photo.caption} variant="viewer" />
        ) : (
          <div className="viewer-hint">Scroll or pinch to zoom · drag to move around · ← → for next photo</div>
        )}
        {!photo.locked && (
          <div className="zoom-group" role="group" aria-label="Zoom">
            <button type="button" aria-label="Zoom out" onClick={() => zoomRef.current?.zoomOut(0.5)}>
              −
            </button>
            <div className="level num" aria-live="polite">
              {Math.round(scale * 100)}%
            </div>
            <button type="button" aria-label="Zoom in" onClick={() => zoomRef.current?.zoomIn(0.5)}>
              +
            </button>
            <button type="button" className="fit" onClick={() => zoomRef.current?.resetTransform()}>
              Fit
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
