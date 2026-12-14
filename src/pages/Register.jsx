import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'

const FIELDS = [
  { name: 'first_name', label: 'First name', autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', autoComplete: 'family-name' },
  { name: 'id_number', label: 'SA ID / Passport number' },
  { name: 'date_of_birth', label: 'Date of birth', type: 'date' },
  { name: 'gender', label: 'Gender', options: ['Female', 'Male', 'Other', 'Prefer not to say'] },
  { name: 'nationality', label: 'Citizenship / Nationality' },
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
  { name: 'address', label: 'Physical address', autoComplete: 'street-address', wide: true },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8 },
  { name: 'confirm', label: 'Confirm password', type: 'password', autoComplete: 'new-password', minLength: 8 },
]

const empty = Object.fromEntries(FIELDS.map((f) => [f.name, '']))

export default function Register() {
  const [form, setForm] = useState(empty)
  const [consent, setConsent] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const complete = consent && FIELDS.every((f) => form[f.name].trim())
  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) return setError('Passwords do not match.')
    setBusy(true)
    const { email, password, confirm, ...details } = form
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { ...details, consent, marketing },
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })
    setBusy(false)
    if (error) {
      setError(
        error.message.includes('Database error')
          ? 'We could not create this account. Check your details or contact admissions.'
          : error.message,
      )
    } else setSent(true)
  }

  if (sent) {
    return (
      <section className="narrow">
        <div className="card">
          <h1>Check your email</h1>
          <p className="muted">We sent a confirmation link to {form.email}. Open it to activate your account.</p>
          <Link className="button" to="/login">Back to login</Link>
        </div>
      </section>
    )
  }

  return (
    <section className="medium">
      <Link className="back" to="/">← Back to portal selection</Link>
      <form className="card" onSubmit={submit}>
        <h1>Create your applicant account</h1>
        <p className="muted">Register to start your application for Apex University.</p>
        <div className="grid">
          {FIELDS.map(({ name, label, options, wide, type = 'text', ...rest }) => (
            <label key={name} className={wide ? 'wide' : undefined}>
              {label}
              {options ? (
                <select required value={form[name]} onChange={set(name)}>
                  <option value="">Select…</option>
                  {options.map((o) => <option key={o}>{o}</option>)}
                </select>
              ) : (
                <input type={type} required value={form[name]} onChange={set(name)} {...rest} />
              )}
            </label>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I agree to Apex University processing my personal data for my application. <b className="req">*</b></span>
        </label>
        <label className="check">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>I would like to receive news and updates about studying here. (Optional)</span>
        </label>
        {error && <p className="alert" role="alert">{error}</p>}
        <button className="button" disabled={!complete || busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="center muted">Already have an account? <Link to="/login">Login</Link></p>
      </form>
    </section>
  )
}
