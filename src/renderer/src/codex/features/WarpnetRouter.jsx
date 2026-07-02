import { useState } from 'react'
import { SYSTEMS } from '../lore'

export default function WarpnetRouter() {
  const [dest, setDest] = useState('')
  const [warp, setWarp] = useState(2) // ly per day
  const sys = SYSTEMS.find((s) => s.name === dest)
  const days = sys ? sys.ly / warp : null
  const cells = sys ? Math.max(1, Math.ceil(sys.ly / 10)) : null
  return (
    <div className="feat">
      <h4>WARP ROUTE PLANNER</h4>
      <div className="feat-row">
        <select className="feat-input" value={dest} onChange={(e) => setDest(e.target.value)}>
          <option value="">— destination —</option>
          {SYSTEMS.map((s) => <option key={s.name}>{s.name}</option>)}
        </select>
        <label className="feat-note">warp {warp} ly/day
          <input type="range" min="1" max="6" step="0.5" value={warp} onChange={(e) => setWarp(Number(e.target.value))} />
        </label>
      </div>
      {sys && (
        <div className="warp-out">
          <div>DISTANCE: <b>{sys.ly} ly</b></div>
          <div>JUMP TIME: <b>{days.toFixed(1)} days</b></div>
          <div>WARP CELLS: <b>{cells}</b></div>
        </div>
      )}
    </div>
  )
}
