import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { supabase } from '../supabase'
import Icon from '../portal/icons'
import Modal from '../portal/Modal'
import { useDocuments } from '../portal/docs'
import { dayText, isExpired, useApplication } from '../portal/app'
import { offerLetterPdf } from '../portal/pdf'

export default function Offer() {
  const { userId } = useOutletContext()
  const navigate = useNavigate()
  const { app, profile, error, reload } = useApplication(userId)
  const { files } = useDocuments(userId)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  if (error) return <p className="alert" role="alert">Could not load your offer: {error}</p>
  if (app === undefined) return <p>Loading…</p>

  const hasOffer = app && ['offer', 'enrolled'].includes(app.status)
  if (!hasOffer) {
    return (
      <>
        <h1>Your offer</h1>
        <section className="panel">
          <p className="soft">You do not have an offer yet. We will notify you here as soon as a decision is made on your application.</p>
          <Link className="primary" to="/dashboard">Back to dashboard</Link>
        </section>
      </>
    )
  }

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Applicant'
  const expired = isExpired(app.offer_expires_at)
  const pending = app.status === 'offer' && app.offer_response === 'pending'
  const transcriptDone = Boolean(files?.transcript)
  const depositDone = Boolean(app.deposit_paid_at)
  const statusText = app.offer_response === 'declined' ? 'Offer declined'
    : app.offer_response === 'accepted' ? 'Offer accepted' : app.offer_type

  async function respond(accept) {
    setBusy(true); setProblem('')
    const { error: e } = await supabase.rpc('respond_to_offer', { p_accept: accept })
    setBusy(false)
    if (e) { setProblem(e.message); setConfirming(false); return }
    if (accept) navigate('/payment')
    else { setConfirming(false); reload() }
  }

  return (
    <>
      <h1>Your offer</h1>
      <p className="soft lead">{app.programme} · {app.semester}</p>

      <section className="panel offer">
        <h2>Offer of admission</h2>
        <p className="soft">You have received an offer to study {app.programme} at Apex University.</p>
        <dl className="review">
          <dt>Program</dt><dd>{app.programme}</dd>
          <dt>Intake</dt><dd>{app.semester}</dd>
          <dt>Status</dt><dd>{statusText}</dd>
          <dt>Expiry date</dt><dd>{dayText(app.offer_expires_at)}{expired && pending ? ' (expired)' : ''}</dd>
        </dl>

        <button type="button" className="outline dl" onClick={() =>
          offerLetterPdf({ name, app, expires: dayText(app.offer_expires_at) })}>
          <Icon name="download" /> Download offer letter (PDF)
        </button>

        <h3>Conditions to meet before enrollment:</h3>
        <ul className="conds">
          <li className={transcriptDone ? 'met' : ''}><Icon name="circle-check" />
            Submit certified matric statement of results{transcriptDone ? '' : ' (not uploaded yet)'}</li>
          <li className={depositDone ? 'met' : ''}><Icon name="circle-check" />
            Pay enrolment deposit (R3,500){depositDone ? '' : ' (not paid yet)'}</li>
        </ul>

        {problem && <p className="alert" role="alert">{problem}</p>}
        {pending && expired && <p className="alert">This offer has expired. Please contact admissions.</p>}

        <div className="panel-foot offer-foot">
          <Link className="text-link back" to="/dashboard"><Icon name="arrow-left" /> Back</Link>
          {pending && (
            <span className="btns">
              <button type="button" className="outline" disabled={busy || expired} onClick={() => setConfirming(true)}>Decline offer</button>
              <button type="button" className="primary" disabled={busy || expired} onClick={() => respond(true)}>
                {busy ? 'Please wait…' : 'Accept offer'}</button>
            </span>
          )}
          {app.status === 'offer' && app.offer_response === 'accepted' && (
            <Link className="primary" to="/payment">Pay enrolment deposit</Link>
          )}
          {app.status === 'enrolled' && <span className="badge green">You are enrolled</span>}
          {app.offer_response === 'declined' && <span className="badge blue">You declined this offer</span>}
        </div>
      </section>

      {confirming && (
        <Modal title="Decline this offer?" icon={<Icon name="warning" />} onClose={() => setConfirming(false)}>
          <p className="soft">If you decline, your place will be released and this cannot be undone from the portal.</p>
          <div className="modal-actions">
            <button type="button" className="outline" onClick={() => setConfirming(false)}>Keep offer</button>
            <button type="button" className="primary" disabled={busy} onClick={() => respond(false)}>
              {busy ? 'Please wait…' : 'Yes, decline'}</button>
          </div>
        </Modal>
      )}
    </>
  )
}
