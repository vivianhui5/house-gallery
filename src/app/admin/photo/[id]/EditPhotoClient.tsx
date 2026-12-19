'use client'

import { ArrowLeft, ExternalLink, Image as ImageIcon, Loader2, Lock, Save, Trash2, Unlock } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { mediaUrl } from '@/lib/media'
import { LOOSE_ID } from '@/lib/types'
import { deletePhoto, movePhoto, setFolderCover, setPhotoPassword, updateCaption } from '../../actions'
import type { AdminPhoto } from '../../types'
import { AdminShell, errorText, useToasts } from '../../ui/AdminShell'
import { photoTitle } from '../../ui/cards'
import { PasswordDrawer } from '../../ui/modals'

type GalleryOption = { id: string; name: string; slug: string; locked: boolean; coverPhotoId: string | null }

export function EditPhotoClient({
  brand,
  photo,
  folderId,
  publicHref,
  galleries,
}: {
  brand: string
  photo: AdminPhoto | null
  folderId: string | null
  publicHref: string | null
  galleries: GalleryOption[]
}) {
  const router = useRouter()
  const [toasts, toast] = useToasts()
  const [caption, setCaption] = useState(photo?.caption ?? '')
  const [gallery, setGallery] = useState(folderId ?? LOOSE_ID)
  const [saving, setSaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
  const [pwSaving, setPwSaving] = useState(false)

  const backHref = !folderId || folderId === LOOSE_ID ? '/admin' : `/admin?gallery=${folderId}`

  if (!photo || !folderId) {
    return (
      <AdminShell brand={brand} toasts={toasts}>
        <div className="admin-form-page">
          <div className="admin-form-page-header">
            <button type="button" onClick={() => router.push('/admin')} className="admin-back-link">
              <ArrowLeft size={18} />
              Back
            </button>
            <h1 className="admin-form-page-title">Photo not found</h1>
          </div>
          <p className="admin-form-help-text">It may have been deleted.</p>
        </div>
      </AdminShell>
    )
  }

  const current = galleries.find((g) => g.id === folderId)
  const target = galleries.find((g) => g.id === gallery)
  const dirty = caption !== photo.caption || gallery !== folderId
  const locked = photo.password !== null
  const isGalleryCover = current?.coverPhotoId === photo.id

  const step = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    try {
      await fn()
      toast(ok)
      router.refresh()
    } catch (e) {
      toast(errorText(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dirty) return
    setSaving(true)
    try {
      if (caption !== photo.caption) await updateCaption(folderId, photo.id, caption)
      if (gallery !== folderId) await movePhoto(folderId, photo.id, gallery)
      toast('Photo updated successfully!')
      router.refresh()
    } catch (err) {
      toast(errorText(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminShell brand={brand} toasts={toasts}>
      <div className="admin-form-page">
        <div className="admin-form-page-header">
          <button type="button" onClick={() => router.push(backHref)} className="admin-back-link">
            <ArrowLeft size={18} />
            Back
          </button>
          <h1 className="admin-form-page-title">Edit Photo</h1>
          {publicHref && (
            <a href={publicHref} target="_blank" rel="noopener noreferrer" className="admin-artwork-view-stats admin-public-link">
              <ExternalLink size={16} />
              <span>View on site</span>
            </a>
          )}
        </div>

        <form onSubmit={save}>
          <div className="admin-image-upload-section">
            <div className="admin-form-label" style={{ marginBottom: '1rem' }}>Image</div>
            <div className="admin-edit-photo">
              <img src={mediaUrl(photo.id, 'display')} alt={photoTitle(photo)} />
            </div>
            <p className="admin-form-help-text">
              {photo.fileName}
              {photo.width > 0 && ` · ${photo.width} × ${photo.height}`} · the original is kept at full quality
            </p>
          </div>

          <div className="admin-form-section">
            <label htmlFor="caption" className="admin-form-label">Caption</label>
            <textarea
              id="caption"
              className="admin-form-textarea admin-grow"
              rows={5}
              maxLength={5000}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Shown under the photo. Press Enter for a new paragraph."
              aria-describedby="caption-meta"
            />
            <div id="caption-meta" className="admin-text-meta">
              <span>Visitors see the first two lines, then a “More” link for the rest.</span>
              <span className={caption.length > 4500 ? 'over' : undefined}>{caption.length.toLocaleString()} / 5,000</span>
            </div>
          </div>

          <div className="admin-form-section">
            <label htmlFor="gallery" className="admin-form-label">Gallery</label>
            <select id="gallery" className="admin-form-select" value={gallery} onChange={(e) => setGallery(e.target.value)}>
              <option value={LOOSE_ID}>Main page (no gallery)</option>
              {galleries.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                  {g.locked ? ' 🔒' : ''}
                </option>
              ))}
            </select>
            {gallery !== folderId && (
              <p className="admin-form-help-text">
                Click Save Changes to move this photo to {target ? `“${target.name}”` : 'the main page'}.
              </p>
            )}
            {target?.locked && (
              <div className="admin-warning-box">
                <strong>Password Protected:</strong> This gallery is password protected. This photo will be too.
              </div>
            )}
          </div>

          <div className="admin-form-section">
            <div className="admin-form-label">Password</div>
            <div className="admin-inline-row">
              <span className={`admin-lock-status${locked ? ' on' : ''}`}>
                {locked ? <Lock size={16} /> : <Unlock size={16} />}
                {locked ? 'This photo has its own password' : 'No password on this photo'}
              </span>
              <button type="button" className="admin-secondary-button admin-small-button" onClick={() => setPwOpen(true)}>
                {locked ? 'Manage password' : 'Add password'}
              </button>
            </div>
          </div>

          {folderId !== LOOSE_ID && (
            <div className="admin-form-section">
              <div className="admin-form-label">Gallery cover</div>
              <div className="admin-inline-row">
                <button
                  type="button"
                  className="admin-secondary-button admin-small-button"
                  disabled={busy || isGalleryCover}
                  onClick={() => step(() => setFolderCover(folderId, photo.id), 'Gallery cover updated!')}
                >
                  <ImageIcon size={14} />
                  <span>{isGalleryCover ? 'This is the gallery cover' : 'Use as gallery cover'}</span>
                </button>
              </div>
            </div>
          )}

          <button type="submit" disabled={saving || !dirty} className="admin-submit-button">
            {saving ? (
              <>
                <Loader2 size={20} className="admin-spinner" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save size={20} />
                <span>Save Changes</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="admin-delete-post-button"
            disabled={busy || saving}
            onClick={async () => {
              if (!confirm('Are you sure you want to delete this photo? This can’t be undone.')) return
              setBusy(true)
              try {
                await deletePhoto(folderId, photo.id)
                toast('Photo deleted successfully')
                router.push(backHref)
                router.refresh()
              } catch (e) {
                toast(errorText(e), 'error')
                setBusy(false)
              }
            }}
          >
            <Trash2 size={18} />
            <span>Delete Photo</span>
          </button>
        </form>
      </div>

      {pwOpen && (
        <PasswordDrawer
          title={photoTitle(photo)}
          current={photo.password}
          saving={pwSaving}
          onCancel={() => setPwOpen(false)}
          onSave={async (pw) => {
            setPwSaving(true)
            try {
              await setPhotoPassword(folderId, photo.id, pw)
              toast(pw ? 'Password set successfully' : 'Password removed successfully')
              setPwOpen(false)
              router.refresh()
            } catch (e) {
              toast(errorText(e), 'error')
            } finally {
              setPwSaving(false)
            }
          }}
        />
      )}
    </AdminShell>
  )
}
