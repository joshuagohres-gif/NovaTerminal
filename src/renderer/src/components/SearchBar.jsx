import { useEffect, useRef, useState } from 'react'
import { searchAddons } from '../lib/termRegistry'

// Floating scrollback search for the active pane, driven by the xterm
// SearchAddon registered in termRegistry. Enter / Shift+Enter = next / prev.
export default function SearchBar({ paneId, onClose }) {
  const [q, setQ] = useState('')
  const inputRef = useRef(null)

  useEffect(() => { requestAnimationFrame(() => inputRef.current?.focus()) }, [])

  const find = (dir) => {
    const s = searchAddons.get(paneId)
    if (!s || !q) return
    if (dir < 0) s.findPrevious(q)
    else s.findNext(q)
  }

  // Live search as you type.
  useEffect(() => { find(1) }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const onKey = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey ? -1 : 1) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  return (
    <div className="search-bar">
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKey}
        placeholder="Search scrollback…"
      />
      <button onClick={() => find(-1)} title="Previous (Shift+Enter)">↑</button>
      <button onClick={() => find(1)} title="Next (Enter)">↓</button>
      <button onClick={onClose} title="Close (Esc)">×</button>
    </div>
  )
}
