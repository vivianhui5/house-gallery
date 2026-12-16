'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripIcon, LockIcon } from '@/components/icons'
import { mediaUrl } from '@/lib/media'
import { LOOSE_ID } from '@/lib/types'
import {
  deleteFolder,
  deletePhoto,
  renameFolder,
  reorderPhotos,
  setFolderCover,
  setFolderPassword,
  setHomeCover,
  setPhotoPassword,
  updateCaption,
} from './actions'
import { useDndSensors } from './dnd'
import type { AdminFolder, AdminPhoto } from './types'
import { ACCEPT, generatePassword, uploadPhoto } from './upload'

type Props = {
  folder: AdminFolder
  onChange: (f: AdminFolder) => void
  onDeleted: () => void
  refresh: () => void
}

const message = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong. Try again.')

export function FolderPanel({ folder, onChange, onDeleted, refresh }: Props) {
  return (
    <>
      {folder.id === LOOSE_ID ? (
        <div style={{ paddingBottom: 24, borderBottom: '1px solid var(--line)' }}>
          <h1 style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', margin: 0 }}>Main page photos</h1>
          <p className="muted" style={{ fontSize: 14, margin: '8px 0 0', maxWidth: 560 }}>
            Photos that aren’t in any room. They show on the main page, above the rooms. Anyone can see them unless you
            give a photo its own password.
          </p>
        </div>
      ) : (
        <>
          <NameRow folder={folder} onDeleted={onDeleted} refresh={refresh} />
          <AccessSection folder={folder} refresh={refresh} />
        </>
      )}
      <UploadSection folder={folder} onChange={onChange} />
      <PhotosSection folder={folder} onChange={onChange} refresh={refresh} />
    </>
  )
}

// ---------- name / delete ----------

function NameRow({ folder, onDeleted, refresh }: { folder: AdminFolder; onDeleted: () => void; refresh: () => void }) {
  const [name, setName] = useState(folder.name)
  const [status, setStatus] = useState('')
  const [pending, start] = useTransition()
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 24, borderBottom: '1px solid var(--line)' }}>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault()
          start(async () => {
            await renameFolder(folder.id, name)
            setStatus('Saved')
            refresh()
          })
        }}
      >
        <label htmlFor="fname" className="muted" style={{ fontWeight: 400 }}>Folder name</label>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            id="fname"
            className="input"
            style={{ fontSize: 26, fontWeight: 500, letterSpacing: '-0.02em', height: 52, width: 340, maxWidth: '100%' }}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setStatus('')
            }}
          />
          {name.trim() && name !== folder.name && (
            <button className="btn" disabled={pending}>Save name</button>
          )}
          <span className="status ok" role="status">{status}</span>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          Address: /{folder.slug}
        </span>
      </form>
      <button
        type="button"
        className="link-btn danger"
        disabled={pending}
        onClick={() => {
          const n = folder.photos.length
          if (!confirm(`Delete “${folder.name}” and its ${n} ${n === 1 ? 'photo' : 'photos'}? This can’t be undone.`)) return
          start(async () => {
            await deleteFolder(folder.id)
            onDeleted()
          })
        }}
      >
        Delete folder
      </button>
    </div>
  )
}

// ---------- access ----------

function AccessSection({ folder, refresh }: { folder: AdminFolder; refresh: () => void }) {
  const [mode, setMode] = useState<'public' | 'password'>(folder.password !== null ? 'password' : 'public')
  const [pw, setPw] = useState(folder.password ?? '')
  const [status, setStatus] = useState<{ text: string; kind?: 'ok' | 'err' }>({ text: '' })
  const [pending, start] = useTransition()
  const changed = mode === 'public' ? folder.password !== null : pw !== (folder.password ?? '') || folder.password === null

  return (
    <section className="admin-section admin-section-grid">
      <div className="about">
        <h2 className="eyebrow" style={{ margin: 0 }}>Who can see it</h2>
        <p>Protecting a folder protects every photo inside it.</p>
      </div>
      <form
        className="body"
        onSubmit={(e) => {
          e.preventDefault()
          if (mode === 'password' && pw.trim().length < 4) {
            setStatus({ text: 'Use at least 4 characters.', kind: 'err' })
            return
          }
          start(async () => {
            try {
              await setFolderPassword(folder.id, mode === 'password' ? pw : null)
              setStatus({ text: 'Saved', kind: 'ok' })
              refresh()
            } catch (err) {
              setStatus({ text: message(err), kind: 'err' })
            }
          })
        }}
      >
        <fieldset style={{ margin: 0, padding: 0, border: 0 }}>
          <legend className="sr-only">Folder access</legend>
          <label className={`choice${mode === 'public' ? ' on' : ''}`}>
            <input type="radio" name="access" checked={mode === 'public'} onChange={() => setMode('public')} />
            <span>
              <span className="t">Anyone with the site link</span>
              <span className="d">Shown like every other folder.</span>
            </span>
          </label>
          <div className={`choice${mode === 'password' ? ' on' : ''}`} style={{ flexDirection: 'column', cursor: 'default' }}>
            <label style={{ display: 'flex', gap: 14, cursor: 'pointer' }}>
              <input type="radio" name="access" checked={mode === 'password'} onChange={() => {
                setMode('password')
                if (!pw) setPw(generatePassword())
              }} />
              <span>
                <span className="t">Only people with the password</span>
                <span className="d">Visitors see a blurred preview until they enter it.</span>
              </span>
            </label>
            {mode === 'password' && (
              <div className="field" style={{ paddingLeft: 32 }}>
                <label htmlFor="fpw">Folder password</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                  <input
                    id="fpw"
                    className="input"
                    style={{ width: 280, maxWidth: '100%', height: 44 }}
                    value={pw}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(e) => setPw(e.target.value)}
                  />
                  <button type="button" className="link-btn" onClick={() => setPw(generatePassword())}>Generate new</button>
                  {folder.password && (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={async () => {
                        await navigator.clipboard.writeText(`${location.origin}/${folder.slug}\nPassword: ${folder.password}`)
                        setStatus({ text: 'Link and password copied', kind: 'ok' })
                      }}
                    >
                      Copy link + password
                    </button>
                  )}
                </div>
                <span className="muted" style={{ fontSize: 13 }}>
                  Changing the password locks the folder again for everyone who already unlocked it.
                </span>
              </div>
            )}
          </div>
        </fieldset>
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 20, marginTop: 16 }}>
          <span className={`status ${status.kind ?? ''}`} role="status">{status.text}</span>
          <button className="btn" disabled={pending || !changed}>{pending ? 'Saving…' : 'Save access'}</button>
        </div>
      </form>
    </section>
  )
}

// ---------- upload ----------

type UploadRow = { key: string; name: string; progress: number; error?: string }

function UploadSection({ folder, onChange }: { folder: AdminFolder; onChange: (f: AdminFolder) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<UploadRow[]>([])
  const [over, setOver] = useState(false)
  const latest = useRef(folder)
  useEffect(() => {
    latest.current = folder
  }, [folder])

  async function handle(files: FileList | File[]) {
    const list = [...files].filter((f) => ACCEPT.split(',').includes(f.type))
    const skipped = [...files].length - list.length
    const batch = list.map((f, i) => ({ key: `${Date.now()}-${i}-${f.name}`, name: f.name, progress: 0 }))
    setRows((r) => [
      ...batch,
      ...(skipped ? [{ key: `skip-${Date.now()}`, name: `${skipped} file(s)`, progress: 0, error: 'Not a JPEG, PNG, WebP or AVIF' }] : []),
      ...r.filter((x) => x.progress < 1 || x.error),
    ])
    const update = (key: string, patch: Partial<UploadRow>) =>
      setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)))

    // One "saved" signal per file; each file waits for the one before it.
    const saved = list.map(() => {
      let done = () => {}
      const promise = new Promise<void>((resolve) => (done = resolve))
      return { promise, done }
    })
    let next = 0
    const worker = async () => {
      while (next < list.length) {
        const i = next++
        const row = batch[i]
        try {
          const photo = await uploadPhoto(
            folder.id,
            list[i],
            (p) => update(row.key, { progress: p }),
            i > 0 ? saved[i - 1].promise : undefined,
          )
          const cur = latest.current
          onChange({ ...cur, photos: [...cur.photos, photo] })
          update(row.key, { progress: 1 })
        } catch (err) {
          update(row.key, { error: message(err) })
        } finally {
          saved[i].done()
        }
      }
    }
    await Promise.all([worker(), worker(), worker()])
  }

  return (
    <section style={{ paddingTop: 28 }}>
      <div
        className={`dropzone${over ? ' over' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          handle(e.dataTransfer.files)
        }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 500 }}>Add photos to {folder.id === LOOSE_ID ? 'the main page' : folder.name}</div>
          <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            Drop files here. Originals are stored at full quality on Cloudflare.
          </div>
        </div>
        <button type="button" className="btn outline" onClick={() => input.current?.click()}>Choose files</button>
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) handle(e.target.files)
            e.target.value = ''
          }}
        />
      </div>
      {rows.length > 0 && (
        <div className="uploads" aria-live="polite">
          {rows.map((r) => (
            <div className="row" key={r.key}>
              <span>{r.name}</span>
              <div className="bar"><div style={{ width: `${Math.round(r.progress * 100)}%` }} /></div>
              <span className={`state${r.error ? ' err' : ''}`} title={r.error}>
                {r.error ? 'Failed' : r.progress >= 1 ? 'Uploaded' : `${Math.round(r.progress * 100)}%`}
              </span>
            </div>
          ))}
          {rows.some((r) => r.error) && (
            <p className="error" style={{ fontSize: 13 }}>{rows.find((r) => r.error)?.error}</p>
          )}
        </div>
      )}
    </section>
  )
}

// ---------- photos ----------

function PhotosSection({ folder, onChange, refresh }: { folder: AdminFolder; onChange: (f: AdminFolder) => void; refresh: () => void }) {
  const sensors = useDndSensors()
  const [, start] = useTransition()
  const extra = folder.photos.filter((p) => p.password !== null).length

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const photos = arrayMove(
      folder.photos,
      folder.photos.findIndex((p) => p.id === active.id),
      folder.photos.findIndex((p) => p.id === over.id),
    )
    onChange({ ...folder, photos })
    start(async () => {
      await reorderPhotos(folder.id, photos.map((p) => p.id))
      refresh()
    })
  }

  return (
    <section style={{ paddingTop: 40 }}>
      {folder.password !== null && folder.photos.length > 0 && (
        <div className="note" style={{ marginBottom: 24 }}>
          <LockIcon size={18} />
          <span>
            Every photo here is already behind the folder password. To keep one photo back even from people who know the
            folder password, give it its own extra password.
          </span>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        <h2 className="eyebrow" style={{ margin: 0 }}>
          {folder.photos.length} {folder.photos.length === 1 ? 'photo' : 'photos'}
        </h2>
        <span className="muted" style={{ fontSize: 13 }}>
          {extra > 0 && `${extra} with ${folder.password !== null ? 'an extra' : 'its own'} password · `}
          Drag to reorder · captions are optional
        </span>
      </div>
      {folder.photos.length === 0 ? (
        <p className="empty">No photos yet.</p>
      ) : (
        <DndContext id={`photos-${folder.id}`} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={folder.photos.map((p) => p.id)} strategy={rectSortingStrategy}>
            <div className="admin-photos">
              {folder.photos.map((p) => (
                <PhotoCard
                  key={p.id}
                  photo={p}
                  folder={folder}
                  onChange={(np) => onChange({ ...folder, photos: folder.photos.map((x) => (x.id === np.id ? np : x)) })}
                  onRemoved={() => onChange({ ...folder, photos: folder.photos.filter((x) => x.id !== p.id) })}
                  refresh={refresh}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </section>
  )
}

function PhotoCard({
  photo,
  folder,
  onChange,
  onRemoved,
  refresh,
}: {
  photo: AdminPhoto
  folder: AdminFolder
  onChange: (p: AdminPhoto) => void
  onRemoved: () => void
  refresh: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id })
  const [caption, setCaption] = useState(photo.caption)
  const [locked, setLocked] = useState(photo.password !== null)
  const [pw, setPw] = useState(photo.password ?? '')
  const [status, setStatus] = useState<{ text: string; kind?: 'ok' | 'err' }>({ text: '' })
  const [pending, start] = useTransition()

  const folderLocked = folder.password !== null
  const loose = folder.id === LOOSE_ID
  const isCover = !loose && (folder.coverPhotoId === photo.id || (!folder.coverPhotoId && folder.photos[0]?.id === photo.id))
  const run = (fn: () => Promise<void>, ok?: string) =>
    start(async () => {
      try {
        await fn()
        setStatus({ text: ok ?? '', kind: 'ok' })
        refresh()
      } catch (err) {
        setStatus({ text: message(err), kind: 'err' })
      }
    })

  return (
    <div
      ref={setNodeRef}
      className="admin-photo"
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined, opacity: isDragging ? 0.85 : 1 }}
    >
      <div className="photo-box">
        <img src={mediaUrl(photo.id, 'thumb')} alt="" loading="lazy" />
        {(isCover || photo.password !== null) && (
          <span className="tag">{photo.password !== null ? (folderLocked ? 'Extra lock' : 'Locked') : 'Folder cover'}</span>
        )}
        <button type="button" className="handle" aria-label={`Move photo ${photo.fileName}`} {...attributes} {...listeners}>
          <GripIcon />
        </button>
      </div>

      <label className="sr-only" htmlFor={`cap-${photo.id}`}>Caption</label>
      <textarea
        id={`cap-${photo.id}`}
        className="small"
        rows={caption.length > 80 ? 3 : 1}
        placeholder="Add a caption (optional)"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        onBlur={() => {
          if (caption === photo.caption) return
          onChange({ ...photo, caption })
          run(() => updateCaption(folder.id, photo.id, caption), 'Caption saved')
        }}
      />

      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'var(--muted)' }}>
        Visible to
        <select
          className="small"
          style={{ color: 'var(--ink)', borderColor: locked ? 'var(--ink)' : undefined }}
          value={locked ? 'password' : 'inherit'}
          onChange={(e) => {
            const want = e.target.value === 'password'
            setLocked(want)
            if (want && !pw) setPw(generatePassword())
            if (!want && photo.password !== null) {
              onChange({ ...photo, password: null })
              run(() => setPhotoPassword(folder.id, photo.id, null), 'Saved')
            }
          }}
        >
          <option value="inherit">{folderLocked ? 'People with folder access' : 'Everyone'}</option>
          <option value="password">{folderLocked ? 'Extra password on top' : 'Password only'}</option>
        </select>
      </label>

      {locked && (
        <form
          style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
          onSubmit={(e) => {
            e.preventDefault()
            if (pw.trim().length < 4) return setStatus({ text: 'Use at least 4 characters.', kind: 'err' })
            onChange({ ...photo, password: pw })
            run(() => setPhotoPassword(folder.id, photo.id, pw), 'Password saved')
          }}
        >
          <label htmlFor={`ppw-${photo.id}`} style={{ fontSize: 13, color: 'var(--muted)' }}>Photo password</label>
          <div style={{ display: 'flex' }}>
            <input
              id={`ppw-${photo.id}`}
              className="small"
              style={{ borderRight: 0 }}
              value={pw}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setPw(e.target.value)}
            />
            <button className="btn" style={{ height: 38, padding: '0 12px', fontSize: 13 }} disabled={pending || pw === photo.password}>
              Save
            </button>
          </div>
          {folderLocked && <span className="muted" style={{ fontSize: 12 }}>Visitors need the folder password, then this one.</span>}
        </form>
      )}

      <div className="row">
        {!isCover && !loose && (
          <button type="button" className="link-btn" disabled={pending} onClick={() => run(() => setFolderCover(folder.id, photo.id), 'Folder cover set')}>
            Make folder cover
          </button>
        )}
        {!folderLocked && photo.password === null && (
          <button type="button" className="link-btn" disabled={pending} onClick={() => run(() => setHomeCover(folder.id, photo.id), 'Home cover set')}>
            Use as home cover
          </button>
        )}
        <button
          type="button"
          className="link-btn danger"
          disabled={pending}
          onClick={() => {
            if (!confirm('Remove this photo? This can’t be undone.')) return
            onRemoved()
            run(() => deletePhoto(folder.id, photo.id))
          }}
        >
          Remove
        </button>
      </div>
      <span className={`status ${status.kind ?? ''}`} role="status">{status.text}</span>
    </div>
  )
}
