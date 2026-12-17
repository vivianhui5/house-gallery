'use client'

import { Check, AlertCircle, Eye, LogOut } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { logout } from '../actions'
import { withBase } from '@/lib/site'

export type ToastKind = 'success' | 'error' | 'info'
type ToastItem = { id: number; message: string; type: ToastKind }

/** Short messages in the corner after each save, as in the atqhunter admin. */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const show = useCallback((message: string, type: ToastKind = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => (prev.some((t) => t.message === message) ? prev : [...prev, { id, message, type }]))
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500)
  }, [])
  return [toasts, show] as const
}

export function AdminShell({ brand, toasts = [], children }: { brand: string; toasts?: ToastItem[]; children: ReactNode }) {
  return (
    <div className="admin-layout">
      <nav className="admin-navbar">
        <div className="admin-navbar-content">
          <div className="admin-brand">
            <span className="admin-brand-text">{brand}</span>
            <span className="admin-brand-label">Admin</span>
          </div>
          <div className="admin-nav-links" />
          <div className="admin-actions">
            <a href={withBase('/')} target="_blank" rel="noopener noreferrer" className="admin-action-link">
              <Eye size={18} />
              <span>Public View</span>
            </a>
            <form action={logout}>
              <button type="submit" className="admin-sign-out">
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </nav>

      <main className="admin-content">{children}</main>

      <div className="toast-container" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === 'success' ? <Check size={20} /> : t.type === 'error' ? <AlertCircle size={20} /> : null}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export const errorText = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.')
