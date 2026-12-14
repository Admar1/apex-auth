import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import Icon from '../portal/icons'

const STAGES = [
  ['draft', 'Draft'],
  ['submitted', 'Submitted'],
  ['under_review', 'Under review'],
  ['offer', 'Offer'],
  ['enrolled', 'Enrolled'],
]

const VIEWS = {
  draft: {
    status: 'Draft — Incomplete', note: 'In progress', title: 'To do',
    text: 'Complete these tasks to submit your application for review',
  },
  submitted: {
    status: 'Submitted — Under Review', note: 'Completed', title: 'Submission & Verification Progress',
    text: 'Your application is lodged and going through central admissions pre-screening.',
  },
  under_review: {
    status: 'Under Review', note: 'In progress (Est. 5-7 days)', title: 'Review progress',
    text: 'Your application passed pre-screening and is being evaluated by the Faculty of Science.',
  },
  offer: {
    status: 'Offer', note: 'Action required', title: 'To do',
    text: 'Complete these tasks to finalise your admission and enrolment',
  },
  enrolled: {
    status: 'Enrolled', note: 'Completed', title: 'You are enrolled',
    text: 'Welcome to Apex University. The Student Portal is coming soon.',
  },
}

const DRAFT_ITEMS = [{
  id: 'form', icon: 'application', tone: 'blue', title: 'Complete application form',
  body: 'Continue filling in your application details',
  action_label: 'Continue application →', action_path: '/application',
}]

const date = (value) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    // Row Level Security returns only the signed-in user's rows.
    Promise.all([
      supabase.from('applications').select('*').maybeSingle(),
      supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(4),
      supabase.from('application_items').select('*').order('id'),
    ]).then((results) => {
      const failed = results.find((r) => r.error)
      if (failed) return setError(failed.error.message)
      const [app, messages, items] = results
      setData({ app: app.data, messages: messages.data, items: items.data })
    })
  }, [])

  if (error) return <p className="alert" role="alert">Could not load your application: {error}</p>
  if (!data) return <p>Loading…</p>
  const { app, messages } = data
  if (!app) return <p className="alert">No application found for this account.</p>

  const current = STAGES.findIndex(([key]) => key === app.status)
  const label = STAGES[current][1]
  const view = VIEWS[app.status]
  const items = app.status === 'draft' ? DRAFT_ITEMS : data.items

  const step = (i) => {
    if (i < current) return ['done', 'Completed']
    if (i === current) return ['active', view.note]
    if (i === current + 1 && current > 0) return ['next', app.status === 'submitted' ? 'In progress' : 'Up next']
    return ['', 'Pending']
  }

  return (
    <>
      <div className="heading">
        <h1>Your application</h1>
        <span className="status">● Status: {view.status}</span>
        <span className="meta">
          <code>APP-REF: {app.reference}</code>
          <span>
            {app.submitted_at ? `Submitted: ${date(app.submitted_at)}` : `Closing date: ${date(app.closing_date)}`}
          </span>
        </span>
      </div>
      <p className="soft lead">{app.programme} · {app.intake}</p>

      <section className="panel">
        <div className="panel-head">
          <h2>Application status</h2>
          <small>STEP {current + 1} OF {STAGES.length}</small>
        </div>
        <ol className="stepper">
          {STAGES.map(([key, name], i) => {
            const [className, note] = step(i)
            return (
              <li key={key} className={className} aria-current={i === current ? 'step' : undefined}>
                <span className="dot">{i < current ? '✓' : i + 1}</span>
                <b>{name}</b>
                <small>{note}</small>
              </li>
            )
          })}
        </ol>
      </section>

      <div className="columns">
        <section className="panel">
          <div className="panel-head divided">
            <div>
              <h2>{view.title}</h2>
              <p className="soft">{view.text}</p>
            </div>
            <span className="pill">Stage {current + 1} of {STAGES.length} active</span>
          </div>
          {items.map((item) => (
            <div className="task" key={item.id}>
              <span className={`task-icon ${item.tone}`}><Icon name={item.icon} /></span>
              <div>
                <b>{item.title}</b>
                {item.badge && <span className={`badge ${item.tone}`}>{item.badge}</span>}
                <p className="soft">{item.body}</p>
              </div>
              {item.action_path && <Link className="primary" to={item.action_path}>{item.action_label}</Link>}
            </div>
          ))}
        </section>

        <aside>
          <section className="panel">
            <div className="panel-head divided"><h2><Icon name="message" /> Messages</h2></div>
            {messages.length === 0 && <p className="soft">No messages yet.</p>}
            {messages.map((m) => (
              <article className="message" key={m.id}>
                <div><b>{m.title}</b><small>{date(m.created_at)}</small></div>
                <p className="soft">{m.body}</p>
              </article>
            ))}
          </section>
          <section className="panel">
            <div className="panel-head divided">
              <h2>Your application</h2>
              <span className="tag">{label.toUpperCase()}</span>
            </div>
            <dl>
              <dt>Reference</dt><dd><code>{app.reference}</code></dd>
              <dt>Program</dt><dd>{app.programme_short}</dd>
              <dt>Intake</dt><dd>{app.semester}</dd>
            </dl>
          </section>
        </aside>
      </div>
    </>
  )
}
