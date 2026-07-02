import { useEffect, useState } from 'react'
import { factionTerminal } from './lore'

// An affiliation's org terminal — themed per faction, reached from the Codex once
// a traveler has declared an allegiance. Brief "secure link" flash, then the
// classified briefing + resources (and room for future systems).
export default function FactionTerminal({ faction, onExit }) {
  const t = factionTerminal(faction.id)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const id = setTimeout(() => setConnected(true), 1200)
    const skip = () => setConnected(true)
    window.addEventListener('keydown', skip)
    return () => { clearTimeout(id); window.removeEventListener('keydown', skip) }
  }, [])

  if (!t) return null
  const style = { '--f-accent': t.accent, '--f-bg': t.bg, '--f-ink': t.ink }

  return (
    <div className="fterm" style={style}>
      <div className="aries-scanlines" />
      {!connected ? (
        <div className="fterm-connect">
          <div className="fterm-code">{t.codename}</div>
          <div className="fterm-connecting">ESTABLISHING SECURE LINK…</div>
        </div>
      ) : (
        <>
          <header className="fterm-head">
            <button className="fterm-back" onClick={onExit}>← ARIES</button>
            <span className="fterm-name">{t.codename}</span>
            <span className="fterm-org">{faction.label}</span>
          </header>
          <div className="fterm-body">
            <div className="fterm-blurb">{t.blurb}</div>
            <h4>CLASSIFIED BRIEFING</h4>
            {t.lore.map((p, i) => <p key={i}>{p}</p>)}
            <h4>SPECIAL RESOURCES</h4>
            <ul className="fterm-res">{t.resources.map((r, i) => <li key={i}>{r}</li>)}</ul>
            <h4>SYSTEMS</h4>
            <div className="fterm-soon">▓ ADDITIONAL SYSTEMS COMING ONLINE ▓</div>
          </div>
        </>
      )}
    </div>
  )
}
