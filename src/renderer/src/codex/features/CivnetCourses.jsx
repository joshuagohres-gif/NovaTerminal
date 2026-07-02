import { useState } from 'react'
import { COURSES } from '../lore'

const KEY = 'aries_civnet_enrolled'

export default function CivnetCourses() {
  const [enrolled, setEnrolled] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] } })
  const toggle = (code) => {
    const next = enrolled.includes(code) ? enrolled.filter((x) => x !== code) : [...enrolled, code]
    setEnrolled(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* quota */ }
  }
  return (
    <div className="feat">
      <h4>INSTITUTE COURSE REGISTRY</h4>
      <ul className="feat-list">
        {COURSES.map((c) => (
          <li key={c.code} className="feat-item">
            <div><b>{c.code}</b> · {c.track}<div className="feat-note">{c.note}</div></div>
            <button className={'feat-btn sm' + (enrolled.includes(c.code) ? ' on' : '')} onClick={() => toggle(c.code)}>
              {enrolled.includes(c.code) ? '✓ ENROLLED' : 'ENROLL'}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
