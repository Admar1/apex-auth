import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { supabase } from '../supabase'

const FAQS = [
  ['Application', 'When does my application close?', 'Applications for the February 2027 intake close on 15 February 2027. Your closing date is also shown on your dashboard.'],
  ['Application', 'Can I change my application after I submit it?', 'No. Once submitted, your application is locked while admissions reviews it. Check every step on the review page before you submit.'],
  ['Application', 'What does the application fee cover?', 'The R350.00 application fee is paid on the last step of the application form. Your application can only be submitted once it is paid.'],
  ['Documents', 'Which documents do I need to upload?', 'Three documents: your identity document, your National Senior Certificate (matric results) and proof of residence.'],
  ['Documents', 'Which file types can I upload?', 'PDF, JPG or PNG files, up to 10 MB each.'],
  ['Documents', 'What happens if I replace a document?', 'Replacing a document removes the file that was verified and the admissions team will verify the new one.'],
  ['Offer and payment', 'How long do I have to respond to my offer?', 'Your offer shows an expiry date on the Offer page. You can accept or decline until that date.'],
  ['Offer and payment', 'How do I secure my seat?', 'Accept your offer, then pay the R3,500.00 enrolment deposit on the Payment page. The deposit is non-refundable.'],
  ['Offer and payment', 'Is the payment on this site real?', 'Not yet. Payments in this portal are in test mode and no money is taken until a payment provider is connected.'],
  ['Account', 'I forgot my password. What do I do?', 'On the login page choose "Forgot password" and we will email you a one-time reset link. The link works once, so request a new one if it has expired.'],
]
const TOPICS = ['All', ...new Set(FAQS.map((f) => f[0]))]
const date = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Support() {
  const { userId } = useOutletContext()
  const [topic, setTopic] = useState('All')
  const [q, setQ] = useState('')
  const [form, setForm] = useState({ subject: '', message: '' })
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [requests, setRequests] = useState([])

  const load = () => supabase.from('support_requests').select('*').order('created_at', { ascending: false })
    .then(({ data }) => setRequests(data ?? []))
  useEffect(() => { load() }, [])

  const term = q.trim().toLowerCase()
  const shown = FAQS.filter(([t, a, b]) => (topic === 'All' || t === topic) &&
    (!term || a.toLowerCase().includes(term) || b.toLowerCase().includes(term)))
  const valid = form.subject.trim().length >= 3 && form.message.trim().length >= 10

  async function send(e) {
    e.preventDefault()
    setBusy(true); setError(''); setSent(false)
    const { error: err } = await supabase.from('support_requests')
      .insert({ user_id: userId, subject: form.subject.trim(), message: form.message.trim() })
    setBusy(false)
    if (err) return setError(err.message)
    setForm({ subject: '', message: '' }); setSent(true); load()
  }

  return (
    <>
      <h1>Support &amp; FAQ</h1>
      <p className="soft lead">Find quick answers, or send us a question.</p>
      <div className="columns">
        <section className="panel">
          <h2>Frequently asked questions</h2>
          <input className="search" type="search" placeholder="Search questions" aria-label="Search questions"
            value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="chips" role="group" aria-label="Topic">
            {TOPICS.map((t) => (
              <button type="button" key={t} className={`chip ${topic === t ? 'on' : ''}`} aria-pressed={topic === t}
                onClick={() => setTopic(t)}>{t}</button>
            ))}
          </div>
          {shown.length === 0 && <p className="soft">No questions match. Send us your question on the right.</p>}
          {shown.map(([, a, b]) => (
            <details className="faq" key={a}><summary>{a}</summary><p className="soft">{b}</p></details>
          ))}
        </section>
        <aside>
          <section className="panel">
            <h2>Contact admissions</h2>
            <form onSubmit={send} className="ask">
              <label>Subject
                <input value={form.subject} maxLength={120} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </label>
              <label>Your question
                <textarea rows={5} maxLength={2000} value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </label>
              <p className="hint">Subject at least 3 characters, question at least 10.</p>
              {error && <p className="alert" role="alert">{error}</p>}
              {sent && <p className="note" role="status">Thank you, your question has been sent.</p>}
              <button className="primary" type="submit" disabled={!valid || busy}>{busy ? 'Sending…' : 'Send question'}</button>
            </form>
          </section>
          {requests.length > 0 && (
            <section className="panel">
              <h2>Your questions</h2>
              {requests.map((r) => (
                <article className="message" key={r.id}>
                  <div><b>{r.subject}</b><small>{date(r.created_at)}</small></div>
                  <p className="soft">{r.message}</p>
                  <span className="tag">{r.status.toUpperCase()}</span>
                </article>
              ))}
            </section>
          )}
        </aside>
      </div>
    </>
  )
}
