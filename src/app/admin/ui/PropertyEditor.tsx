'use client'

import { Edit2, Loader2, Save, X } from 'lucide-react'
import { useState } from 'react'
import type { Property } from '@/lib/types'
import { saveProperty } from '../actions'
import { errorText, type ToastKind } from './AdminShell'

const FIELDS: { key: keyof Property; label: string; wide?: boolean; area?: boolean; type?: string }[] = [
  { key: 'street', label: 'Street address' },
  { key: 'cityStateZip', label: 'City, state, ZIP' },
  { key: 'price', label: 'Asking price' },
  { key: 'beds', label: 'Bedrooms' },
  { key: 'baths', label: 'Bathrooms' },
  { key: 'sqft', label: 'Interior (sq ft)' },
  { key: 'description', label: 'Description', wide: true, area: true },
  { key: 'contactName', label: 'Contact name' },
  { key: 'contactEmail', label: 'Contact email (messages go here)', type: 'email' },
  { key: 'contactPhone', label: 'Contact phone', type: 'tel' },
  { key: 'coverCaption', label: 'Cover photo caption (optional)', wide: true },
]

const read = (p: Property) => Object.fromEntries(FIELDS.map((f) => [f.key, String(p[f.key] ?? '')])) as Record<string, string>

/** The house's details, shown on the main page: the atqhunter "Landing Page Welcome Text" card. */
export function PropertyEditor({ property, toast, onSaved }: { property: Property; toast: (m: string, t?: ToastKind) => void; onSaved: () => void }) {
  const [editing, setEditing] = useState(false)
  const [values, setValues] = useState(() => read(property))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  return (
    <div className="admin-artwork-card admin-property-card">
      <div className="admin-property-head">
        <h3 className="admin-form-label" style={{ margin: 0, fontSize: '0.875rem' }}>
          Property Details (main page)
        </h3>
        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setValues(read(property))
              setEditing(true)
            }}
            className="admin-secondary-button admin-small-button"
          >
            <Edit2 size={14} />
            <span>Edit</span>
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" onClick={() => setEditing(false)} className="admin-secondary-button admin-small-button" disabled={saving}>
              <X size={14} />
              <span>Cancel</span>
            </button>
            <button
              type="button"
              disabled={saving}
              className="admin-primary-button admin-small-button"
              onClick={async () => {
                setSaving(true)
                setError('')
                try {
                  await saveProperty(values)
                  setEditing(false)
                  toast('Property details saved')
                  onSaved()
                } catch (e) {
                  setError(errorText(e))
                } finally {
                  setSaving(false)
                }
              }}
            >
              {saving ? <Loader2 size={14} className="admin-spinner" /> : <Save size={14} />}
              <span>Save</span>
            </button>
          </div>
        )}
      </div>

      <div style={{ padding: '1.5rem' }}>
        {error && <div className="admin-error-box" role="alert">{error}</div>}
        {editing ? (
          <div className="admin-property-grid">
            {FIELDS.map((f) => (
              <div key={f.key} className="admin-form-group" style={f.wide ? { gridColumn: '1 / -1', marginBottom: 0 } : { marginBottom: 0 }}>
                <label htmlFor={`p-${f.key}`} className="admin-form-label">{f.label}</label>
                {f.area ? (
                  <textarea
                    id={`p-${f.key}`}
                    className="admin-form-textarea"
                    rows={5}
                    value={values[f.key]}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  />
                ) : (
                  <input
                    id={`p-${f.key}`}
                    className="admin-form-input"
                    type={f.type ?? 'text'}
                    value={values[f.key]}
                    onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="admin-property-summary">
            <p className="ps-street">
              {property.street || 'No address set'}
              {property.cityStateZip && <span>, {property.cityStateZip}</span>}
            </p>
            <p className="ps-facts">
              {[property.price, property.beds && `${property.beds} bd`, property.baths && `${property.baths} ba`, property.sqft && `${property.sqft} sq ft`]
                .filter(Boolean)
                .join(' · ') || 'No price or size set'}
            </p>
            <p className="ps-desc">{property.description || <i>No description yet.</i>}</p>
            <p className="ps-facts">Messages from “Contact seller” go to {property.contactEmail || <i>no email set</i>}</p>
          </div>
        )}
      </div>
    </div>
  )
}
