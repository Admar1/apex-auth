import { useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../supabase'
import Icon from '../portal/icons'
import { REQUIRED, fileSize, useDocuments } from '../portal/docs'

const STEPS = ['Personal details', 'Program & intake', 'Academic history', 'Documents', 'Review and submit']

const PROGRAMMES = [
  { name: 'Bachelor of Science in Information Technology', short: 'BSc Information Technology' },
  { name: 'Bachelor of Science in Computer Science', short: 'BSc Computer Science' },
  { name: 'Diploma in Information Technology', short: 'Diploma Information Technology' },
  { name: 'Diploma in Software Development', short: 'Diploma Software Development' },
]
const INTAKES = [
  { key: 'feb', label: 'February 2027 (Semester 1)', intake: 'February 2027 Intake', semester: 'Semester 1, 2027' },
  { key: 'jul', label: 'July 2027 (Semester 2)', intake: 'July 2027 Intake', semester: 'Semester 2, 2027' },
]
const YEAR = new Date().getFullYear()

const dateText = (d) => d
  ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  : ''

function Modal({ title, icon, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3 id="modal-title"><span className="file-icon small">{icon}</span>{title}</h3>
        {children}
      </div>
    </div>
  )
}

function DocModal({ doc, existing, error, onClose, onSubmit }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const replacing = Boolean(existing)

  async function submit() {
    setBusy(true)
    const ok = await onSubmit(doc.key, file)
    setBusy(false)
    if (ok) onClose()
  }

  return (
    <Modal onClose={onClose} title={replacing ? 'Replace document' : `Upload ${doc.label}`}
      icon={<Icon name={replacing ? 'warning' : 'upload'} />}>
      <p className="soft">
        {replacing
          ? 'Replacing this document will remove your currently verified file and restart the verification review process with the admissions team.'
          : `Upload your ${doc.label} as a PDF, JPG or PNG file.`}
      </p>
      <label>{doc.label}
        {replacing && (
          <span className="current"><Icon name="application" /> {existing.name.replace(/^\d+-/, '')}
            <small>{fileSize(existing.metadata?.size)}</small></span>
        )}
        <input type="file" accept=".pdf,.jpg,.jpeg,.png" aria-label={`Choose ${doc.label}`}
          onChange={(e) => setFile(e.target.files[0] ?? null)} />
      </label>
      <p className="hint">Accepted: PDF, JPG or PNG (max 10MB)</p>
      {error && <p className="alert" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="outline" onClick={onClose}>Cancel</button>
        <button type="button" className="primary" disabled={!file || busy} onClick={submit}>
          {busy ? 'Uploading…' : replacing ? 'Continue to replace' : 'Upload'}
        </button>
      </div>
    </Modal>
  )
}

export default function Application() {
  const { userId, email } = useOutletContext()
  const navigate = useNavigate()
  const docs = useDocuments(userId)
  const [app, setApp] = useState(null)
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState(null)
  const [confirmed, setConfirmed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([
      supabase.from('applications').select('*').maybeSingle(),
      supabase.from('profiles')
        .select('first_name, last_name, id_number, date_of_birth, gender, nationality, phone, address').maybeSingle(),
    ]).then(([a, p]) => {
      const failed = a.error || p.error
      if (failed) setError(failed.message)
      else {
        setApp(a.data)
        setProfile(p.data)
        if (a.data) {
          setForm({
            emergency_contact: a.data.emergency_contact ?? '',
            programme: a.data.programme,
            intakeKey: INTAKES.find((i) => i.intake === a.data.intake)?.key ?? INTAKES[0].key,
            school: a.data.school ?? '',
            qualification: a.data.qualification ?? '',
            year_completed: a.data.year_completed ?? '',
          })
          setStep(a.data.form_step || 1)
        }
      }
      setLoaded(true)
    })
  }, [])

  if (!loaded) return <p>Loading…</p>
  if (error && !app) return <p className="alert" role="alert">Could not load your application: {error}</p>
  if (!app) return <p className="alert">No application found for this account.</p>

  if (app.status !== 'draft') {
    return (
      <>
        <h1>Application</h1>
        <div className="panel">
          <h2>Your application has been submitted</h2>
          <p className="soft">Reference <code>{app.reference}</code>. Follow its progress on your dashboard.</p>
          <Link className="primary" to="/dashboard">Go to Dashboard →</Link>
        </div>
      </>
    )
  }

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value })
  const uploaded = (key) => docs.files?.[key]?.[0]
  const allDocs = REQUIRED.every((d) => uploaded(d.key))
  const year = Number(form.year_completed)
  const valid = [
    null,
    form.emergency_contact.trim() !== '',
    Boolean(form.programme && form.intakeKey),
    form.school.trim() !== '' && form.qualification.trim() !== '' && year >= 1980 && year <= YEAR,
    allDocs,
  ]

  async function persist(nextStep) {
    const programme = PROGRAMMES.find((p) => p.name === form.programme)
    const intake = INTAKES.find((i) => i.key === form.intakeKey)
    const { error } = await supabase.from('applications').update({
      emergency_contact: form.emergency_contact.trim() || null,
      programme: form.programme,
      programme_short: programme?.short ?? form.programme,
      intake: intake.intake,
      semester: intake.semester,
      school: form.school.trim() || null,
      qualification: form.qualification.trim() || null,
      year_completed: form.year_completed === '' ? null : year,
      form_step: nextStep,
    }).eq('id', app.id)
    if (error) setError(error.message)
    return !error
  }

  async function go(next) {
    setBusy(true)
    setError('')
    if (await persist(next)) setStep(next)
    setBusy(false)
  }

  async function saveLater() {
    setBusy(true)
    setError('')
    if (await persist(step)) navigate('/dashboard')
    else setBusy(false)
  }

  async function payFee() {
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('pay_application_fee_demo')
    if (error) setError(error.message)
    else {
      const { data } = await supabase.from('applications').select('*').maybeSingle()
      if (data) setApp(data)
    }
    setBusy(false)
  }

  async function submit() {
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('submit_application')
    if (error) { setError(error.message); setBusy(false) }
    else navigate('/dashboard')
  }

  const personal = [
    ['First name', profile?.first_name], ['Last name', profile?.last_name],
    ['Email', email], ['Phone', profile?.phone],
    ['South African ID / Passport Number', profile?.id_number], ['Date of Birth', dateText(profile?.date_of_birth)],
    ['Gender', profile?.gender], ['Citizenship / Nationality', profile?.nationality],
  ]
  const intake = INTAKES.find((i) => i.key === form.intakeKey)
  const feePaid = Boolean(app.fee_paid_at)
  const lastStep = step === 5

  return (
    <>
      <h1>Application</h1>
      <p className="soft lead">{app.programme} · {app.intake}</p>

      <ol className="wsteps" aria-label="Application steps">
        {STEPS.map((name, i) => (
          <li key={name} className={i + 1 < step ? 'done' : i + 1 === step ? 'active' : ''}
            aria-current={i + 1 === step ? 'step' : undefined}>
            <span className="dot">{i + 1 < step ? '✓' : i + 1}</span>
            <b>{i + 1}. {name}</b>
          </li>
        ))}
      </ol>

      <section className="panel wizard">
        {step === 1 && (
          <>
            <h2>Personal details</h2>
            <p className="soft">These come from your account. Change them in your profile.</p>
            <div className="grid">
              {personal.map(([label, value]) => (
                <label key={label}>{label}<input readOnly value={value ?? ''} /></label>
              ))}
              <label className="wide">Physical Address<input readOnly value={profile?.address ?? ''} /></label>
              <label className="wide">Alternative / Emergency Contact
                <input value={form.emergency_contact} onChange={set('emergency_contact')}
                  placeholder="Name (+27 00 000 0000)" />
              </label>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Program and intake</h2>
            <p className="soft">Choose what you want to study and when you want to start.</p>
            <label>Program
              <select value={form.programme} onChange={set('programme')}>
                {PROGRAMMES.map((p) => <option key={p.name}>{p.name}</option>)}
              </select>
            </label>
            <label>Intake
              <select value={form.intakeKey} onChange={set('intakeKey')}>
                {INTAKES.map((i) => <option key={i.key} value={i.key}>{i.label}</option>)}
              </select>
            </label>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Academic history</h2>
            <p className="soft">Tell us about your most recent school or institution.</p>
            <label>School or institution<input value={form.school} onChange={set('school')} /></label>
            <div className="grid">
              <label>Qualification
                <input value={form.qualification} onChange={set('qualification')} placeholder="e.g. Matric Certificate" />
              </label>
              <label>Year completed
                <input type="number" min="1980" max={YEAR} value={form.year_completed} onChange={set('year_completed')} />
              </label>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h2>Documents</h2>
            <p className="soft">Upload the documents required for {form.programme}.</p>
            {!docs.files && !docs.error && <p>Loading…</p>}
            {docs.error && !modal && <p className="alert" role="alert">{docs.error}</p>}
            {docs.files && REQUIRED.map((d) => {
              const file = uploaded(d.key)
              return (
                <div className="docrow" key={d.key}>
                  <b>{d.label}</b>
                  {file ? (
                    <div className="file">
                      <span className="file-icon"><Icon name="application" /></span>
                      <div><b>{file.name.replace(/^\d+-/, '')}</b><small>{fileSize(file.metadata?.size)}</small></div>
                      <button type="button" className="link" onClick={() => docs.view(`${userId}/${d.key}/${file.name}`)}>View</button>
                      <button type="button" className="link muted-link"
                        onClick={() => { docs.setError(''); setModal({ doc: d, existing: file }) }}>Replace</button>
                    </div>
                  ) : (
                    <div className="file empty">
                      <button type="button" className="outline small"
                        onClick={() => { docs.setError(''); setModal({ doc: d }) }}>Choose File</button>
                      <span className="soft">No file chosen</span>
                    </div>
                  )}
                </div>
              )
            })}
            <Link className="text-link" to="/documents">See all your documents</Link>
          </>
        )}

        {step === 5 && (
          <>
            <h2>Review and submit</h2>
            <p className="soft">Check your details before you submit.</p>
            <dl className="review">
              <dt>Personal details</dt><dd>{[profile?.first_name, profile?.last_name].filter(Boolean).join(' ')}</dd>
              <dt>Program and intake</dt><dd>{form.programme} · {intake.intake.replace(' Intake', '')}</dd>
              <dt>Academic history</dt><dd>{form.school}</dd>
              <dt>Documents</dt><dd>{REQUIRED.filter((d) => uploaded(d.key)).length} uploaded</dd>
            </dl>
            <div className="fee">
              <div><b>Application fee</b><p className="soft">R350.00</p></div>
              {feePaid
                ? <span className="badge green">✓ Paid · Ref {app.fee_reference}</span>
                : <button type="button" className="outline" disabled={busy} onClick={payFee}>Pay application fee</button>}
            </div>
            {!feePaid && <p className="hint">Test mode: this button marks the fee as paid without taking any money.</p>}
            <label className="check">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
              I confirm that the information I have given is correct.
            </label>
          </>
        )}

        {error && <p className="alert" role="alert">{error}</p>}

        <div className="wfoot">
          {step > 1 && <button type="button" className="outline" disabled={busy} onClick={() => go(step - 1)}>Back</button>}
          <button type="button" className="text-link" disabled={busy} onClick={saveLater}>Save and continue later</button>
          <span className="stepof">Step {step} of 5</span>
          {lastStep ? (
            <button type="button" className="primary" disabled={busy || !feePaid || !confirmed} onClick={submit}>
              {busy ? 'Submitting…' : 'Submit application'}
            </button>
          ) : (
            <button type="button" className="primary" disabled={busy || !valid[step]} onClick={() => go(step + 1)}>Next</button>
          )}
        </div>
      </section>

      {modal && (
        <DocModal doc={modal.doc} existing={modal.existing} error={docs.error}
          onClose={() => setModal(null)} onSubmit={docs.upload} />
      )}
    </>
  )
}
