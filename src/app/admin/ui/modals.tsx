'use client'

import { AlertTriangle, Check, Copy, Eye, EyeOff, Loader2, Lock, Search, Unlock, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { mediaUrl } from '@/lib/media'
import type { AdminPhoto } from '../types'

export const MIN_PASSWORD = 4

/** Escape closes the open dialog. */
export function useEscape(onClose: () => void, active = true) {
  const ref = useRef(onClose)
  useEffect(() => {
    ref.current = onClose
  })
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') ref.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="search-bar admin-search">
      <Search className="search-icon" size={20} />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="search-input"
        aria-label="Search"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="search-clear" aria-label="Clear search">
          <X size={18} />
        </button>
      )}
    </div>
  )
}

/** Password box with a show/hide eye, used by every password field. */
export function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoFocus,
  disabled,
}: {
  id?: string
  value: string
  onChange: (v: string) => void
  placeholder: string
  autoFocus?: boolean
  disabled?: boolean
}) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="admin-form-input"
        placeholder={placeholder}
        autoComplete="new-password"
        autoFocus={autoFocus}
        disabled={disabled}
        style={{ paddingRight: '2.5rem' }}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="admin-eye-button"
        title={show ? 'Hide password' : 'Show password'}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

/** "Type a password, then click Set password", the atqhunter way. Nothing is applied until the button is clicked. */
export function SetPasswordField({
  id,
  label,
  applied,
  onApply,
  idleHelp,
}: {
  id: string
  label: string
  applied: string | null
  onApply: (pw: string | null) => void
  idleHelp: string
}) {
  const [draft, setDraft] = useState('')
  const t = draft.trim()
  return (
    <div className="admin-form-group">
      <label htmlFor={id} className="admin-form-label">{label}</label>
      <PasswordInput id={id} value={draft} onChange={setDraft} placeholder="Type a password, then click Set password" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
        <button
          type="button"
          className="admin-primary-button admin-small-button"
          disabled={t.length < MIN_PASSWORD}
          onClick={() => {
            onApply(t)
            setDraft('')
          }}
        >
          Set password
        </button>
        {applied && (
          <button
            type="button"
            className="admin-secondary-button admin-small-button"
            onClick={() => {
              onApply(null)
              setDraft('')
            }}
          >
            Clear password
          </button>
        )}
      </div>
      <p className="admin-form-help-text">
        {applied
          ? `You have set "${applied}" as the password.`
          : t.length > 0 && t.length < MIN_PASSWORD
            ? `Password must be at least ${MIN_PASSWORD} characters.`
            : t.length >= MIN_PASSWORD
              ? 'Click Set password to apply.'
              : idleHelp}
      </p>
    </div>
  )
}

/** Change a gallery's name and description. */
export function EditGalleryModal({
  name: startName,
  description: startDescription,
  onClose,
  onSave,
}: {
  name: string
  description: string
  onClose: () => void
  onSave: (name: string, description: string) => Promise<void>
}) {
  const [name, setName] = useState(startName)
  const [description, setDescription] = useState(startDescription)
  const [saving, setSaving] = useState(false)
  useEscape(() => !saving && onClose())
  const changed = name.trim() !== startName || description.trim() !== startDescription.trim()

  return (
    <div className="admin-modal-overlay" onClick={() => !saving && onClose()}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="edit-gallery-title">
        <div className="admin-modal-header">
          <h2 id="edit-gallery-title">Edit Gallery</h2>
          <button type="button" onClick={onClose} className="admin-modal-close" aria-label="Close" disabled={saving}>
            <X size={20} />
          </button>
        </div>
        <form
          className="admin-modal-content"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!name.trim() || !changed) return
            setSaving(true)
            try {
              await onSave(name.trim(), description.trim())
            } catch {
              // shown as a toast
            } finally {
              setSaving(false)
            }
          }}
        >
          <div className="admin-form-group">
            <label htmlFor="edit-gallery-name" className="admin-form-label">Gallery Name</label>
            <input
              id="edit-gallery-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="admin-form-input"
              maxLength={80}
              autoFocus
              required
            />
            {name.trim() !== startName && <p className="admin-form-help-text">Renaming also changes the gallery&apos;s web address.</p>}
          </div>
          <div className="admin-form-group">
            <label htmlFor="edit-gallery-description" className="admin-form-label">Description (optional)</label>
            <textarea
              id="edit-gallery-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="admin-form-textarea admin-grow"
              rows={4}
              maxLength={2000}
              placeholder="Shown under the gallery's name on its page, e.g. what was updated and when."
            />
          </div>
          <div className="admin-modal-footer">
            <button type="button" onClick={onClose} className="admin-secondary-button" disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="admin-primary-button" disabled={!name.trim() || !changed || saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function NewGalleryModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (name: string, password: string | null, description: string) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [password, setPassword] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  useEscape(() => !creating && onClose(), open)
  if (!open) return null

  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="new-gallery-title">
        <div className="admin-modal-header">
          <h2 id="new-gallery-title">Create New Gallery</h2>
          <button type="button" onClick={onClose} className="admin-modal-close" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <form
          className="admin-modal-content"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!name.trim()) return
            setCreating(true)
            try {
              await onCreate(name.trim(), password, description.trim())
              setName('')
              setDescription('')
              setPassword(null)
            } finally {
              setCreating(false)
            }
          }}
        >
          <div className="admin-form-group">
            <label htmlFor="gallery-name" className="admin-form-label">Gallery Name</label>
            <input
              id="gallery-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="admin-form-input"
              placeholder="e.g. Kitchen"
              autoFocus
              required
            />
          </div>
          <div className="admin-form-group">
            <label htmlFor="gallery-description" className="admin-form-label">Description (optional)</label>
            <textarea
              id="gallery-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="admin-form-textarea admin-grow"
              rows={4}
              maxLength={2000}
              placeholder="Shown under the gallery's name on its page, e.g. what was updated and when."
            />
          </div>
          <SetPasswordField
            id="gallery-password"
            label="Password (optional)"
            applied={password}
            onApply={setPassword}
            idleHelp="Set a password to protect this gallery and every photo in it."
          />
          <div className="admin-modal-footer">
            <button type="button" onClick={onClose} className="admin-secondary-button" disabled={creating}>
              Cancel
            </button>
            <button type="submit" className="admin-primary-button" disabled={!name.trim() || creating}>
              {creating ? 'Creating...' : 'Create Gallery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function DeleteGalleryModal({
  name,
  photoCount,
  deleting,
  onClose,
  onConfirm,
}: {
  name: string
  photoCount: number
  deleting: boolean
  onClose: () => void
  onConfirm: () => void
}) {
  useEscape(() => !deleting && onClose())
  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="delete-gallery-title">
        <div className="admin-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <AlertTriangle size={24} style={{ color: '#DC2626' }} />
            <h2 id="delete-gallery-title">Delete Gallery</h2>
          </div>
          <button type="button" onClick={onClose} className="admin-modal-close" aria-label="Close" disabled={deleting}>
            <X size={20} />
          </button>
        </div>
        <div className="admin-modal-content">
          <p className="admin-modal-text">
            Are you sure you want to delete <strong>&ldquo;{name}&rdquo;</strong>?
          </p>
          {photoCount > 0 && (
            <div className="admin-danger-box">
              <p>Warning: This action cannot be undone</p>
              <ul>
                <li>
                  {photoCount} {photoCount === 1 ? 'photo' : 'photos'} will be deleted
                </li>
              </ul>
            </div>
          )}
          <p className="admin-modal-note">This gallery and all photos inside will be deleted. Can&apos;t be undone.</p>
          <div className="admin-modal-footer">
            <button type="button" onClick={onClose} className="admin-secondary-button" disabled={deleting}>
              Cancel
            </button>
            <button type="button" onClick={onConfirm} className="admin-primary-button admin-danger-button" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete Gallery'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Bottom drawer for a gallery's or photo's password. */
export function PasswordDrawer({
  title,
  current,
  saving,
  onCancel,
  onSave,
}: {
  title: string
  /** The password as it is now, or null for none. Shown only to the signed-in admin. */
  current: string | null
  saving: boolean
  onCancel: () => void
  onSave: (password: string | null) => Promise<void>
}) {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [visible, setVisible] = useState(false)
  const [copied, setCopied] = useState(false)
  useEscape(() => !saving && onCancel())
  const has = current !== null
  const t = draft.trim()

  const status = saving
    ? 'Saving...'
    : !has && !t
      ? 'No password. Type a password below and click Set password.'
      : !has
        ? 'Click Set password to apply this new password.'
        : !t
          ? 'Password set. Type a new password to replace it, or remove it.'
          : 'Click Set new password to replace the current password.'

  return (
    <>
      <div className="admin-drawer-backdrop" onClick={onCancel} />
      <div className="admin-drawer" role="dialog" aria-modal="true" aria-label={`Password for ${title}`}>
        <div className="admin-drawer-head">
          <div className="admin-drawer-title">
            {has ? <Lock size={18} className="on" /> : <Unlock size={18} />}
            <span className="name">{title}</span>
            <span className={`pill${has ? ' on' : ''}`}>{has ? 'Password set' : 'No password'}</span>
          </div>
          <button type="button" onClick={onCancel} disabled={saving} className="admin-drawer-close" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {has && (
          <div className="admin-drawer-current">
            <span className="label">Current password:</span>
            <span className="value">{visible ? current || '(unreadable)' : '••••••••'}</span>
            <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
              {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
            {visible && current && (
              <button
                type="button"
                aria-label="Copy password"
                onClick={async () => {
                  await navigator.clipboard.writeText(current)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
              >
                <Copy size={16} />
                {copied && <span style={{ marginLeft: '0.25rem', fontSize: '0.8rem' }}>Copied</span>}
              </button>
            )}
          </div>
        )}

        <PasswordInput
          value={draft}
          onChange={(v) => {
            setDraft(v)
            setError('')
          }}
          placeholder={has ? 'New password' : 'Type a password'}
          autoFocus
          disabled={saving}
        />
        <div className="admin-drawer-status">{status}</div>
        {error && <div className="admin-drawer-error" role="alert">{error}</div>}

        <div style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="admin-primary-button admin-wide-button"
            disabled={saving}
            onClick={async () => {
              setError('')
              if (!t) return setError(has ? 'Type a new password, or click Remove password' : 'Please type a password or click Cancel')
              if (t.length < MIN_PASSWORD) return setError(`Password must be at least ${MIN_PASSWORD} characters`)
              await onSave(t)
              setDraft('')
            }}
          >
            {saving ? (
              <>
                <Loader2 size={18} className="admin-spinner" /> Saving...
              </>
            ) : has ? (
              'Set new password'
            ) : (
              'Set password'
            )}
          </button>
          {has && (
            <button
              type="button"
              className="admin-secondary-button admin-wide-button"
              style={{ marginTop: '0.5rem' }}
              disabled={saving}
              onClick={async () => {
                setError('')
                await onSave(null)
                setDraft('')
              }}
            >
              Remove password
            </button>
          )}
        </div>
      </div>
    </>
  )
}

export function CoverImageSelector({
  photos,
  current,
  onClose,
  onSave,
}: {
  photos: AdminPhoto[]
  current: string | null
  onClose: () => void
  onSave: (photoId: string | null) => Promise<void>
}) {
  const [picked, setPicked] = useState<string | null>(current)
  const [saving, setSaving] = useState(false)
  useEscape(() => !saving && onClose())
  const save = async (id: string | null) => {
    setSaving(true)
    try {
      await onSave(id)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="admin-modal-overlay" onClick={onClose}>
      <div className="admin-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '800px' }} role="dialog" aria-modal="true" aria-labelledby="cover-title">
        <div className="admin-modal-header">
          <h2 id="cover-title">Select Cover Image</h2>
          <button type="button" onClick={onClose} className="admin-modal-close" aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="admin-modal-content">
          <p className="admin-modal-note" style={{ marginBottom: '1.5rem', fontWeight: 400 }}>
            Choose the photo shown on this gallery&apos;s card. With no cover, the first photo is used.
          </p>
          {photos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: '#78716c' }}>No photos in this gallery yet.</div>
          ) : (
            <div className="admin-cover-grid">
              {photos.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPicked(p.id)}
                  className={`admin-cover-option${picked === p.id ? ' selected' : ''}`}
                  aria-pressed={picked === p.id}
                >
                  {picked === p.id && (
                    <span className="admin-cover-check">
                      <Check size={14} />
                    </span>
                  )}
                  <img src={mediaUrl(p.id, 'thumb')} alt={p.caption || p.fileName} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="admin-modal-footer" style={{ padding: '0 1.5rem 1.5rem' }}>
          <button type="button" onClick={onClose} className="admin-secondary-button" disabled={saving}>
            Cancel
          </button>
          {current && (
            <button type="button" onClick={() => save(null)} className="admin-secondary-button" disabled={saving}>
              Remove Cover
            </button>
          )}
          <button type="button" onClick={() => save(picked)} className="admin-primary-button" disabled={saving || !picked}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
