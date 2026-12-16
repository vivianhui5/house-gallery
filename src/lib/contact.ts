import type { Property } from './types'

/** Plain mail link: what "Contact seller" does before the page's script loads. */
export function contactHref(p: Property, subject?: string) {
  if (p.contactEmail) {
    const s = subject ?? `Inquiry about ${p.street || 'the house'}`
    return `mailto:${p.contactEmail}?subject=${encodeURIComponent(s)}`
  }
  if (p.contactPhone) return `tel:${p.contactPhone.replace(/[^\d+]/g, '')}`
  return '/#contact'
}

/** Everything the contact form needs: a fallback link, the subject to start with, and its heading. */
export type ContactTarget = { href: string; subject: string; eyebrow: string; heading: string }

export function contactTarget(p: Property, about?: string): ContactTarget {
  const street = p.street || 'the house'
  if (about) {
    const subject = `Password request: ${about}`
    return { href: contactHref(p, subject), subject, eyebrow: 'Ask for access', heading: about }
  }
  const subject = `Inquiry about ${street}`
  return { href: contactHref(p, subject), subject, eyebrow: 'Contact the seller', heading: street }
}
