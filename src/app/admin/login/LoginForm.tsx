'use client'

import { useActionState } from 'react'
import { login } from '../actions'

export function LoginForm() {
  const [state, action, pending] = useActionState(login, { error: null, email: '' })
  return (
    <form action={action} className="login-form">
      <div className="form-group">
        <label htmlFor="email" className="form-label">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="form-input"
          placeholder="your@email.com"
          defaultValue={state.email}
          key={state.email}
        />
      </div>
      <div className="form-group">
        <label htmlFor="password" className="form-label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="form-input"
          placeholder="••••••••"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? 'login-error' : undefined}
        />
      </div>
      {state.error && (
        <div id="login-error" className="form-error" role="alert">
          {state.error}
        </div>
      )}
      <button type="submit" disabled={pending} className="form-submit">
        {pending ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  )
}
