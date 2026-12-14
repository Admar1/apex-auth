import { Link } from 'react-router-dom'

export default function Welcome() {
  return (
    <section className="welcome">
      <h1>Welcome to Apex University</h1>
      <p className="muted">Choose how you want to continue.</p>
      <div className="grid">
        <article className="card">
          <p className="eyebrow">Prospective students</p>
          <h2>Applicants</h2>
          <p className="muted">Want to study with us? Create an account and start your application.</p>
          <Link className="button" to="/register">Applicants</Link>
        </article>
        <article className="card">
          <p className="eyebrow">Students, staff and guardians</p>
          <h2>Login</h2>
          <p className="muted">Already have an account? Sign in and we will take you to your portal.</p>
          <Link className="button" to="/login">Login</Link>
        </article>
      </div>
    </section>
  )
}
