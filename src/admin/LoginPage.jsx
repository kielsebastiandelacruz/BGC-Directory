import { useState } from 'react'
import { Navigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/helpers'
import { useAdminSession } from './useAdminSession'
import { SITE } from '../lib/site'
import './admin.css'

function LoginPage() {
  const { status } = useAdminSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Already logged in: AdminLayout decides what this person can see
  if (status !== 'loading' && status !== 'signedOut') {
    return <Navigate to="/admin" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setBusy(false)
    if (loginError) {
      setError(
        loginError.code === 'invalid_credentials'
          ? 'Wrong email or password.'
          : friendlyError(loginError),
      )
    }
  }

  return (
    <main className="admin login">
      <form className="card form" onSubmit={handleSubmit}>
        <img src={SITE.logo} alt="" width="56" height="56" />
        <h1>Admin login</h1>
        <label className="field">
          Email
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </main>
  )
}

export default LoginPage
