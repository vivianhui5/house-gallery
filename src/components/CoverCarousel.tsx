'use client'

import Link from 'next/link'
import { useCallback, useRef, useState } from 'react'
import { altText, mediaUrl } from '@/lib/media'
import type { CoverSlide } from '@/lib/access'
import { Caption } from './Caption'

/** Home page cover: arrows (shown on hover) or a swipe step through the gallery's photos in order. */
export function CoverCarousel({ slides, street }: { slides: CoverSlide[]; street: string }) {
  const [index, setIndex] = useState(0)
  const count = slides.length
  const step = useCallback((by: number) => setIndex((i) => (((i + by) % count) + count) % count), [count])
  const touch = useRef<{ x: number; y: number } | null>(null)

  if (count === 0) return null
  const s = slides[index]

  return (
    <figure
      className="cover carousel"
      aria-roledescription="carousel"
      aria-label={`Photos of ${street}`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
    >
      <div
        className="photo-box"
        onTouchStart={(e) => {
          const t = e.touches[0]
          touch.current = { x: t.clientX, y: t.clientY }
        }}
        onTouchEnd={(e) => {
          const start = touch.current
          touch.current = null
          if (!start || count < 2) return
          const t = e.changedTouches[0]
          const dx = t.clientX - start.x
          // A mostly sideways swipe of 40px or more changes photo; anything else is a tap or a scroll.
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(t.clientY - start.y)) {
            e.preventDefault()
            step(dx < 0 ? 1 : -1)
          }
        }}
      >
        {slides.map((x, i) => {
          // Keep the current, previous and next photos in the page so they're ready when an arrow is clicked.
          const near = i === index || i === (index + 1) % count || i === (index - 1 + count) % count
          if (!near) return null
          return (
            <Link
              key={x.id}
              href={x.href}
              className={`slide${i === index ? ' on' : ''}`}
              aria-hidden={i !== index}
              tabIndex={i === index ? 0 : -1}
              aria-label={`Open photo ${i + 1} of ${count}${x.room ? `, ${x.room}` : ''}`}
            >
              <img
                src={mediaUrl(x.id, 'display')}
                alt={altText(x.caption, x.room ? `${x.room}, ${street}` : street)}
                fetchPriority={i === 0 ? 'high' : undefined}
                loading={i === index ? 'eager' : 'lazy'}
              />
            </Link>
          )
        })}
        {count > 1 && (
          <>
            <button type="button" className="carousel-arrow prev" aria-label="Previous photo" onClick={() => step(-1)}>
              ←
            </button>
            <button type="button" className="carousel-arrow next" aria-label="Next photo" onClick={() => step(1)}>
              →
            </button>
          </>
        )}
      </div>
      <figcaption className="carousel-text" aria-live="polite">
        {(s.room || count > 1) && (
          <div className="carousel-bar">
            <span className="carousel-label">{s.room ?? ''}</span>
            {count > 1 && (
              <span className="num">
                {index + 1} / {count}
              </span>
            )}
          </div>
        )}
        {/* Two lines, then More; starts collapsed for each photo. */}
        <Caption key={s.id} text={s.caption} />
      </figcaption>
    </figure>
  )
}
