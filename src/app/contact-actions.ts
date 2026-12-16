'use server'

import { headers } from 'next/headers'
import { getGallery } from '@/lib/gallery'
import { sendEmail } from '@/lib/email'

export type ContactInput = {
  name: string
  email: string
  phone: string
  subject: string
  message: string
  /** Hidden field people never see; bots fill it in. */
  website: string
  /** When the form was opened (ms since epoch). Real people take a few seconds. */
  openedAt: number
}

export type ContactResult =
  | { ok: true }
  | { ok: false; error: string; fields?: Partial<Record<'name' | 'email' | 'subject' | 'message', string>> }

const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/

// Best effort limit per visitor: 5 messages an hour on each server instance.
const recent = new Map<string, number[]>()
function tooMany(ip: string) {
  const now = Date.now()
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000)
  if (hits.length >= 5) return true
  hits.push(now)
  recent.set(ip, hits)
  if (recent.size > 5000) recent.clear()
  return false
}

const oneLine = (s: unknown, max: number) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max)

export async function sendContactMessage(input: ContactInput): Promise<ContactResult> {
  const name = oneLine(input.name, 120)
  const email = oneLine(input.email, 200)
  const phone = oneLine(input.phone, 40)
  const subject = oneLine(input.subject, 160)
  const message = String(input.message ?? '').trim().slice(0, 5000)

  const fields: NonNullable<Extract<ContactResult, { ok: false }>['fields']> = {}
  if (!name) fields.name = 'Add your name.'
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a full email, like name@example.com.'
  if (!subject) fields.subject = 'Add a subject.'
  if (!message) fields.message = 'Add a short message.'
  if (Object.keys(fields).length) {
    const n = Object.keys(fields).length
    return { ok: false, error: n === 1 ? 'One field needs a look.' : `${n} fields need a look.`, fields }
  }

  // Quietly drop obvious bots: they get a normal-looking success.
  if (input.website || Date.now() - Number(input.openedAt) < 2500) return { ok: true }

  const ip = ((await headers()).get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  if (tooMany(ip)) return { ok: false, error: 'Too many messages from here. Please try again later.' }

  const p = (await getGallery()).property
  if (!p.contactEmail) return { ok: false, error: 'The seller hasn’t set a contact email yet.' }

  const footer = [
    `From: ${name} <${email}>`,
    ...(phone ? [`Phone: ${phone}`] : []),
    `Sent from the ${p.street || 'house'} photo site. Reply to this email to answer ${name}.`,
  ]
  const text = `${message}\n\n—\n${footer.join('\n')}`

  try {
    await sendEmail({ to: p.contactEmail, cc: email, replyTo: email, subject, text })
  } catch {
    return { ok: false, error: `Your message couldn’t be sent. Please email ${p.contactEmail} directly.` }
  }
  return { ok: true }
}
