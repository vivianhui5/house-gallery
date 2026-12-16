import type { Metadata } from 'next'
import Link from 'next/link'
import { getGallery } from '@/lib/gallery'
import { LoginForm } from './LoginForm'

export const metadata: Metadata = { title: 'Admin sign in', robots: { index: false } }

export default async function LoginPage() {
  const g = await getGallery()
  return (
    <div className="login-page">
      <div className="login-container">
        <Link href="/" className="login-brand">
          <span className="brand-primary">{g.property.street || 'House'}</span>
          <span className="brand-secondary">Admin</span>
        </Link>
        <div className="login-card">
          <div className="login-header">
            <h1 className="login-title">Restricted Access</h1>
          </div>
          <LoginForm />
          <div className="login-footer">
            <Link href="/" className="back-home-link">
              ← Back to Gallery
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
