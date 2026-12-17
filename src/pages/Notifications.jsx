import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'
import Icon from '../portal/icons'

const when = (d) => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function Notifications() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data, error: e } = await supabase.from('messages').select('*').order('created_at', { ascending: false }).limit(100)
    if (e) return setError(e.message)
    setList(data)
  }, [])
  useEffect(() => { load() }, [load])

  async function markAll() {
    const { error: e } = await supabase.rpc('mark_messages_read')
    if (e) return setError(e.message)
    window.dispatchEvent(new Event('apex-messages-changed'))
    load()
  }

  if (error) return <p className="alert" role="alert">Could not load notifications: {error}</p>
  if (!list) return <p>Loading…</p>
  const unread = list.filter((m) => !m.read_at).length

  return (
    <>
      <div className="heading">
        <h1>Notifications</h1>
        <span className="meta">
          <button type="button" className="outline" disabled={unread === 0} onClick={markAll}>Mark all as read</button>
        </span>
      </div>
      <p className="soft lead">{unread === 0 ? 'You are all caught up.' : `${unread} unread`}</p>
      <section className="panel">
        {list.length === 0 && <p className="soft">No notifications yet. Updates about your application will appear here.</p>}
        {list.map((m) => (
          <article key={m.id} className={`notice ${m.read_at ? '' : 'unread'}`}>
            <span className="task-icon"><Icon name="message" /></span>
            <div>
              <b>{m.title}</b>{!m.read_at && <span className="badge blue">New</span>}
              <p className="soft">{m.body}</p>
              <small className="soft">{when(m.created_at)}</small>
            </div>
          </article>
        ))}
      </section>
    </>
  )
}
