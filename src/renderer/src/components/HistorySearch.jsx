import { useEffect, useRef, useState } from 'react'

// Persistent-history search overlay (Ctrl+Shift+R). Queries the main-process
// JSONL store; terms are AND-matched, with cwd:<substr> and exit:<n> filters.
// Enter pastes the command into the active pane; Ctrl+Enter runs it.
const when = (ts) => {
  if (!ts) return ''
  const d = new Date(ts)
  const today = new Date()
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

export default function HistorySearch({ paneId, onClose }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => { requestAnimationFrame(() => inputRef.current?.focus()) }, [])
  useEffect(() => {
    let cancelled = false
    const t = setTimeout(() => {
      window.nova.history.search(q, 50).then((r) => { if (!cancelled) { setResults(r || []); setSel(0) } })
    }, 80)
    return () => { cancelled = true; clearTimeout(t) }
  }, [q])

  const accept = (entry, run) => {
    if (!entry) return
    window.nova.pty.input(paneId, entry.cmd + (run ? '\r' : ''))
    onClose()
  }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); accept(results[sel], e.ctrlKey) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="palette" role="dialog" aria-label="Command history">
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Search command history…  (filters: cwd:dir  exit:0 · Enter pastes · Ctrl+Enter runs)"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
        />
        <ul className="palette-list">
          {results.length === 0 && <li className="palette-empty">No matching history</li>}
          {results.map((r, i) => (
            <li
              key={r.cmd + i}
              className={'palette-item hist' + (i === sel ? ' sel' : '')}
              onMouseEnter={() => setSel(i)}
              onMouseDown={(e) => { e.preventDefault(); accept(r, e.ctrlKey) }}
            >
              <span className="hist-cmd">{r.cmd}</span>
              <span className="palette-hint">
                {r.exit != null && <span className={r.exit === 0 ? 'hist-ok' : 'hist-bad'}>{r.exit === 0 ? '✓' : '✗' + r.exit}</span>}
                {' '}{(r.cwd || '').replace(/^\/home\/[^/]+/, '~')} · {when(r.ts)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
