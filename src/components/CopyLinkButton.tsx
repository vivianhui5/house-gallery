'use client'

import { useState } from 'react'

export function CopyLinkButton({ label = 'Copy share link', className = 'link-btn' }: { label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          window.prompt('Copy this link:', window.location.href)
        }
      }}
    >
      <span aria-live="polite">{copied ? 'Link copied' : label}</span>
    </button>
  )
}
