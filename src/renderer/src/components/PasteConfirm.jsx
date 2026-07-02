import { useEffect } from 'react'

// Safety-paste confirmation: multiline or very long clipboard content is
// previewed before it reaches the shell (protects against pasted `curl | sh`
// one-liners and accidental multi-command dumps). Enter pastes, Esc cancels.
export default function PasteConfirm({ text, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Enter') { e.preventDefault(); onConfirm() }
      else if (e.key === 'Escape') { e.preventDefault(); onCancel() }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onConfirm, onCancel])

  const lines = text.split('\n').length
  return (
    <>
      <div className="modal-backdrop" onClick={onCancel} />
      <div className="modal paste-confirm" role="dialog" aria-label="Confirm paste">
        <header className="modal-head">
          <span className="modal-title">Paste {lines > 1 ? `${lines} lines` : `${text.length} chars`}?</span>
          <button className="modal-x" onClick={onCancel} title="Cancel (Esc)">×</button>
        </header>
        <pre className="paste-preview">{text.length > 4000 ? text.slice(0, 4000) + '\n…' : text}</pre>
        <div className="paste-actions">
          <span className="paste-hint">Multiline pastes run each line as a command.</span>
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary" onClick={onConfirm}>Paste ⏎</button>
        </div>
      </div>
    </>
  )
}
