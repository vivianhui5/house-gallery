'use client'

import { useState, useTransition } from 'react'
import { mediaUrl } from '@/lib/media'
import type { Property } from '@/lib/types'
import { saveProperty } from './actions'
import type { AdminFolder } from './types'

const FIELDS: { key: keyof Property; label: string; wide?: boolean; area?: boolean; type?: string }[] = [
  { key: 'street', label: 'Street address' },
  { key: 'cityStateZip', label: 'City, state, ZIP' },
  { key: 'price', label: 'Asking price' },
  { key: 'beds', label: 'Bedrooms' },
  { key: 'baths', label: 'Bathrooms' },
  { key: 'sqft', label: 'Interior (sq ft)' },
  { key: 'description', label: 'Description', wide: true, area: true },
  { key: 'contactName', label: 'Contact name' },
  { key: 'contactEmail', label: 'Contact email', type: 'email' },
  { key: 'contactPhone', label: 'Contact phone', type: 'tel' },
  { key: 'coverCaption', label: 'Cover photo caption (optional)', wide: true },
]

export function PropertyPanel({ property, folders, refresh }: { property: Property; folders: AdminFolder[]; refresh: () => void }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, String(property[f.key] ?? '')])) as Record<string, string>,
  )
  const [status, setStatus] = useState<{ text: string; kind?: 'ok' | 'err' }>({ text: '' })
  const [pending, start] = useTransition()

  const coverFolder = folders.find((f) => f.id === property.cover?.folderId)
  const coverPhoto = coverFolder?.photos.find((p) => p.id === property.cover?.photoId)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          try {
            await saveProperty(values)
            setStatus({ text: 'Saved', kind: 'ok' })
            refresh()
          } catch {
            setStatus({ text: 'Could not save. Try again.', kind: 'err' })
          }
        })
      }}
    >
      <div style={{ paddingBottom: 24, borderBottom: '1px solid var(--line)' }}>
        <div className="muted" style={{ fontSize: 13 }}>Shown on the home page</div>
        <h1 style={{ margin: '4px 0 0', fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em' }}>Property details</h1>
      </div>

      <section className="admin-section">
        <div className="form-grid">
          {FIELDS.map((f) => (
            <div key={f.key} className="field" style={f.wide ? { gridColumn: '1 / -1' } : undefined}>
              <label htmlFor={`p-${f.key}`}>{f.label}</label>
              {f.area ? (
                <textarea
                  id={`p-${f.key}`}
                  className="input"
                  rows={5}
                  value={values[f.key]}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                />
              ) : (
                <input
                  id={`p-${f.key}`}
                  className="input"
                  type={f.type ?? 'text'}
                  value={values[f.key]}
                  onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="admin-section admin-section-grid">
        <div className="about">
          <h2 className="eyebrow" style={{ margin: 0 }}>Cover photo</h2>
          <p>Pick it from any public folder with “Use as home cover”.</p>
        </div>
        <div className="body" style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          {coverPhoto ? (
            <>
              <div className="photo-box" style={{ width: 160, aspectRatio: '3 / 2' }}>
                <img src={mediaUrl(coverPhoto.id, 'thumb')} alt="" />
              </div>
              <span style={{ fontSize: 14 }}>From {coverFolder?.name}</span>
            </>
          ) : (
            <span className="muted" style={{ fontSize: 14 }}>Not chosen: the first public photo is used.</span>
          )}
        </div>
      </section>

      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 20, marginTop: 8 }}>
        <span className={`status ${status.kind ?? ''}`} role="status">{status.text}</span>
        <button className="btn" disabled={pending}>{pending ? 'Saving…' : 'Save details'}</button>
      </div>
    </form>
  )
}
