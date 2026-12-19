'use client'

import { ArrowLeft, ChevronLeft, ChevronRight, FolderPlus, Loader2, Plus, Upload, X } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { LOOSE_ID } from '@/lib/types'
import { createFolder } from '../actions'
import { ACCEPT, uploadPhoto } from '../upload'
import { AdminShell, errorText, useToasts } from '../ui/AdminShell'
import { SetPasswordField, useEscape } from '../ui/modals'

type Pick = { id: string; file: File; preview: string; caption: string; progress: number; state: 'ready' | 'uploading' | 'done' | 'error' }
type GalleryOption = { id: string; name: string; locked: boolean }

const MAX = 60

type Props = { brand: string; galleries: GalleryOption[] }

/** Opened from a gallery (?gallery=id), the upload goes there by default. */
export function UploadClient(props: Props) {
  const g = useSearchParams().get('gallery')
  const start = g && props.galleries.some((x) => x.id === g) ? g : LOOSE_ID
  // Next keeps a visited page's state when you come back to it, so start over whenever the gallery changes.
  return <UploadForm key={start} start={start} {...props} />
}

function UploadForm({ brand, galleries: initialGalleries, start }: Props & { start: string }) {
  const router = useRouter()
  const [toasts, toast] = useToasts()
  const [galleries, setGalleries] = useState(initialGalleries)
  const [gallery, setGallery] = useState(start)
  // The photo open in the large editor, and whether to put the cursor in its caption.
  const [viewing, setViewing] = useState<{ index: number; typing: boolean } | null>(null)
  const [password, setPassword] = useState<string | null>(null)
  const [picks, setPicks] = useState<Pick[]>([])
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPassword, setNewPassword] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const busy = useRef(false)

  // Free the preview images when leaving the page.
  const picksRef = useRef(picks)
  useEffect(() => {
    picksRef.current = picks
  }, [picks])
  useEffect(() => () => picksRef.current.forEach((p) => URL.revokeObjectURL(p.preview)), [])

  const backHref = gallery === LOOSE_ID ? '/admin' : `/admin?gallery=${gallery}`
  const selected = galleries.find((g) => g.id === gallery)

  const addFiles = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => ACCEPT.split(',').includes(f.type))
    const skipped = (list?.length ?? 0) - files.length
    if (skipped > 0) toast(`${skipped} file${skipped === 1 ? '' : 's'} skipped: use JPG, PNG, WebP or AVIF`, 'error')
    setPicks((prev) => [
      ...prev,
      ...files.slice(0, MAX - prev.length).map((file) => ({
        id: `${Date.now()}-${Math.random()}`,
        file,
        preview: URL.createObjectURL(file),
        caption: '',
        progress: 0,
        state: 'ready' as const,
      })),
    ])
  }

  const remove = (id: string) =>
    setPicks((prev) => {
      const p = prev.find((x) => x.id === id)
      if (p) URL.revokeObjectURL(p.preview)
      return prev.filter((x) => x.id !== id)
    })

  const update = (id: string, patch: Partial<Pick>) => setPicks((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return
    const next = [...picks]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(index, 0, moved)
    setDragIndex(index)
    setPicks(next)
  }

  const createGallery = async () => {
    const name = newName.trim()
    if (!name) return
    if (galleries.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
      toast('A gallery with this name already exists', 'error')
      return
    }
    setCreating(true)
    try {
      const f = await createFolder(name, newPassword)
      setGalleries((prev) => [...prev, { id: f.id, name: f.name, locked: newPassword !== null }])
      setGallery(f.id)
      setShowNew(false)
      setNewName('')
      setNewPassword(null)
      toast('Gallery created!')
    } catch (e) {
      toast(errorText(e), 'error')
    } finally {
      setCreating(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy.current || picks.length === 0) return
    busy.current = true
    setLoading(true)
    const todo = picks.filter((p) => p.state !== 'done')
    let failed = 0
    // Each photo is saved after the one before it, so they keep the order shown here.
    let after: Promise<unknown> = Promise.resolve()
    await Promise.all(
      todo.map((p) => {
        update(p.id, { state: 'uploading', progress: 0 })
        const job = uploadPhoto(gallery, p.file, (f) => update(p.id, { progress: f }), after, {
          caption: p.caption.trim(),
          password,
        }).then(() => update(p.id, { state: 'done', progress: 1 }))
        after = job.catch(() => {})
        return job.catch(() => {
          failed++
          update(p.id, { state: 'error' })
        })
      }),
    )
    setLoading(false)
    busy.current = false
    if (failed) {
      toast(`${failed} of ${todo.length} uploads failed. Click Submit again to retry them.`, 'error')
      return
    }
    toast(todo.length === 1 ? 'Photo uploaded successfully!' : `${todo.length} photos uploaded successfully!`)
    router.refresh()
    setTimeout(() => {
      // Clear the form, so it's empty the next time the page is opened.
      picks.forEach((p) => URL.revokeObjectURL(p.preview))
      setPicks([])
      setPassword(null)
      router.push(backHref)
    }, 800)
  }

  return (
    <AdminShell brand={brand} toasts={toasts}>
      <div className="admin-form-page">
        <div className="admin-form-page-header">
          <button type="button" onClick={() => router.push(backHref)} className="admin-back-link">
            <ArrowLeft size={18} />
            Back
          </button>
          <h1 className="admin-form-page-title">Upload Photos</h1>
        </div>

        <form onSubmit={submit}>
          <div className="admin-form-section">
            <label htmlFor="gallery" className="admin-form-label">Gallery</label>
            {showNew ? (
              <div>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Gallery name"
                  aria-label="New gallery name"
                  autoFocus
                  className="admin-form-input"
                />
                <div style={{ marginTop: '0.75rem' }}>
                  <SetPasswordField
                    id="new-gallery-password"
                    label="Gallery password (optional)"
                    applied={newPassword}
                    onApply={setNewPassword}
                    idleHelp="Type a password and click Set password. Nothing is saved until you click it."
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={createGallery} disabled={creating || !newName.trim()} className="admin-primary-button">
                    {creating ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNew(false)
                      setNewName('')
                      setNewPassword(null)
                    }}
                    className="admin-secondary-button"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="admin-gallery-selector">
                  <select id="gallery" className="admin-form-select" value={gallery} onChange={(e) => setGallery(e.target.value)}>
                    <option value={LOOSE_ID}>Main page (no gallery)</option>
                    {galleries.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                        {g.locked ? ' 🔒' : ''}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowNew(true)}
                    className="admin-add-gallery-button"
                    title="Create new gallery"
                    aria-label="Create new gallery"
                  >
                    <FolderPlus size={20} />
                  </button>
                </div>
                {selected?.locked && (
                  <div className="admin-warning-box">
                    <strong>Password Protected:</strong> This gallery is password protected. These photos will be too.
                  </div>
                )}
              </>
            )}
          </div>

          <div className="admin-image-upload-section">
            <div className="admin-form-label" style={{ marginBottom: '1rem' }}>Images *</div>
            {picks.length === 0 ? (
              <label className="admin-image-upload-area">
                <div className="admin-image-upload-icon">
                  <Upload size={40} />
                </div>
                <div className="admin-image-upload-text">Click to upload images</div>
                <div className="admin-image-upload-hint">Up to {MAX} images • JPG, PNG, WebP • kept at full quality</div>
                <input type="file" accept={ACCEPT} multiple onChange={(e) => {
                  addFiles(e.target.files)
                  e.target.value = ''
                }} style={{ display: 'none' }} />
              </label>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <span className="admin-image-count">
                    {picks.length} of {MAX} images · each becomes its own photo with its own caption
                  </span>
                  {!loading && (
                    <button
                      type="button"
                      className="admin-remove-all"
                      onClick={() => {
                        if (!confirm('Are you sure you want to remove all images?')) return
                        picks.forEach((p) => URL.revokeObjectURL(p.preview))
                        setPicks([])
                      }}
                    >
                      Remove all
                    </button>
                  )}
                </div>
                <div className="admin-image-preview-grid">
                  {picks.map((p, index) => (
                    <div
                      key={p.id}
                      className="admin-upload-card"
                      onDragOver={(e) => onDragOver(e, index)}
                      style={{ opacity: dragIndex === index ? 0.5 : 1 }}
                    >
                      <div
                        className="admin-image-preview-item"
                        draggable={!loading}
                        onDragStart={() => setDragIndex(index)}
                        onDragEnd={() => setDragIndex(null)}
                        style={{ cursor: loading ? 'default' : 'grab' }}
                      >
                        <button type="button" className="admin-preview-open" onClick={() => setViewing({ index, typing: false })} aria-label={`Open image ${index + 1} large`}>
                          <img src={p.preview} alt="" />
                        </button>
                        {!loading && p.state !== 'done' && <div className="admin-preview-tag">⋮⋮ Drag to reorder</div>}
                        {p.state !== 'done' && !loading && (
                          <button type="button" onClick={() => remove(p.id)} className="admin-image-remove-button" aria-label={`Remove image ${index + 1}`}>
                            <X size={16} />
                          </button>
                        )}
                        <div className="admin-preview-number">{index + 1}</div>
                        {(p.state === 'uploading' || p.state === 'done' || p.state === 'error') && (
                          <div className={`admin-preview-progress ${p.state}`}>
                            {p.state === 'error' ? 'Failed' : p.state === 'done' ? 'Uploaded' : `${Math.round(p.progress * 100)}%`}
                            <div className="bar">
                              <div style={{ width: `${Math.round(p.progress * 100)}%` }} />
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        className={`admin-upload-caption${p.caption.trim() ? '' : ' empty'}`}
                        onClick={() => setViewing({ index, typing: true })}
                        disabled={loading || p.state === 'done'}
                        aria-label={`${p.caption.trim() ? 'Edit' : 'Add'} caption for image ${index + 1}`}
                      >
                        {p.caption.trim() || 'Add a caption…'}
                      </button>
                      {index === 0 && picks.length > 1 && p.caption.trim() && !loading && (
                        <button
                          type="button"
                          className="admin-copy-caption"
                          onClick={() => setPicks((prev) => prev.map((x) => (x.state === 'done' ? x : { ...x, caption: p.caption })))}
                        >
                          Copy to all {picks.length} photos
                        </button>
                      )}
                    </div>
                  ))}
                  {picks.length < MAX && !loading && (
                    <label className="admin-add-more">
                      <Plus size={24} />
                      <input
                        type="file"
                        accept={ACCEPT}
                        multiple
                        onChange={(e) => {
                          addFiles(e.target.files)
                          e.target.value = ''
                        }}
                        style={{ display: 'none' }}
                        aria-label="Add more images"
                      />
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>


          <div className="admin-form-section">
            <SetPasswordField
              id="password"
              label="Password for every photo in this upload (optional)"
              applied={password}
              onApply={setPassword}
              idleHelp={
                selected?.locked
                  ? 'These photos are already protected by the gallery password. A password here is needed on top of it.'
                  : 'Type a password and click Set password. Nothing is saved until you click it.'
              }
            />
          </div>

          <button type="submit" disabled={loading || picks.length === 0} className="admin-submit-button">
            {loading ? (
              <>
                <Loader2 size={20} className="admin-spinner" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Upload size={20} />
                <span>Submit {picks.length > 1 ? `${picks.length} Photos` : 'Photo'}</span>
              </>
            )}
          </button>
        </form>
      </div>
      {viewing && picks[viewing.index] && (
        <PhotoEditor
          key={viewing.typing ? 'typing' : 'viewing'}
          pick={picks[viewing.index]}
          index={viewing.index}
          count={picks.length}
          typing={viewing.typing}
          editable={!loading && picks[viewing.index].state !== 'done'}
          onCaption={(text) => update(picks[viewing.index].id, { caption: text })}
          onStep={(by) => setViewing((v) => (v ? { ...v, index: (v.index + by + picks.length) % picks.length } : v))}
          onClose={() => setViewing(null)}
        />
      )}
    </AdminShell>
  )
}

/**
 * A chosen photo, large, with a roomy caption box beside it. Previous / Next move through the others
 * without closing, so a whole upload can be captioned in one go. Escape, Done or a click outside closes it.
 */
function PhotoEditor({
  pick,
  index,
  count,
  typing,
  editable,
  onCaption,
  onStep,
  onClose,
}: {
  pick: Pick
  index: number
  count: number
  typing: boolean
  editable: boolean
  onCaption: (text: string) => void
  onStep: (by: number) => void
  onClose: () => void
}) {
  const box = useRef<HTMLTextAreaElement>(null)
  useEscape(onClose)
  // Arrow keys change photo, except while typing in the caption.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') onStep(1)
      if (e.key === 'ArrowLeft') onStep(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStep])
  // Opened from a caption: the cursor goes to the end of it, on this photo and each one after.
  useEffect(() => {
    const el = box.current
    if (!typing || !el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [typing, index])

  return (
    <div className="admin-photo-editor" role="dialog" aria-modal="true" aria-label={`Photo ${index + 1} of ${count}`} onClick={onClose}>
      <div className="admin-photo-editor-panel" onClick={(e) => e.stopPropagation()}>
        <div className="admin-photo-editor-image">
          <img src={pick.preview} alt={`Photo ${index + 1} of ${count}`} />
          {count > 1 && (
            <>
              <button type="button" className="admin-lightbox-arrow prev" onClick={() => onStep(-1)} aria-label="Previous photo">
                <ChevronLeft size={28} />
              </button>
              <button type="button" className="admin-lightbox-arrow next" onClick={() => onStep(1)} aria-label="Next photo">
                <ChevronRight size={28} />
              </button>
            </>
          )}
        </div>
        <div className="admin-photo-editor-side">
          <div className="admin-photo-editor-head">
            <span>
              Photo {index + 1} of {count}
            </span>
            <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close" autoFocus={!typing}>
              <X size={20} />
            </button>
          </div>
          <label htmlFor="photo-editor-caption" className="admin-form-label">
            Caption (optional)
          </label>
          <textarea
            id="photo-editor-caption"
            ref={box}
            className="admin-form-textarea admin-photo-editor-caption"
            value={pick.caption}
            onChange={(e) => onCaption(e.target.value)}
            maxLength={5000}
            disabled={!editable}
            placeholder="What should buyers know about this photo? Press Enter for a new paragraph."
            aria-describedby="photo-editor-meta"
          />
          <div id="photo-editor-meta" className="admin-text-meta">
            <span>Visitors see the first two lines, then a “More” link.</span>
            <span className={pick.caption.length > 4500 ? 'over' : undefined}>{pick.caption.length.toLocaleString()} / 5,000</span>
          </div>
          <div className="admin-photo-editor-foot">
            {count > 1 ? (
              <>
                <button type="button" className="admin-secondary-button" onClick={() => onStep(-1)}>
                  <ChevronLeft size={16} /> Previous
                </button>
                {index < count - 1 ? (
                  <button type="button" className="admin-primary-button" onClick={() => onStep(1)}>
                    Next <ChevronRight size={16} />
                  </button>
                ) : (
                  <button type="button" className="admin-primary-button" onClick={onClose}>
                    Done
                  </button>
                )}
              </>
            ) : (
              <button type="button" className="admin-primary-button" onClick={onClose}>
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
