import { factionTerminal } from './lore'
import OrgFeature from './features/OrgFeature'

// An affiliation's org terminal — themed per faction (fs-<id> class + --f-* vars).
// Shown after the org's PIN + boot sequence (handled by OrgApp).
export default function FactionTerminal({ faction, commandMode }) {
  const t = factionTerminal(faction.id)
  if (!t) return null
  const style = { '--f-accent': t.accent, '--f-bg': t.bg, '--f-ink': t.ink }

  return (
    <div className={'fterm fs-' + faction.id} style={style}>
      <div className="aries-scanlines" />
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
    </div>
  )
}
