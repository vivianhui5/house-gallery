import Link from 'next/link'
import { CopyLinkButton } from './CopyLinkButton'

export function SiteHeader({ street }: { street: string }) {
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="eyebrow">
          {street || 'Home'}
        </Link>
        <nav aria-label="Site">
          <Link href="/#rooms" className="hide-sm">
            Rooms
          </Link>
          <CopyLinkButton className="link-btn hide-sm" />
          <Link href="/admin" className="admin-link" prefetch={false}>
            Admin
          </Link>
          <Link href="/#contact" className="btn">
            Contact seller
          </Link>
        </nav>
      </div>
    </header>
  )
}
