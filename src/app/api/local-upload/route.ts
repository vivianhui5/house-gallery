import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { NextRequest } from 'next/server'
import { isAdmin } from '@/lib/session'
import { isSafeKey, localPath, usingR2 } from '@/lib/storage'

/** Local development only: stands in for R2's signed upload URLs. */
export async function PUT(req: NextRequest) {
  if (usingR2 || process.env.NODE_ENV === 'production') return new Response('Not found', { status: 404 })
  if (!(await isAdmin())) return new Response('Unauthorized', { status: 401 })
  const key = req.nextUrl.searchParams.get('key') ?? ''
  if (!isSafeKey(key) || !key.startsWith('photos/')) return new Response('Bad key', { status: 400 })
  const file = localPath(key)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(await req.arrayBuffer()))
  return new Response(null, { status: 204 })
}
