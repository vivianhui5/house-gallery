import type { Metadata } from 'next'
import { homeCover } from '@/lib/access'
import { getGallery } from '@/lib/gallery'
import { mediaUrl } from '@/lib/media'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Admin sign in', robots: { index: false } }

export default async function LoginPage() {
  const g = await getGallery()
  const cover = homeCover(g)
  return (
    <div className="login">
      <div className="side" aria-hidden="true">
        {cover && <img src={mediaUrl(cover.id, 'display')} alt="" />}
      </div>
      <div className="form-wrap">
        <LoginForm street={g.property.street} />
      </div>
    </div>
  )
}
