'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { DndContext, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripIcon, LockIcon } from '@/components/icons'
import { LOOSE_ID } from '@/lib/types'
import { createFolder, logout, reorderFolders } from './actions'
import { useDndSensors } from './dnd'
import { FolderPanel } from './FolderPanel'
import { PropertyPanel } from './PropertyPanel'
import type { AdminFolder, AdminGallery } from './types'

export function AdminApp({ initial }: { initial: AdminGallery }) {
  const router = useRouter()
  const [g, setG] = useState(initial)
  const [selected, setSelected] = useState<string>(initial.folders[0]?.id ?? 'property')
  const [newName, setNewName] = useState('')
  const [pending, start] = useTransition()
  const sensors = useDndSensors()

  // Take fresh data from the server after every save.
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setG(initial)
  }

  const folder = selected === LOOSE_ID ? g.loose : g.folders.find((f) => f.id === selected)
  const refresh = () => router.refresh()

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e
    if (!over || active.id === over.id) return
    const from = g.folders.findIndex((f) => f.id === active.id)
    const to = g.folders.findIndex((f) => f.id === over.id)
    const folders = arrayMove(g.folders, from, to)
    setG({ ...g, folders })
    start(async () => {
      await reorderFolders(folders.map((f) => f.id))
      refresh()
    })
  }

  return (
    <>
      <header className="admin-header">
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
          <span className="eyebrow">Admin</span>
          <span className="muted" style={{ fontSize: 14 }}>{g.property.street}</span>
        </div>
        <nav>
          <Link href="/" className="ul" target="_blank">
            View live gallery
          </Link>
          <form action={logout}>
            <button className="link-btn muted" style={{ textDecoration: 'none' }}>Sign out</button>
          </form>
        </nav>
      </header>

      <div className="admin-layout">
        <aside className="admin-side">
          <ul className="admin-list" style={{ marginBottom: 32 }}>
            <li>
              <button
                type="button"
                className="pick"
                aria-current={selected === 'property' ? 'true' : undefined}
                onClick={() => setSelected('property')}
                style={{ justifyContent: 'space-between' }}
              >
                Property details <span aria-hidden="true">→</span>
              </button>
            </li>
            <li>
              <button
                type="button"
                className="pick"
                aria-current={selected === LOOSE_ID ? 'true' : undefined}
                onClick={() => setSelected(LOOSE_ID)}
              >
                Main page photos
                <span style={{ marginLeft: 'auto', fontSize: 13, paddingRight: 4 }}>{g.loose.photos.length}</span>
              </button>
            </li>
          </ul>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
            <span className="eyebrow">Folders</span>
            {g.folders.length > 1 && <span className="muted" style={{ fontSize: 12 }}>Drag to reorder</span>}
          </div>
          <DndContext id="folders" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={g.folders.map((f) => f.id)} strategy={verticalListSortingStrategy}>
              <ul className="admin-list">
                {g.folders.map((f) => (
                  <FolderRow key={f.id} folder={f} selected={f.id === selected} onPick={() => setSelected(f.id)} />
                ))}
              </ul>
            </SortableContext>
          </DndContext>

          <form
            style={{ marginTop: 16, display: 'flex' }}
            onSubmit={(e) => {
              e.preventDefault()
              if (!newName.trim()) return
              start(async () => {
                const f = await createFolder(newName)
                setNewName('')
                setG((cur) => ({ ...cur, folders: [...cur.folders, { ...f, password: null, photos: [] }] }))
                setSelected(f.id)
                refresh()
              })
            }}
          >
            <label htmlFor="new-folder" className="sr-only">New folder name</label>
            <input
              id="new-folder"
              className="input"
              style={{ height: 44, fontSize: 14, borderRight: 0 }}
              placeholder="New folder name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <button className="btn outline" disabled={pending || !newName.trim()}>
              + Add
            </button>
          </form>
        </aside>

        <main className="admin-main">
          {folder ? (
            <FolderPanel
              key={folder.id}
              folder={folder}
              onChange={(f) =>
                setG((cur) =>
                  f.id === LOOSE_ID ? { ...cur, loose: f } : { ...cur, folders: cur.folders.map((x) => (x.id === f.id ? f : x)) },
                )
              }
              onDeleted={() => {
                setG((cur) => ({ ...cur, folders: cur.folders.filter((x) => x.id !== folder.id) }))
                setSelected('property')
                refresh()
              }}
              refresh={refresh}
            />
          ) : (
            <PropertyPanel property={g.property} folders={[g.loose, ...g.folders]} refresh={refresh} />
          )}
        </main>
      </div>
    </>
  )
}

function FolderRow({ folder, selected, onPick }: { folder: AdminFolder; selected: boolean; onPick: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: folder.id })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 2 : undefined, position: 'relative' }}
    >
      <button type="button" className="handle" aria-label={`Move ${folder.name}`} {...attributes} {...listeners}>
        <GripIcon />
      </button>
      <button type="button" className="pick" aria-current={selected ? 'true' : undefined} onClick={onPick}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{folder.name}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, paddingRight: 4 }}>
          {folder.password !== null && <LockIcon size={13} stroke={2} />}
          {folder.photos.length}
        </span>
      </button>
    </li>
  )
}
