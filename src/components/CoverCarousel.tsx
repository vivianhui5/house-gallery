'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { mediaUrl } from '@/lib/media'
import type { CoverSlide } from '@/lib/access'

const INTERVAL = 5000

/** Home page cover: steps through the gallery's photos in order. Pauses on hover, focus, or when motion is reduced. */
export function CoverCarousel({ slides, street }: { slides: CoverSlide[]; street: string }) {
  const [index, setIndex] = useState(0)
  // Hover and keyboard focus pause it for a moment; the Pause button stops it until Play.
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  const [stopped, setStopped] = useState(false)
  const [reduced, setReduced] = useState(false)
  const count = slides.length
  const step = useCallback((by: number) => setIndex((i) => (((i + by) % count) + count) % count), [count])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  // Stop while the tab is hidden, so it doesn't race ahead in the background.
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    const update = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])

  const playing = count > 1 && !hovering && !focused && !stopped && !reduced && !hidden
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => step(1), INTERVAL)
    return () => clearTimeout(t)
  }, [playing, index, step])

  if (count === 0) return null
  const s = slides[index]
  const next = slides[(index + 1) % count]
  const label = [s.room, s.caption.split('\n')[0].trim()].filter(Boolean).join(' · ')

  return (
    <figure
      className="cover carousel"
      aria-roledescription="carousel"
      aria-label={`Photos of ${street}`}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={(e) => e.target.matches(':focus-visible') && setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
    >
      <div className="photo-box">
        {slides.map((x, i) => {
          // Keep the current, previous and next photos in the page so changes fade without a blank.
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
                alt={x.caption || (x.room ? `${x.room}, ${street}` : street)}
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
        {/* Fetch the next photo early so it's ready when the slide changes. */}
        {count > 1 && next && <link rel="prefetch" as="image" href={mediaUrl(next.id, 'display')} />}
      </div>
      <figcaption className="carousel-bar">
        <span className="carousel-label" aria-live={playing ? 'off' : 'polite'}>
          {label}
        </span>
        {count > 1 && (
          <span className="carousel-controls">
            <span className="num">
              {index + 1} / {count}
            </span>
            {!reduced && (
              <button type="button" className="link-btn" onClick={() => setStopped(!stopped)}>
                {stopped ? 'Play' : 'Pause'}
              </button>
            )}
          </span>
        )}
      </figcaption>
    </figure>
  )
}
