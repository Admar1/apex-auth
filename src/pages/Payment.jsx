import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { supabase } from '../supabase'
import Icon from '../portal/icons'
import { dayText, money, stampText, useApplication } from '../portal/app'
import { receiptPdf } from '../portal/pdf'

function Receipt({ title, ref_, date, amount, onDownload }) {
  return (
    <div className="file">
      <span className="file-icon"><Icon name="payment" /></span>
      <div><b>{title}</b><small>{ref_} · {date} · {money(amount)}</small></div>
      <button type="button" className="outline small" onClick={onDownload}><Icon name="download" /> Download PDF</button>
    </div>
  )
}

export default function Payment() {
  const { userId } = useOutletContext()
  const { app, profile, error, reload } = useApplication(userId)
  const [method, setMethod] = useState('card')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  if (error) return <p className="alert" role="alert">Could not load payments: {error}</p>
  if (app === undefined) return <p>Loading…</p>
  if (!app) return <p className="alert">No application found for this account.</p>

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Applicant'
  const feeRows = () => [['Reference', app.fee_reference], ['Paid', stampText(app.fee_paid_at)], ['Amount', money(350)]]
  const depositRows = () => [['Reference', app.deposit_reference], ['Paid', stampText(app.deposit_paid_at)], ['Amount', money(app.deposit_amount)], ['Programme', app.programme]]

  async function pay() {
    setBusy(true); setProblem('')
    const { error: e } = await supabase.rpc('pay_deposit_demo')
    setBusy(false)
    if (e) return setProblem(e.message)
    reload()
  }

  const sub = `${app.programme} · ${app.semester}`
  const feeReceipt = app.fee_paid_at && (
    <Receipt title="Application fee" ref_={app.fee_reference} date={stampText(app.fee_paid_at)} amount={350}
      onDownload={() => receiptPdf({ title: 'Application fee receipt', name, app, rows: feeRows() })} />
  )

  // D: no offer yet (or declined) - payment history only.
  if (!['offer', 'enrolled'].includes(app.status) || app.offer_response === 'declined') {
    return (
      <>
        <h1>Payment</h1>
        <p className="soft lead">{sub}</p>
        <section className="panel">
          <h2>Payment history</h2>
          {feeReceipt || <p className="soft">No payments yet. Your application fee is paid when you submit your application.</p>}
        </section>
      </>
    )
  }

  // C: deposit paid.
  if (app.deposit_paid_at) {
    return (
      <>
        <span className="eyebrow">Stage 4 of 4 · Enrolment confirmation</span>
        <div className="heading"><h1>Payment successful</h1>
          <button type="button" className="outline meta" onClick={() => window.print()}><Icon name="printer" /> Print voucher</button></div>
        <p className="soft lead">{sub}</p>
        <div className="columns">
          <div>
            <section className="panel paid">
              <span className="task-icon green big"><Icon name="check" /></span>
              <div>
                <h2>Enrolment deposit received <span className="badge green">Test payment</span></h2>
                <p className="soft">Confirmed on {stampText(app.deposit_paid_at)} · Reference: <code>{app.deposit_reference}</code></p>
              </div>
              <div className="amt"><small>DEPOSIT AMOUNT</small><b>{money(app.deposit_amount)}</b><small>ZAR</small></div>
            </section>
            <section className="panel">
              <h2>Transaction breakdown</h2>
              <div className="cells">
                <div><small>STUDENT ACCOUNT REFERENCE</small><b>{app.reference}</b><span>{name}</span></div>
                <div><small>PAYMENT METHOD</small><b>Test mode</b><span>No money was taken</span></div>
                <div><small>ACADEMIC PROGRAMME</small><b>{app.programme}</b></div>
                <div><small>ALLOCATION</small><b className="blue">Seat reserved</b><span>Your place is recorded</span></div>
              </div>
              <Receipt title="Enrolment deposit receipt" ref_={app.deposit_reference} date={stampText(app.deposit_paid_at)}
                amount={app.deposit_amount} onDownload={() => receiptPdf({ title: 'Enrolment deposit receipt', name, app, rows: depositRows() })} />
              {feeReceipt}
            </section>
            <section className="panel">
              <div className="panel-head"><h2>Admissions journey completion</h2><small>100% COMPLETED</small></div>
              <div className="bar"><span style={{ width: '100%' }} /></div>
            </section>
          </div>
          <aside className="panel">
            <h2>What happens next?</h2>
            <ol className="next-list">
              <li><b>Seat reservation confirmed</b><p className="soft">Your place for {app.semester} is reserved.</p></li>
              <li><b>Document verifications</b><p className="soft">Your final National Senior Certificate must be verified before the start of term.</p></li>
              <li><b>Orientation and timetables</b><p className="soft">Details will be shared with you before the start of term.</p></li>
            </ol>
            <Link className="outline" to="/dashboard">Back to dashboard</Link>
          </aside>
        </div>
      </>
    )
  }

  // A: offer not accepted yet.
  if (app.offer_response !== 'accepted') {
    return (
      <>
        <h1>Pay enrolment deposit</h1>
        <p className="soft lead">{sub}</p>
        <section className="panel">
          <p className="soft">Accept your offer first, then you can pay your enrolment deposit to reserve your seat.</p>
          <Link className="primary" to="/offer">Go to your offer</Link>
        </section>
      </>
    )
  }

  // B: pay deposit.
  return (
    <>
      <span className="eyebrow">Admissions stage 4 of 4: Enrolment confirmation</span>
      <h1>Pay enrolment deposit</h1>
      <p className="soft lead">{sub}</p>
      <div className="columns">
        <section className="panel">
          <div className="cells">
            <div><small>ACADEMIC PROGRAM</small><b>{app.programme_short}</b></div>
            <div><small>STUDENT REFERENCE</small><b>{app.reference}</b></div>
          </div>
          <div className="cells one"><div><small>PURPOSE OF TRANSACTION</small>
            <b>Enrolment commitment deposit (secures your place for {app.semester})</b></div></div>
          <div className="fee">
            <div><span className="soft">Total non-refundable fee</span>
              <p className="big">{money(app.deposit_amount)} <small>ZAR</small></p></div>
            <span className="pill">Reserved seat pending</span>
          </div>

          <h3>Select payment method</h3>
          <div className="methods" role="radiogroup" aria-label="Payment method">
            {[['card', 'Credit / debit card', 'payment', 'Visa, Mastercard'],
              ['eft', 'Instant EFT', 'bank', 'Capitec, FNB, Standard Bank, Absa, Nedbank']].map(([key, label, icon, sub2]) => (
              <button type="button" key={key} role="radio" aria-checked={method === key}
                className={`method ${method === key ? 'on' : ''}`} onClick={() => setMethod(key)}>
                <span><Icon name={icon} /> <b>{label}</b></span><small>{sub2}</small>
              </button>
            ))}
          </div>

          <p className="note"><b>Test mode.</b> This portal does not collect card details. A certified payment provider (such as PayFast or Ozow) will handle the {method === 'card' ? 'card' : 'bank'} payment when it is connected. For now, the button below records a test payment and takes no money.</p>
          {problem && <p className="alert" role="alert">{problem}</p>}
          <div className="panel-foot">
            <button type="button" className="primary" disabled={busy} onClick={pay}>
              {busy ? 'Please wait…' : `Pay ${money(app.deposit_amount)} (test mode)`}</button>
          </div>
        </section>
        <aside>
          <section className="panel">
            <h2><Icon name="bank" /> Institutional policy</h2>
            <ul className="conds met">
              <li><Icon name="circle-check" /> Deposits are credited against your first term tuition invoice.</li>
              <li><Icon name="circle-check" /> Your offer expires on {dayText(app.offer_expires_at)}.</li>
              <li><Icon name="circle-check" /> Residence allocation opens once payment clears.</li>
            </ul>
            <p className="note">Need bursary assistance? Contact the admissions office.</p>
          </section>
        </aside>
      </div>
    </>
  )
}
