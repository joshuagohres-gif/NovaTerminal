import { DISTRICTS, NOTICES } from '../lore'

export default function OpenChannelBoard() {
  return (
    <div className="feat">
      <h4>DISTRICT DIRECTORY</h4>
      <ul className="feat-list">
        {DISTRICTS.map((d) => (
          <li key={d.name} className="feat-item col">
            <div><b>{d.name}</b><div className="feat-note">{d.note}</div></div>
          </li>
        ))}
      </ul>
      <h4>PUBLIC NOTICES</h4>
      <ul className="feat-list">
        {NOTICES.map((n, i) => <li key={i} className="feat-item">{n}</li>)}
      </ul>
    </div>
  )
}
