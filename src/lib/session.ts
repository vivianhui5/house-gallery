import 'server-only'
import { createHmac } from 'node:crypto'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { safeEqual, verifyPassword } from './crypto'
import { BASE_PATH } from './site'

const ADMIN_COOKIE = 'hg_admin'
const UNLOCK_COOKIE = 'hg_unlock'
const ADMIN_MAX_AGE = 60 * 60 * 24 * 14 // 14 days
const UNLOCK_MAX_AGE = 60 * 60 * 24 * 30 // 30 days

const secure = process.env.NODE_ENV === 'production'

function secret() {
  const s = process.env.SESSION_SECRET
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (32+ characters).')
  return s
}

function sign(payload: string) {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

function seal(data: unknown) {
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

function unseal<T>(token: string | undefined): T | null {
  if (!token) return null
  const [payload, sig] = token.split('.')
  if (!payload || !sig || !safeEqual(sig, sign(payload))) return null
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()) as T
  } catch {
    return null
  }
}

// ---------- admin ----------

export function checkCredentials(email: string, password: string) {
  const wantEmail = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  const hash = process.env.ADMIN_PASSWORD_HASH ?? ''
  if (!wantEmail || !hash) return false
  const emailOk = safeEqual(email.trim().toLowerCase(), wantEmail)
  const passwordOk = verifyPassword(password, hash) // always run, so timing doesn't reveal the email
  return emailOk && passwordOk
}

export async function startSession() {
  ;(await cookies()).set(ADMIN_COOKIE, seal({ exp: Date.now() + ADMIN_MAX_AGE * 1000 }), {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: BASE_PATH, // only this site's pages, not the rest of atqhunter.com
    maxAge: ADMIN_MAX_AGE,
  })
}

export async function endSession() {
  ;(await cookies()).delete({ name: ADMIN_COOKIE, path: BASE_PATH })
}

export async function isAdmin() {
  await io() // reads the clock: request time only
  const data = unseal<{ exp: number }>((await cookies()).get(ADMIN_COOKIE)?.value)
  return Boolean(data && typeof data.exp === 'number' && data.exp > Date.now())
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login')
}

// ---------- visitor unlocks ----------

/** id of folder or photo → the password version it was unlocked with. */
export type Unlocks = { f: Record<string, string>; p: Record<string, string>; exp: number }

export async function getUnlocks(): Promise<Unlocks> {
  await io()
  const data = unseal<Unlocks>((await cookies()).get(UNLOCK_COOKIE)?.value)
  if (!data || data.exp < Date.now()) return { f: {}, p: {}, exp: 0 }
  return { f: data.f ?? {}, p: data.p ?? {}, exp: data.exp }
}

export async function saveUnlocks(u: Unlocks) {
  const exp = Date.now() + UNLOCK_MAX_AGE * 1000
  ;(await cookies()).set(UNLOCK_COOKIE, seal({ ...u, exp }), {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: BASE_PATH, // only this site's pages, not the rest of atqhunter.com
    maxAge: UNLOCK_MAX_AGE,
  })
}
