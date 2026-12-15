import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

export const REQUIRED = [
  { key: 'identity', label: 'Identity document' },
  { key: 'transcript', label: 'National Senior Certificate' },
  { key: 'residence', label: 'Proof of Residence' },
]
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png']
const MAX_BYTES = 10 * 1024 * 1024
const bucket = () => supabase.storage.from('documents')

export const fileSize = (bytes = 0) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`

export function useDocuments(userId) {
  const [files, setFiles] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const results = await Promise.all(REQUIRED.map((t) =>
      bucket().list(`${userId}/${t.key}`, { sortBy: { column: 'created_at', order: 'desc' } })))
    const failed = results.find((r) => r.error)
    if (failed) return setError(failed.error.message)
    setFiles(Object.fromEntries(REQUIRED.map((t, i) => [t.key, results[i].data])))
  }, [userId])

  useEffect(() => { load() }, [load])

  // Returns true when the file was stored.
  async function upload(type, file) {
    setError('')
    if (!file) return false
    if (!ALLOWED.includes(file.type)) { setError('Only PDF, JPG or PNG files are allowed.'); return false }
    if (file.size > MAX_BYTES) { setError('That file is larger than 10MB.'); return false }
    const previous = (files?.[type] ?? []).map((f) => `${userId}/${type}/${f.name}`)
    const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_')
    const stored = await bucket().upload(`${userId}/${type}/${Date.now()}-${safe}`, file)
    if (stored.error) { setError(stored.error.message); return false }
    // Replace: remove the old file only after the new one is safely stored.
    if (previous.length) {
      const old = await bucket().remove(previous)
      if (old.error) setError(old.error.message)
    }
    await load()
    return true
  }

  async function view(path) {
    const tab = window.open('', '_blank')
    const { data, error } = await bucket().createSignedUrl(path, 60)
    if (error) { tab?.close(); return setError(error.message) }
    if (tab) { tab.opener = null; tab.location = data.signedUrl }
    else window.location = data.signedUrl
  }

  return { files, error, setError, upload, view }
}
