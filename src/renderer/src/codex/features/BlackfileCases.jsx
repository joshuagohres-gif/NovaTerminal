import { useState } from 'react'
import { CASES } from '../lore'

export default function BlackfileCases() {
  const [open, setOpen] = useState(null)
  return (
    <div className="feat">
      <h4>OPEN CASE FILES</h4>
      <ul className="feat-list">
        {CASES.map((c) => (
          <li key={c.id} className="feat-item col">
            <div className="case-row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <span><b>{c.id}</b> · {c.title}</span>
              <span className={'case-status s-' + c.status.toLowerCase()}>{c.status}</span>
            </div>
            {open === c.id && <div className="feat-note">{c.detail}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}
