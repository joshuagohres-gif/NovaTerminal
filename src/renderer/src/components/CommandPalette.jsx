import { useEffect, useMemo, useRef, useState } from 'react'

// Fuzzy subsequence match. Returns a score (lower = better, earlier match) or
// -1 if the query chars don't all appear in order.
function score(q, text) {
  if (!q) return 0
  q = q.toLowerCase(); text = text.toLowerCase()
  let ti = 0
  for (const ch of q) {
    ti = text.indexOf(ch, ti)
    if (ti === -1) return -1
    ti++
  }
  return ti
}

export default function CommandPalette({ open, onClose, commands }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const inputRef = useRef(null)

  const results = useMemo(() => {
    if (!q) return commands
    return commands
      .map((c) => ({ c, s: score(q, c.title + ' ' + (c.hint || '')) }))
      .filter((r) => r.s >= 0)
      .sort((a, b) => a.s - b.s)
      .map((r) => r.c)
  }, [q, commands])

  useEffect(() => {
    if (open) { setQ(''); setSel(0); requestAnimationFrame(() => inputRef.current?.focus()) }
  }, [open])
  useEffect(() => { setSel(0) }, [q])

  if (!open) return null

  const run = (c) => { onClose(); c.run() }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (results[sel]) run(results[sel]) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="palette" role="dialog" aria-label="Command palette">
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Type a command…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
        />
        <ul className="palette-list">
          {results.length === 0 && <li className="palette-empty">No matching commands</li>}
          {results.map((c, i) => (
            <li
              key={c.id}
              className={'palette-item' + (i === sel ? ' sel' : '')}
              onMouseEnter={() => setSel(i)}
              onMouseDown={(e) => { e.preventDefault(); run(c) }}
            >
              <span>{c.title}</span>
              {c.hint && <span className="palette-hint">{c.hint}</span>}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
