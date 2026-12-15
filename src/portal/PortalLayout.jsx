import { NavLink, Outlet } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import Icon from './icons'
import './portal.css'

const LINKS = [
  ['/dashboard', 'dashboard', 'Dashboard'],
  ['/application', 'application', 'Application'],
  ['/documents', 'documents', 'Documents'],
  ['/offer', 'offer', 'Offer'],
  ['/payment', 'payment', 'Payment'],
]

export default function PortalLayout({ session }) {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    supabase.from('profiles').select('first_name, last_name').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setProfile(data))
  }, [session.user.id])

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || session.user.email
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

  return (
    <div className="portal">
      <header className="topbar">
        <div className="brand">
          <span className="logo">L</span>
          <strong>Apex University</strong>
          <span className="pill">Applicant Portal</span>
        </div>
        <div className="actions">
          <button className="ghost" type="button"><Icon name="bell" /> <span>Notifications</span></button>
          <details className="user">
            <summary className="ghost"><span className="avatar">{initials}</span><span>{name}</span> ▾</summary>
            <button type="button" onClick={() => supabase.auth.signOut()}>Log out</button>
          </details>
        </div>
      </header>
      <nav className="sidebar">
        {LINKS.map(([to, icon, label]) => (
          <NavLink key={to} to={to}><Icon name={icon} /> {label}</NavLink>
        ))}
        <NavLink to="/support" className="support"><Icon name="help" /> Support &amp; FAQ</NavLink>
      </nav>
      <div className="content"><Outlet context={{ userId: session.user.id, email: session.user.email }} /></div>
    </div>
  )
}
