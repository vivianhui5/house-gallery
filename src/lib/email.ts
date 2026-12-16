import 'server-only'

// Sends mail through Resend (resend.com) with a plain HTTPS call, so there's no extra package.
// Locally, with no RESEND_API_KEY, messages are printed to the terminal instead of sent.

export type Email = {
  to: string
  cc?: string
  replyTo?: string
  subject: string
  text: string
}

export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY)

export async function sendEmail(mail: Email): Promise<void> {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    if (process.env.NODE_ENV === 'production') throw new Error('Email is not set up (RESEND_API_KEY is missing).')
    console.log('\n[email not sent: no RESEND_API_KEY]\n', JSON.stringify(mail, null, 2))
    return
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      // Must be an address on a domain verified in Resend, e.g. "2507 Northfield Rd <contact@atqhunter.com>".
      from: process.env.CONTACT_FROM || 'House gallery <onboarding@resend.dev>',
      to: [mail.to],
      cc: mail.cc ? [mail.cc] : undefined,
      reply_to: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
    }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    console.error('Resend error', res.status, detail.slice(0, 500))
    throw new Error('The email service refused the message.')
  }
}
