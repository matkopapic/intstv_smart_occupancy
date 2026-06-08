import { useState } from 'react'
import type { FormEvent } from 'react'

type LoginFormProps = {
  isSubmitting: boolean
  error: string | null
  onSubmit: (username: string, password: string) => Promise<void>
}

export function LoginForm({ isSubmitting, error, onSubmit }: LoginFormProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit(username, password)
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="eyebrow">Smart Occupancy</div>
        <h1 className="login-title">Room access dashboard</h1>
        <p className="login-copy">
          Sign in to reserve rooms, inspect live room state, and control devices during your
          active reservation.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Username</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="admin"
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              autoComplete="current-password"
              required
            />
          </label>

          {error ? <p className="feedback feedback-error">{error}</p> : null}

          <button className="primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  )
}
