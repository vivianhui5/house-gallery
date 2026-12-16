import type { Property } from './types'

/** Where "Contact seller / Contact the owner" goes: email first, then phone, then the contact section. */
export function contactHref(p: Property, subject?: string) {
  if (p.contactEmail) {
    const s = subject ?? `About ${p.street || 'the house'}`
    return `mailto:${p.contactEmail}?subject=${encodeURIComponent(s)}`
  }
  if (p.contactPhone) return `tel:${p.contactPhone.replace(/[^\d+]/g, '')}`
  return '/#contact'
}
