import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { supabase, isConfigured } from './supabase'
import Welcome from './pages/Welcome'
import Login from './pages/Login'
import Register from './pages/Register'
import { ForgotPassword, ResetPassword } from './pages/Password'
import Dashboard from './pages/Dashboard'
import PortalLayout from './portal/PortalLayout'
import Documents from './pages/Documents'
import Application from './pages/Application'
import Offer from './pages/Offer'
import Payment from './pages/Payment'
import Support from './pages/Support'
import Notifications from './pages/Notifications'
import './styles.css'

const PORTAL_PATHS = ['/dashboard', '/application', '/documents', '/offer', '/payment', '/support', '/notifications']

function App() {
  const { pathname } = useLocation()
  const [session, setSession] = useState(undefined) // undefined = still loading

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="loading">Loading…</p>

  const guestOnly = (page) => (session ? <Navigate to="/dashboard" replace /> : page)

  const portal = session ? <PortalLayout session={session} /> : <Navigate to="/login" replace />
  const inPortal = PORTAL_PATHS.includes(pathname)

  if (inPortal) {
    return (
      <Routes>
        <Route element={portal}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/application" element={<Application />} />
          <Route path="/documents" element={<Documents />} />
          <Route path="/offer" element={<Offer />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/support" element={<Support />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>
      </Routes>
    )
  }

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
