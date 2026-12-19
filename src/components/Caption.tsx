'use client'

import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Shows the first lines of a caption (two; three for a room description). If there is more, a "More" button expands it;
 * in the viewer the expanded text scrolls inside a fixed-height panel.
 * Give it a `key` per photo so it starts collapsed for each one.
 */
export function Caption({ text, variant = 'grid' }: { text: string; variant?: 'grid' | 'viewer' | 'description' }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || open) return
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, open])

  if (!text) return null
  const base = { grid: 'caption', viewer: 'viewer-caption', description: 'room-description' }[variant]
  return (
    <div className={`${base} ${open ? 'open' : 'clamped'}`}>
      <p
        ref={ref}
        tabIndex={open && variant === 'viewer' ? 0 : undefined}
        // In the full-screen viewer, clicking cut-off text opens the rest too.
        onClick={variant === 'viewer' && overflows && !open ? () => setOpen(true) : undefined}
        style={variant === 'viewer' && overflows && !open ? { cursor: 'pointer' } : undefined}
      >
        {text}
      </p>
      {(overflows || open) && (
        <button type="button" className="link-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {variant === 'viewer' ? (open ? 'Show less' : 'Show full caption') : open ? 'Less' : 'More'}
        </button>
      )}
    </div>
  )
}
