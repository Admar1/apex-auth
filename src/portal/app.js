import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

// Loads the signed-in applicant's application (Row Level Security returns only their row).
export function useApplication(userId) {
  const [state, setState] = useState({ app: undefined, profile: null, error: '' })

  const reload = useCallback(async () => {
    const [a, p] = await Promise.all([
      supabase.from('applications').select('*').maybeSingle(),
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    ])
    const error = a.error?.message || ''
    setState({ app: a.data ?? null, profile: p.data ?? null, error })
  }, [userId])

  useEffect(() => { reload() }, [reload])
  return { ...state, reload }
}

export const dayText = (d) => d
  ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  : ''

export const stampText = (d) => d
  ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  : ''

export const money = (n) =>
  'R' + Number(n ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const isExpired = (d) => Boolean(d) && new Date(d + 'T23:59:59') < new Date()
