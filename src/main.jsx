import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { supabase, isConfigured } from './supabase'
import Welcome from './pages/Welcome'
import Login from './pages/Login'
import Register from './pages/Register'
import { ForgotPassword, ResetPassword } from './pages/Password'
import Dashboard from './pages/Dashboard'
import './styles.css'

function App() {
  const [session, setSession] = useState(undefined) // undefined = still loading

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="loading">Loading…</p>

  const guestOnly = (page) => (session ? <Navigate to="/dashboard" replace /> : page)

  return (
    <main>
      {!isConfigured && (
        <p className="alert">Supabase is not connected yet. Add your keys to .env.local and restart.</p>
      )}
      <Routes>
        <Route path="/" element={guestOnly(<Welcome />)} />
        <Route path="/login" element={guestOnly(<Login />)} />
        <Route path="/register" element={guestOnly(<Register />)} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword session={session} />} />
        <Route
          path="/dashboard"
          element={session ? <Dashboard session={session} /> : <Navigate to="/login" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer>© {new Date().getFullYear()} Apex University. All rights reserved.</footer>
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
