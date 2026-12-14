import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, setRemember } from '../supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setRemember(remember)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    // On success the auth listener in main.jsx redirects to the dashboard.
    if (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  return (
    <section className="narrow">
      <Link className="back" to="/">← Back to portal selection</Link>
      <form className="card" onSubmit={submit}>
        <h1>Login</h1>
        <p className="muted">One sign-in for students, staff, guardians and admins.</p>
        <label>Email address
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <div className="row">
          <label className="check">
            <input type="checkbox" checked={remember} onChange={(e) => setRememberMe(e.target.checked)} />
            Remember me
          </label>
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
    </section>
  )
}
