import Link from 'next/link'
import type { ContactTarget } from '@/lib/contact'
import { ContactLink } from './ContactLink'
import { CopyLinkButton } from './CopyLinkButton'

export function SiteHeader({ street, contact }: { street: string; contact?: ContactTarget }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="eyebrow">
          {street || 'Home'}
        </Link>
        <nav aria-label="Site">
          <Link href="/#gallery" className="hide-sm">
            Gallery
          </Link>
          <CopyLinkButton className="link-btn hide-sm" />
          <Link href="/admin" className="admin-link" prefetch={false}>
            Admin
          </Link>
          {contact ? (
            <ContactLink target={contact} className="btn">
              Contact seller
            </ContactLink>
          ) : (
            <Link href="/#contact" className="btn">
              Contact seller
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
