'use client'

import { useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { unlockFolder, unlockPhoto } from '@/app/actions'

export function UnlockForm({
  kind,
  id,
  autoFocus,
  onUnlocked,
}: {
  kind: 'folder' | 'photo'
  id: string
  autoFocus?: boolean
  onUnlocked?: () => void
}) {
  const router = useRouter()
  const inputId = useId()
  const errId = useId()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  return (
    <form
      className="field"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const res = kind === 'folder' ? await unlockFolder(id, password) : await unlockPhoto(id, password)
          if (res.ok) {
            setError(null)
            onUnlocked?.()
            router.refresh()
          } else {
            setError(res.error)
          }
        })
      }}
    >
      <label htmlFor={inputId}>Password</label>
      <div className="pw-row">
        <input
          id={inputId}
          className="input"
          type="password"
          autoComplete="off"
          autoFocus={autoFocus}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          required
        />
        <button className="btn" disabled={pending || !password}>
          {pending ? 'Checking…' : 'Unlock'}
        </button>
      </div>
      {error && (
        <div id={errId} className="error" role="alert">
          {error}
        </div>
      )}
    </form>
  )
}
