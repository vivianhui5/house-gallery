'use client'

import { Check, Edit2, Folder, GripVertical, Image as ImageIcon, ImageIcon as NoImage, Lock, Trash2, Unlock, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { DndContext, DragOverlay, closestCenter, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { mediaUrl } from '@/lib/media'
import { useDndSensors } from '../dnd'
import type { AdminFolder, AdminPhoto } from '../types'

export const photoTitle = (p: AdminPhoto) => p.caption.split('\n')[0].trim() || p.fileName || 'Untitled photo'

export const folderCover = (f: AdminFolder) => f.photos.find((p) => p.id === f.coverPhotoId) ?? f.photos[0] ?? null

export type GridItem = { type: 'gallery'; id: string; folder: AdminFolder } | { type: 'post'; id: string; photo: AdminPhoto }

export type CardActions = {
  onOpenGallery: (f: AdminFolder) => void
  onRenameGallery: (f: AdminFolder, name: string) => Promise<void>
  onGalleryCover: (f: AdminFolder) => void
  onGalleryPassword: (f: AdminFolder) => void
  onDeleteGallery: (f: AdminFolder) => void
  onPhotoPassword: (p: AdminPhoto) => void
  onDeletePhoto: (p: AdminPhoto) => void
}

function GalleryCard({ folder, actions }: { folder: AdminFolder; actions?: CardActions }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(folder.name)
  const [saving, setSaving] = useState(false)
  const cover = folderCover(folder)
  const locked = folder.password !== null
  const count = folder.photos.length

  const save = async () => {
    const t = name.trim()
    if (!t || t === folder.name) return setEditing(false)
    setSaving(true)
    try {
      await actions?.onRenameGallery(folder, t)
      setEditing(false)
    } catch {
      // shown as a toast
    } finally {
      setSaving(false)
    }
  }
  const cancel = () => {
    setName(folder.name)
    setEditing(false)
  }
  const act = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    fn()
  }

  return (
    <div
      className={`admin-gallery-card-filebrowser${editing ? '' : ' clickable'}`}
      onClick={() => !editing && actions?.onOpenGallery(folder)}
    >
      <div className="admin-gallery-preview-wrapper">
        {cover ? (
          <div className="admin-gallery-cover-image">
            <img src={mediaUrl(cover.id, 'thumb')} alt={folder.name} loading="lazy" />
          </div>
        ) : (
          <div className="admin-gallery-preview-empty-all">
            <Folder size={32} />
          </div>
        )}
        {!editing && actions && (
          <div className="admin-gallery-card-actions-overlay">
            <button
              type="button"
              onClick={act(() => {
                setName(folder.name)
                setEditing(true)
              })}
              className="admin-gallery-card-action-button"
              title="Edit gallery name"
              aria-label={`Edit name of ${folder.name}`}
            >
              <Edit2 size={16} />
            </button>
            <button
              type="button"
              onClick={act(() => actions.onGalleryCover(folder))}
              className="admin-gallery-card-action-button"
              title="Edit cover image"
              aria-label={`Edit cover image of ${folder.name}`}
            >
              <ImageIcon size={16} />
            </button>
            <button
              type="button"
              onClick={act(() => actions.onGalleryPassword(folder))}
              className={`admin-gallery-card-action-button${locked ? ' locked' : ''}`}
              title={locked ? 'Manage password' : 'Add password protection'}
              aria-label={`${locked ? 'Manage password of' : 'Add password to'} ${folder.name}`}
            >
              {locked ? <Lock size={16} /> : <Unlock size={16} />}
            </button>
            <button
              type="button"
              onClick={act(() => actions.onDeleteGallery(folder))}
              className="admin-gallery-card-action-button delete"
              title="Delete gallery"
              aria-label={`Delete ${folder.name}`}
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>

      <div className="admin-gallery-card-content">
        {editing ? (
          <div className="admin-gallery-card-edit-mode" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="admin-gallery-card-edit-input"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void save()
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  cancel()
                }
              }}
              disabled={saving}
              aria-label="Gallery name"
            />
            <div className="admin-gallery-card-edit-actions">
              <button
                type="button"
                onClick={save}
                className="admin-gallery-card-edit-button save"
                disabled={saving || !name.trim() || name.trim() === folder.name}
                title="Save"
                aria-label="Save name"
              >
                <Check size={14} />
              </button>
              <button type="button" onClick={cancel} className="admin-gallery-card-edit-button cancel" disabled={saving} title="Cancel" aria-label="Cancel">
                <X size={14} />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="admin-gallery-card-header">
              <span className="admin-gallery-card-badge">Gallery</span>
              <h3 className="admin-gallery-card-title">{folder.name}</h3>
            </div>
            <div className="admin-gallery-card-meta">
              {count > 0 ? (
                <span className="admin-gallery-card-meta-item">
                  {count} {count === 1 ? 'photo' : 'photos'}
                </span>
              ) : (
                <span className="admin-gallery-card-meta-empty">Empty</span>
              )}
              {locked && (
                <>
                  <span className="admin-gallery-card-meta-separator">•</span>
                  <span className="admin-gallery-card-meta-item">Password protected</span>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function PhotoCard({ photo, actions }: { photo: AdminPhoto; actions?: CardActions }) {
  const router = useRouter()
  const locked = photo.password !== null
  const act = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    fn()
  }
  return (
    <div className="admin-artwork-card clickable" onClick={() => router.push(`/admin/photo/${photo.id}`)}>
      <div className="admin-artwork-image">
        {photo.thumbKey ? (
          <img src={mediaUrl(photo.id, 'thumb')} alt={photoTitle(photo)} loading="lazy" />
        ) : (
          <div className="admin-artwork-no-image">
            <NoImage size={32} />
          </div>
        )}
        {actions && (
          <div className="admin-artwork-actions-overlay">
            <button
              type="button"
              onClick={act(() => actions.onPhotoPassword(photo))}
              className={`admin-artwork-action-button${locked ? ' locked' : ''}`}
              title={locked ? 'Manage password' : 'Add password'}
              aria-label={locked ? 'Manage password' : 'Add password'}
            >
              {locked ? <Lock size={16} /> : <Unlock size={16} />}
            </button>
            <button
              type="button"
              onClick={act(() => actions.onDeletePhoto(photo))}
              className="admin-artwork-action-button delete"
              title="Delete"
              aria-label="Delete photo"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}
      </div>
      <div className="admin-artwork-info">
        <h3 className="admin-artwork-title">{photoTitle(photo)}</h3>
      </div>
    </div>
  )
}

function Card({ item, actions }: { item: GridItem; actions?: CardActions }) {
  return item.type === 'gallery' ? <GalleryCard folder={item.folder} actions={actions} /> : <PhotoCard photo={item.photo} actions={actions} />
}

function Sortable({ item, actions, disabled }: { item: GridItem; actions: CardActions; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled })
  // Keys pressed on buttons or fields inside the card belong to them, not to dragging.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) listeners?.onKeyDown?.(e)
  }
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onKeyDown={onKeyDown}
      style={{
        transform: CSS.Transform.toString(transform),
        transition: isDragging ? 'none' : transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging ? 1000 : 1,
        cursor: disabled ? undefined : isDragging ? 'grabbing' : 'grab',
      }}
      className={isDragging ? 'dragging-item' : ''}
    >
      <div className="admin-sortable-row">
        {!disabled && (
          <div className="drag-handle" aria-hidden="true">
            <GripVertical size={18} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <Card item={item} actions={actions} />
        </div>
      </div>
    </div>
  )
}

/** Galleries and photos together, drag to reorder: the atqhunter grid. */
export function UnifiedGrid({
  items,
  actions,
  canReorder,
  onReorder,
  id,
}: {
  items: GridItem[]
  actions: CardActions
  canReorder: boolean
  onReorder: (items: GridItem[]) => Promise<void>
  id: string
}) {
  const sensors = useDndSensors()
  const [local, setLocal] = useState(items)
  const [seen, setSeen] = useState(items)
  const [activeId, setActiveId] = useState<string | null>(null)
  if (seen !== items) {
    setSeen(items)
    setLocal(items)
  }

  const onDragEnd = async (e: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = e
    if (!over || active.id === over.id) return
    const next = arrayMove(
      local,
      local.findIndex((i) => i.id === active.id),
      local.findIndex((i) => i.id === over.id),
    )
    setLocal(next)
    try {
      await onReorder(next)
    } catch {
      setLocal(items)
    }
  }
  const active = activeId ? local.find((i) => i.id === activeId) : null

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
      onDragCancel={() => setActiveId(null)}
      onDragEnd={onDragEnd}
    >
      <SortableContext items={local.map((i) => i.id)} strategy={rectSortingStrategy}>
        <div className="admin-unified-grid">
          {local.map((item) => (
            <Sortable key={item.id} item={item} actions={actions} disabled={!canReorder} />
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {active ? (
          <div className="admin-drag-overlay">
            <div className="admin-sortable-row">
              <div className="drag-handle" style={{ color: '#1c1917' }}>
                <GripVertical size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Card item={active} />
              </div>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
