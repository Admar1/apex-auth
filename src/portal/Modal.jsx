import { useEffect } from 'react'

export default function Modal({ title, icon, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        <h3 id="modal-title"><span className="file-icon small">{icon}</span>{title}</h3>
        {children}
      </div>
    </div>
  )
}
