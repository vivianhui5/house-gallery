'use client'

import { ChevronRight, Edit2, FolderPlus, Home, Image as ImageIcon, Upload } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { LOOSE_ID } from '@/lib/types'
import {
  createFolder,
  deleteFolder,
  deletePhoto,
  reorderHome,
  reorderPhotos,
  setFolderCover,
  setFolderPassword,
  setPhotoPassword,
  updateFolder,
} from './actions'
import type { AdminFolder, AdminGallery, AdminPhoto } from './types'
import { AdminShell, errorText, useToasts } from './ui/AdminShell'
import { photoTitle, UnifiedGrid, type CardActions, type GridItem } from './ui/cards'
import { CoverImageSelector, DeleteGalleryModal, EditGalleryModal, NewGalleryModal, PasswordDrawer, SearchBar } from './ui/modals'
import { PropertyEditor } from './ui/PropertyEditor'
import { withBase } from '@/lib/site'

type PasswordTarget = { kind: 'gallery'; folder: AdminFolder } | { kind: 'photo'; folderId: string; photo: AdminPhoto }

export function ManageClient({ data, brand }: { data: AdminGallery; brand: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const galleryId = params.get('gallery')
  const [toasts, toast] = useToasts()
  const [search, setSearch] = useState('')
  const [lastGallery, setLastGallery] = useState(galleryId)
  const [newGallery, setNewGallery] = useState(false)
  const [toDelete, setToDelete] = useState<AdminFolder | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [pwTarget, setPwTarget] = useState<PasswordTarget | null>(null)
  const [pwSaving, setPwSaving] = useState(false)
  const [coverFor, setCoverFor] = useState<AdminFolder | null>(null)
  const [editFor, setEditFor] = useState<AdminFolder | null>(null)

  // A new gallery starts with an empty search, as in atqhunter.
  if (lastGallery !== galleryId) {
    setLastGallery(galleryId)
    setSearch('')
  }

  const current = galleryId ? (data.folders.find((f) => f.id === galleryId) ?? null) : null
  const refresh = () => router.refresh()
  const folderOf = (photoId: string) => [data.loose, ...data.folders].find((f) => f.photos.some((p) => p.id === photoId))

  const items = useMemo<GridItem[]>(() => {
    const q = search.trim().toLowerCase()
    const matchPhoto = (p: AdminPhoto) => !q || p.caption.toLowerCase().includes(q) || p.fileName.toLowerCase().includes(q) || p.id.includes(q)
    if (current) return current.photos.filter(matchPhoto).map((p) => ({ type: 'post', id: p.id, photo: p }))
    // Galleries and main-page photos share one order, the same one the home page shows.
    const pos = new Map(data.homeOrder.map((id, i) => [id, i]))
    return [
      ...data.folders
        .filter((f) => !q || f.name.toLowerCase().includes(q) || f.id.includes(q))
        .map((f): GridItem => ({ type: 'gallery', id: f.id, folder: f })),
      ...data.loose.photos.filter(matchPhoto).map((p): GridItem => ({ type: 'post', id: p.id, photo: p })),
    ].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9))
  }, [data, current, search])

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn()
      toast(ok, 'success')
      refresh()
    } catch (e) {
      toast(errorText(e), 'error')
      throw e
    }
  }

  const actions: CardActions = {
    onOpenGallery: (f) => router.push(`/admin?gallery=${f.id}`),
    onEditGallery: (f) => setEditFor(f),
    onGalleryCover: (f) => setCoverFor(f),
    onGalleryPassword: (f) => setPwTarget({ kind: 'gallery', folder: f }),
    onDeleteGallery: (f) => setToDelete(f),
    onPhotoPassword: (p) => setPwTarget({ kind: 'photo', folderId: folderOf(p.id)?.id ?? LOOSE_ID, photo: p }),
    onDeletePhoto: (p) => {
      if (!confirm('Are you sure you want to delete this photo?')) return
      const f = folderOf(p.id)
      if (f) void run(() => deletePhoto(f.id, p.id), 'Photo deleted successfully').catch(() => {})
    },
  }

  const onReorder = async (next: GridItem[]) => {
    if (current) {
      await reorderPhotos(
        current.id,
        next.map((i) => i.id),
      )
    } else {
      await reorderHome(next.map((i) => i.id))
    }
    refresh()
  }

  return (
    <AdminShell brand={brand} toasts={toasts}>
      <div className="admin-page-container">
        {!current && !search && <PropertyEditor property={data.property} toast={toast} onSaved={refresh} />}

        <div className="admin-page-header">
          <div className="admin-header-search">
            <SearchBar value={search} onChange={setSearch} placeholder={current ? 'Search photos by caption...' : 'Search by name or caption...'} />
          </div>
          <div className="admin-header-actions">
            {!current && (
              <button type="button" onClick={() => setNewGallery(true)} className="admin-secondary-button">
                <FolderPlus size={18} />
                <span>New Gallery</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => router.push(current ? `/admin/new?gallery=${current.id}` : '/admin/new')}
              className="admin-primary-button"
            >
              <Upload size={18} />
              <span>Upload Photos</span>
            </button>
          </div>
        </div>

        {galleryId && (
          <nav className="admin-breadcrumbs" aria-label="Breadcrumb">
            <ol className="admin-breadcrumbs-list">
              <li className="admin-breadcrumb-item">
                <Link href="/admin" className="admin-breadcrumb-link">
                  <Home size={16} />
                  <span>Home</span>
                </Link>
              </li>
              <li className="admin-breadcrumb-item">
                <ChevronRight size={16} className="admin-breadcrumb-separator" />
                <span className="admin-breadcrumb-current">{current?.name ?? 'Gallery not found'}</span>
              </li>
            </ol>
          </nav>
        )}

        {current && (
          <GalleryTitle
            key={current.id}
            folder={current}
            onEdit={() => setEditFor(current)}
            onCover={() => setCoverFor(current)}
          />
        )}

        {items.length > 0 ? (
          <UnifiedGrid id={current ? `grid-${current.id}` : 'grid-home'} items={items} actions={actions} canReorder={!search} onReorder={onReorder} />
        ) : (
          <div className="admin-empty-state">
            <p>
              {search
                ? `No items found matching "${search}"`
                : galleryId && !current
                  ? 'This gallery no longer exists.'
                  : current
                    ? 'This gallery is empty. Click Upload Photos to add some.'
                    : 'No galleries or photos yet. Create a gallery or upload photos to start.'}
            </p>
          </div>
        )}
        {!current && !search && data.loose.photos.length > 0 && (
          <p className="admin-form-help-text" style={{ marginTop: '1.5rem' }}>
            The home page shows these galleries and photos in this same order. Drag cards to change it.
          </p>
        )}
      </div>

      <NewGalleryModal
        open={newGallery}
        onClose={() => setNewGallery(false)}
        onCreate={async (name, password, description) => {
          if (data.folders.some((f) => f.name.toLowerCase() === name.toLowerCase())) {
            toast('A gallery with this name already exists', 'error')
            return
          }
          await run(() => createFolder(name, password, description), 'Gallery created!').catch(() => {})
          setNewGallery(false)
        }}
      />

      {toDelete && (
        <DeleteGalleryModal
          name={toDelete.name}
          photoCount={toDelete.photos.length}
          deleting={deleting}
          onClose={() => setToDelete(null)}
          onConfirm={async () => {
            setDeleting(true)
            try {
              await run(() => deleteFolder(toDelete.id), 'Gallery deleted')
              setToDelete(null)
              if (current?.id === toDelete.id) router.push('/admin')
            } catch {
              // shown as a toast
            } finally {
              setDeleting(false)
            }
          }}
        />
      )}

      {pwTarget && (
        <PasswordDrawer
          title={pwTarget.kind === 'gallery' ? pwTarget.folder.name : photoTitle(pwTarget.photo)}
          current={pwTarget.kind === 'gallery' ? pwTarget.folder.password : pwTarget.photo.password}
          saving={pwSaving}
          onCancel={() => setPwTarget(null)}
          onSave={async (pw) => {
            setPwSaving(true)
            try {
              await run(
                () =>
                  pwTarget.kind === 'gallery'
                    ? setFolderPassword(pwTarget.folder.id, pw)
                    : setPhotoPassword(pwTarget.folderId, pwTarget.photo.id, pw),
                pw ? 'Password set successfully' : 'Password removed successfully',
              )
              setPwTarget(null)
            } catch {
              // shown as a toast
            } finally {
              setPwSaving(false)
            }
          }}
        />
      )}

      {editFor && (
        <EditGalleryModal
          key={editFor.id}
          name={editFor.name}
          description={editFor.description}
          onClose={() => setEditFor(null)}
          onSave={async (name, description) => {
            if (data.folders.some((f) => f.id !== editFor.id && f.name.toLowerCase() === name.toLowerCase())) {
              toast('A gallery with this name already exists', 'error')
              throw new Error('duplicate name')
            }
            await run(() => updateFolder(editFor.id, name, description), 'Gallery updated!')
            setEditFor(null)
          }}
        />
      )}

      {coverFor && (
        <CoverImageSelector
          photos={coverFor.photos}
          current={coverFor.coverPhotoId}
          onClose={() => setCoverFor(null)}
          onSave={async (photoId) => {
            await run(() => setFolderCover(coverFor.id, photoId), 'Cover image updated!').catch(() => {})
            setCoverFor(null)
          }}
        />
      )}
    </AdminShell>
  )
}

function GalleryTitle({ folder, onEdit, onCover }: { folder: AdminFolder; onEdit: () => void; onCover: () => void }) {
  return (
    <div className="admin-gallery-title-block">
      <div className="admin-editable-title">
        <h2 className="admin-gallery-view-title">{folder.name}</h2>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" onClick={onCover} className="admin-editable-edit-button" title="Edit cover image" aria-label="Edit cover image">
            <ImageIcon size={18} />
          </button>
          <button type="button" onClick={onEdit} className="admin-editable-edit-button" title="Edit name and description" aria-label="Edit name and description">
            <Edit2 size={18} />
          </button>
        </div>
      </div>
      {folder.description ? (
        <p className="admin-gallery-view-description">{folder.description}</p>
      ) : (
        <button type="button" onClick={onEdit} className="admin-add-description">
          + Add a description
        </button>
      )}
      <div className="admin-gallery-address">
        Public page:{' '}
        <a href={withBase(`/${folder.slug}`)} target="_blank" rel="noopener noreferrer">
          /{folder.slug}
        </a>
        {folder.password !== null && ' · password protected'}
      </div>
    </div>
  )
}
