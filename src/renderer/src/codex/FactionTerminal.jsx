import { useState } from 'react'
import { factionTerminal, FACTION_KNOWLEDGE, FEATURE_TAB } from './lore'
import OrgFeature from './features/OrgFeature'

// An affiliation's org terminal — themed per faction (fs-<id> class + --f-* vars),
// with each section as its own tab. Shown after the org's PIN + boot (OrgApp).
export default function FactionTerminal({ faction, commandMode }) {
  const t = factionTerminal(faction.id)
  const [tab, setTab] = useState('briefing')
  const [openK, setOpenK] = useState(null)
  if (!t) return null

  const style = { '--f-accent': t.accent, '--f-bg': t.bg, '--f-ink': t.ink }
  const knowledge = FACTION_KNOWLEDGE[faction.id] || []
  const featLabel = commandMode ? 'COMMAND' : (FEATURE_TAB[faction.id] || 'SYSTEM')
  const TABS = [['briefing', 'BRIEFING'], ['resources', 'RESOURCES'], ['knowledge', 'COMMON REFERENCE'], ['feature', featLabel]]

  return (
    <div className={'fterm fs-' + faction.id} style={style}>
      <div className="aries-scanlines" />
      <header className="fterm-head">
        <span className="fterm-name">{t.codename}</span>
        <span className="fterm-org">{faction.label}{commandMode ? ' · COMMAND' : ''}</span>
      </header>
      <nav className="fterm-tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <div className="fterm-body">
        {tab === 'briefing' && (
          <>
            <div className="fterm-blurb">{t.blurb}</div>
            {t.lore.map((p, i) => <p key={i}>{p}</p>)}
          </>
        )}
        {tab === 'resources' && (
          <ul className="fterm-res">{t.resources.map((r, i) => <li key={i}>{r}</li>)}</ul>
        )}
        {tab === 'knowledge' && (
          <ul className="feat-list">
            {knowledge.map((k, i) => (
              <li key={i} className="feat-item col">
                <div className="case-row" onClick={() => setOpenK(openK === i ? null : i)}>
                  <span><b>{k.title}</b></span>
                  <span className="feat-link">{openK === i ? '−' : '+'}</span>
                </div>
                {openK === i && <div className="feat-note kbody">{k.body}</div>}
              </li>
            ))}
          </ul>
        )}
        {tab === 'feature' && <OrgFeature factionId={faction.id} commandMode={commandMode} />}
      </div>
    </div>
  )
}
