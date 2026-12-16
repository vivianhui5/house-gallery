import 'server-only'
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'

// ---------- encryption for folder / photo passwords (AES-256-GCM) ----------

function dataKey() {
  const raw = process.env.DATA_ENCRYPTION_KEY
  if (!raw || raw.length < 32) throw new Error('DATA_ENCRYPTION_KEY must be set (32+ characters).')
  return createHash('sha256').update(raw).digest()
}

export function encryptSecret(plain: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', dataKey(), iv)
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ct.toString('base64url')].join(':')
}

export function decryptSecret(enc: string) {
  const [v, iv, tag, ct] = enc.split(':')
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('Unreadable secret')
  const decipher = createDecipheriv('aes-256-gcm', dataKey(), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64url')), decipher.final()]).toString('utf8')
}

export function safeEqual(a: string, b: string) {
  // Compare hashes so differing lengths don't leak through timing.
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb) && a.length === b.length
}

/** Checks a visitor's guess against an encrypted password. */
export function matchesSecret(guess: string, enc: string | null) {
  if (!enc) return false
  try {
    return safeEqual(guess, decryptSecret(enc))
  } catch {
    return false
  }
}

// ---------- one-way hash for the admin password (scrypt) ----------

const N = 16384
export function hashPassword(password: string) {
  const salt = randomBytes(16)
  const hash = scryptSync(password, salt, 32, { N, r: 8, p: 1 })
  // Dots, not $, so .env files and shells don't treat parts of it as variables.
  return `scrypt.${N}.${salt.toString('base64url')}.${hash.toString('base64url')}`
}

export function verifyPassword(password: string, stored: string) {
  const [alg, n, salt, hash] = stored.trim().split('.')
  if (alg !== 'scrypt' || !n || !salt || !hash) return false
  const want = Buffer.from(hash, 'base64url')
  const got = scryptSync(password, Buffer.from(salt, 'base64url'), want.length, { N: Number(n), r: 8, p: 1 })
  return got.length === want.length && timingSafeEqual(got, want)
}
