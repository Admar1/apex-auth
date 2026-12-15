import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { supabase } from '../supabase'
import Icon from '../portal/icons'

const TYPES = [
  { key: 'identity', title: 'Identity document', text: 'Certified national ID or passport copy.' },
  { key: 'transcript', title: 'Academic transcript',
    text: 'National Senior Certificate (NSC) statement of results or equivalent.' },
  { key: 'residence', title: 'Proof of Residence',
    text: 'Recent utility bill, bank statement, or lease agreement (dated within three months).' },
  { key: 'additional', title: 'Additional documents', optional: true,
    text: 'Upload any supplementary documents (e.g. portfolio, certificate, or motivational letter).' },
]
const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png']
const MAX_BYTES = 10 * 1024 * 1024
const bucket = () => supabase.storage.from('documents')

const size = (bytes = 0) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`

function DropZone({ label, busy, large, onFile }) {
  return (
    <label className={large ? 'drop large' : 'drop'}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); if (!busy) onFile(e.dataTransfer.files[0]) }}>
      <span className="file-icon"><Icon name="upload" /></span>
      <span>
        <span><b>{busy ? 'Uploading…' : 'Click to upload'}</b> or drag and drop</span>
        <small>PDF, JPG or PNG up to 10MB</small>
      </span>
      <input type="file" aria-label={label} accept=".pdf,.jpg,.jpeg,.png" disabled={busy}
        onChange={(e) => { onFile(e.target.files[0]); e.target.value = '' }} />
    </label>
  )
}

export default function Documents() {
  const { userId } = useOutletContext()
  const [files, setFiles] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const results = await Promise.all(TYPES.map((t) =>
      bucket().list(`${userId}/${t.key}`, { sortBy: { column: 'created_at', order: 'desc' } })))
    const failed = results.find((r) => r.error)
    if (failed) return setError(failed.error.message)
    setFiles(Object.fromEntries(TYPES.map((t, i) => [t.key, results[i].data])))
  }, [userId])

  useEffect(() => { load() }, [load])

  async function upload(type, file) {
    if (!file) return
    setError('')
    if (!ALLOWED.includes(file.type)) return setError('Only PDF, JPG or PNG files are allowed.')
    if (file.size > MAX_BYTES) return setError('That file is larger than 10MB.')
    setBusy(type)
    const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, '_')
    const { error } = await bucket().upload(`${userId}/${type}/${Date.now()}-${safe}`, file)
    if (error) setError(error.message)
    else if (type !== 'additional' && files[type].length) {
      // Replace: remove the old file only after the new one is safely stored.
      const old = await bucket().remove(files[type].map((f) => `${userId}/${type}/${f.name}`))
      if (old.error) setError(old.error.message)
    }
    await load()
    setBusy('')
  }

  async function view(path) {
    const tab = window.open('', '_blank') // open first so the browser does not block it
    const { data, error } = await bucket().createSignedUrl(path, 60)
    if (error) { tab?.close(); return setError(error.message) }
    if (tab) { tab.opener = null; tab.location = data.signedUrl }
    else window.location = data.signedUrl
  }

  async function remove(path) {
    const { error } = await bucket().remove([path])
    if (error) setError(error.message)
    load()
  }

  return (
    <>
      <h1>Documents</h1>
      <p className="soft lead">Upload and view the status of documents required for your application.</p>
      <p className="note"><b>Note:</b> Replacing an existing document will restart its verification review with the admissions team.</p>
      {error && <p className="alert" role="alert">{error}</p>}

      <div className="panel">
        {!files && !error && <p>Loading…</p>}
        {files && TYPES.map((type) => {
          const list = files[type.key]
          const extra = type.key === 'additional'
          return (
            <section className="doc" key={type.key}>
              <div className="doc-head">
                <div>
                  <h3>{type.title}{type.optional && <span className="tag">Optional</span>}</h3>
                  <p className="soft">{type.text}</p>
                </div>
                {list.length > 0 && <span className="badge blue">✓ Uploaded · In review</span>}
              </div>
              {list.map((f) => {
                const path = `${userId}/${type.key}/${f.name}`
                const name = f.name.replace(/^\d+-/, '')
                return (
                  <div className="file" key={f.id}>
                    <span className="file-icon"><Icon name="application" /></span>
                    <div><b>{name}</b><small>{size(f.metadata?.size)}</small></div>
                    <button type="button" className="link" onClick={() => view(path)}>View</button>
                    {extra ? (
                      <button type="button" className="link muted-link" onClick={() => remove(path)}>Remove</button>
                    ) : (
                      <label className="link muted-link">
                        {busy === type.key ? 'Uploading…' : 'Replace'}
                        <input type="file" aria-label={`Replace ${type.title}`} accept=".pdf,.jpg,.jpeg,.png"
                          disabled={Boolean(busy)}
                          onChange={(e) => { upload(type.key, e.target.files[0]); e.target.value = '' }} />
                      </label>
                    )}
                  </div>
                )
              })}
              {(extra || list.length === 0) && (
                <DropZone label={`Upload ${type.title}`} large={extra} busy={busy === type.key}
                  onFile={(file) => !busy && upload(type.key, file)} />
              )}
            </section>
          )
        })}
        <div className="panel-foot"><Link className="primary" to="/dashboard">Return to Dashboard →</Link></div>
      </div>
    </>
  )
}
