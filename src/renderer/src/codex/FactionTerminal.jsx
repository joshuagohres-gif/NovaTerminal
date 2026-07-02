import { useEffect, useState } from 'react'
import { factionTerminal } from './lore'
import OrgFeature from './features/OrgFeature'

// An affiliation's org terminal — themed per faction. Brief "secure link" flash,
// then the classified briefing + resources + the org's interactive feature.
export default function FactionTerminal({ faction, commandMode }) {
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
            <span className="fterm-name">{t.codename}</span>
            <span className="fterm-org">{faction.label}{commandMode ? ' · COMMAND' : ''}</span>
          </header>
          <div className="fterm-body">
            <div className="fterm-blurb">{t.blurb}</div>
            <h4>CLASSIFIED BRIEFING</h4>
            {t.lore.map((p, i) => <p key={i}>{p}</p>)}
            <h4>SPECIAL RESOURCES</h4>
            <ul className="fterm-res">{t.resources.map((r, i) => <li key={i}>{r}</li>)}</ul>
            <OrgFeature factionId={faction.id} commandMode={commandMode} />
          </div>
        </>
      )}
    </div>
  )
}
