'use client'

import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { sendContactMessage, type ContactResult } from '@/app/contact-actions'
import type { ContactTarget } from '@/lib/contact'

type Fields = { name: string; email: string; phone: string; subject: string; message: string }
type FieldErrors = Extract<ContactResult, { ok: false }>['fields']

/** A "Contact seller" link that opens the message form. Without scripts it's a plain mail link. */
export function ContactLink({ target, className, children }: { target: ContactTarget; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <a
        href={target.href}
        className={className}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return
          e.preventDefault()
          setOpen(true)
        }}
      >
        {children}
      </a>
      {open && createPortal(<ContactModal target={target} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

// Name and email are remembered on this device so a second message is quicker.
const SAVED = 'hg-contact'
function saved(): Pick<Fields, 'name' | 'email' | 'phone'> {
  try {
    return { name: '', email: '', phone: '', ...JSON.parse(localStorage.getItem(SAVED) ?? '{}') }
  } catch {
    return { name: '', email: '', phone: '' }
  }
}

function ContactModal({ target, onClose }: { target: ContactTarget; onClose: () => void }) {
  const uid = useId()
  const [f, setF] = useState<Fields>(() => ({ ...saved(), subject: target.subject, message: '' }))
  const [website, setWebsite] = useState('')
  const [openedAt] = useState(() => Date.now())
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTo = dialog.current?.querySelector<HTMLElement>('[data-autofocus]')
    focusTo?.focus()
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((cur) => ({ ...cur, [k]: e.target.value }))
    if (fieldErrors?.[k as keyof NonNullable<FieldErrors>]) setFieldErrors((cur) => ({ ...cur, [k]: undefined }))
  }
  const err = (k: keyof NonNullable<FieldErrors>) => fieldErrors?.[k]
  const describedBy = (k: keyof NonNullable<FieldErrors>) => (err(k) ? `${uid}-${k}-err` : undefined)
  const firstEmpty = !f.name ? 'name' : !f.email ? 'email' : 'message'

  return (
    <div className="modal-backdrop contact-backdrop">
      <div ref={dialog} className="modal contact-modal" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}>
        <div className="contact-top">
          <div>
            <span className="eyebrow muted">{sentTo ? 'Message sent' : target.eyebrow}</span>
            <h2 id={`${uid}-title`}>{target.heading}</h2>
          </div>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        {sentTo ? (
          <div className="contact-sent">
            <p>
              Thanks, {f.name.split(' ')[0] || 'your message is on its way'}. The seller has your message and will reply
              by email. A copy went to <strong>{sentTo}</strong>.
            </p>
            <button type="button" className="btn" autoFocus onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              start(async () => {
                const res = await sendContactMessage({ ...f, website, openedAt })
                if (res.ok) {
                  try {
                    localStorage.setItem(SAVED, JSON.stringify({ name: f.name, email: f.email, phone: f.phone }))
                  } catch {}
                  setSentTo(f.email.trim())
                } else {
                  setError(res.error)
                  setFieldErrors(res.fields ?? {})
                }
              })
            }}
          >
            {error && (
              <div className="contact-alert" role="alert">
                {error}
              </div>
            )}
            <div className="contact-row">
              <div className="field">
                <label htmlFor={`${uid}-name`}>Your name</label>
                <input
                  id={`${uid}-name`}
                  className="input"
                  autoComplete="name"
                  value={f.name}
                  onChange={set('name')}
                  aria-invalid={err('name') ? true : undefined}
                  aria-describedby={describedBy('name')}
                  data-autofocus={firstEmpty === 'name' ? '' : undefined}
                  required
                />
                {err('name') && <span id={`${uid}-name-err`} className="error">{err('name')}</span>}
              </div>
              <div className="field">
                <label htmlFor={`${uid}-email`}>Your email</label>
                <input
                  id={`${uid}-email`}
                  className="input"
                  type="email"
                  autoComplete="email"
                  value={f.email}
                  onChange={set('email')}
                  aria-invalid={err('email') ? true : undefined}
                  aria-describedby={describedBy('email')}
                  data-autofocus={firstEmpty === 'email' ? '' : undefined}
                  required
                />
                {err('email') && <span id={`${uid}-email-err`} className="error">{err('email')}</span>}
              </div>
            </div>
            <div className="field contact-phone">
              <label htmlFor={`${uid}-phone`}>
                Phone <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id={`${uid}-phone`}
                className="input"
                type="tel"
                autoComplete="tel"
                placeholder="For a call back"
                value={f.phone}
                onChange={set('phone')}
              />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-subject`}>Subject</label>
              <input
                id={`${uid}-subject`}
                className="input"
                value={f.subject}
                onChange={set('subject')}
                aria-invalid={err('subject') ? true : undefined}
                aria-describedby={describedBy('subject')}
                required
              />
              {err('subject') && <span id={`${uid}-subject-err`} className="error">{err('subject')}</span>}
            </div>
            <div className="field">
              <label htmlFor={`${uid}-message`}>Message</label>
              <textarea
                id={`${uid}-message`}
                className="input"
                rows={5}
                placeholder={
                  target.eyebrow === 'Ask for access'
                    ? 'Tell the seller who you are, e.g. buyer, agent, inspector.'
                    : 'Questions, an offer, or times that suit you for a showing.'
                }
                value={f.message}
                onChange={set('message')}
                aria-invalid={err('message') ? true : undefined}
                aria-describedby={describedBy('message')}
                data-autofocus={firstEmpty === 'message' ? '' : undefined}
                required
              />
              {err('message') && <span id={`${uid}-message-err`} className="error">{err('message')}</span>}
            </div>
            {/* Hidden from people; bots tend to fill it in. */}
            <div className="contact-hp" aria-hidden="true">
              <label htmlFor={`${uid}-website`}>Website</label>
              <input id={`${uid}-website`} tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="contact-foot">
              <span className="muted">The seller replies by email. A copy of your message goes to your inbox.</span>
              <button className="btn lg" disabled={pending}>
                {pending ? 'Sending…' : 'Send message'} <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
