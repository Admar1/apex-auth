import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export default function Dashboard({ session }) {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    supabase.from('profiles').select('first_name, role').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setProfile(data))
  }, [session.user.id])

  return (
    <section className="narrow">
      <div className="card">
        <h1>Hello{profile?.first_name ? `, ${profile.first_name}` : ''}</h1>
        <p className="muted">Signed in as {session.user.email}</p>
        {profile && <p className="muted">Portal: {profile.role}</p>}
        <button className="button" onClick={() => supabase.auth.signOut()}>Log out</button>
      </div>
    </section>
  )
}
