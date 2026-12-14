import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  async function submit(e) {
    e.preventDefault()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setMessage(error ? error.message : 'If that email has an account, a reset link is on its way.')
  }

  return (
    <section className="narrow">
      <Link className="back" to="/login">← Back to login</Link>
      <form className="card" onSubmit={submit}>
        <h1>Forgot password</h1>
        <label>Email address
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {message && <p className="alert" role="status">{message}</p>}
        <button className="button">Send reset link</button>
      </form>
    </section>
  )
}

export function ResetPassword({ session }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) setError(error.message)
    else navigate('/dashboard')
  }

  if (!session) {
    return (
      <section className="narrow">
        <div className="card">
          <h1>Link expired</h1>
          <p className="muted">Request a new password reset link.</p>
          <Link className="button" to="/forgot-password">Request link</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="narrow">
      <form className="card" onSubmit={submit}>
        <h1>Set a new password</h1>
        <label>New password
          <input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="button">Save password</button>
      </form>
    </section>
  )
}
