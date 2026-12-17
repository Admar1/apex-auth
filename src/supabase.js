import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isConfigured = Boolean(url && key && !url.includes('YOUR-PROJECT'))

// "Remember me": localStorage survives closing the browser, sessionStorage does not.
const REMEMBER = 'apex-remember'
export const setRemember = (on) => localStorage.setItem(REMEMBER, on ? '1' : '0')
const store = () => (localStorage.getItem(REMEMBER) === '0' ? sessionStorage : localStorage)
const storage = {
  getItem: (k) => localStorage.getItem(k) ?? sessionStorage.getItem(k),
  setItem: (k, v) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
    store().setItem(k, v)
  },
  removeItem: (k) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  },
}

export const supabase = createClient(
  isConfigured ? url : 'http://localhost:54321',
  isConfigured ? key : 'not-configured',
  { auth: { storage } },
)
