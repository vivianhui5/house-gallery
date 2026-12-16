'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { login } from '../actions'

export function LoginForm({ street }: { street: string }) {
  const [state, action, pending] = useActionState(login, { error: null, email: '' })
  const error = state.error
  return (
    <form action={action}>
      <div>
        <div className="eyebrow muted">{street}</div>
        <h1>Admin sign in</h1>
      </div>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" className="input" required defaultValue={state.email} key={state.email} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="input"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'login-error' : undefined}
        />
        {error && (
          <div id="login-error" className="error" role="alert">
            {error}
          </div>
        )}
      </div>
      <button className="btn lg block" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
        <span aria-hidden="true">→</span>
      </button>
      <Link href="/" className="muted" style={{ fontSize: 14 }}>
        ← Back to the gallery
      </Link>
    </form>
  )
}
