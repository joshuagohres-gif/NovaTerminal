import { useEffect, useRef, useState } from 'react'
import { factionTerminal, FACTION_KNOWLEDGE, FEATURE_TAB } from './lore'
import { subscribeChannel, byNewest } from './channels'
import NewsTicker from './NewsTicker'
import OrgFeature from './features/OrgFeature'

// An affiliation's org terminal — themed per faction (fs-<id> class + --f-* vars),
// with each section as its own tab. Shown after the org's PIN + boot (OrgApp).
// Live layers: NewsNet crawl, colony alert banner, GM-triggered intrusion
// takeovers, and a TRAFFIC tab fed by the Director's bulletins + intercepts.
const forUs = (val, id) => val === id || val === 'ALL' || (Array.isArray(val) && (val.includes(id) || val.includes('ALL')))

export default function FactionTerminal({ faction, commandMode }) {
  const t = factionTerminal(faction.id)
  const [tab, setTab] = useState('briefing')
  const [openK, setOpenK] = useState(null)
  const [alertLevel, setAlertLevel] = useState('GREEN')
  const [intrusion, setIntrusion] = useState(null)
  const [traffic, setTraffic] = useState([])
  const [mountTs] = useState(() => Date.now())
  const shownRef = useRef(new Set())

  useEffect(() => {
    const unsubs = []
    unsubs.push(subscribeChannel('aries_events', (list) => {
      const sorted = byNewest(list)
      setAlertLevel(sorted.find((e) => e.kind === 'alert')?.level || 'GREEN')
      const hit = sorted.find((e) => e.kind === 'intrusion' && e.ts > mountTs && forUs(e.target, faction.id) && !shownRef.current.has(e.id))
      if (hit) { shownRef.current.add(hit.id); setIntrusion(hit) }
    }))
    let bulletins = []
    let intercepts = []
    const merge = () => setTraffic(byNewest([...bulletins, ...intercepts]))
    unsubs.push(subscribeChannel('aries_bulletins', (l) => { bulletins = l.filter((b) => forUs(b.faction, faction.id)); merge() }))
    unsubs.push(subscribeChannel('aries_intercepts', (l) => { intercepts = l.filter((ic) => forUs(ic.targets, faction.id)).map((ic) => ({ ...ic, intercept: true })); merge() }))
    return () => unsubs.forEach((u) => u())
  }, [faction.id, mountTs])

  // Intrusion takeover auto-clears after ~10s.
  useEffect(() => {
    if (!intrusion) return
    const id = setTimeout(() => setIntrusion(null), 10000)
    return () => clearTimeout(id)
  }, [intrusion])

  if (!t) return null

  const style = { '--f-accent': t.accent, '--f-bg': t.bg, '--f-ink': t.ink }
  const knowledge = FACTION_KNOWLEDGE[faction.id] || []
  const featLabel = commandMode ? 'COMMAND' : (FEATURE_TAB[faction.id] || 'SYSTEM')
  const TABS = [['briefing', 'BRIEFING'], ['resources', 'RESOURCES'], ['knowledge', 'COMMON REFERENCE'], ['traffic', 'TRAFFIC'], ['feature', featLabel]]

  return (
    <div className={'fterm fs-' + faction.id} style={style}>
      <div className="aries-scanlines" />
      {intrusion && (
        <div className="intrusion" onClick={() => setIntrusion(null)}>
          <div className="intrusion-body">
            <div className="intrusion-tag">░░ SIGNAL INTRUSION ░░</div>
            {intrusion.body.split('\n').map((ln, i) => <div key={i} className="intrusion-line">{ln}</div>)}
          </div>
        </div>
      )}
      <header className="fterm-head">
        <span className="fterm-name">{t.codename}</span>
        <span className="fterm-org">{faction.label}{commandMode ? ' · COMMAND' : ''}</span>
      </header>
      {alertLevel !== 'GREEN' && (
        <div className={'alert-band lv-' + alertLevel.toLowerCase()}>COLONY ALERT CONDITION: {alertLevel}</div>
      )}
      <NewsTicker />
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
        {tab === 'traffic' && (
          <ul className="feat-list">
            {traffic.length === 0 && <li className="feat-item"><span className="dim">NO TRAFFIC ON FILE. Channel monitored.</span></li>}
            {traffic.map((m) => (
              <li key={m.id} className="feat-item col">
                <div className="case-row">
                  <span><b>{m.intercept ? `⚿ ${m.label}` : m.from}</b></span>
                  <span className="feat-note">{m.ts ? new Date(m.ts).toLocaleTimeString() : ''}</span>
                </div>
                <div className={'feat-note kbody' + (m.intercept ? ' mono' : '')}>{m.intercept ? m.text : m.body}</div>
                {m.intercept && <div className="feat-note dim">ENCRYPTED TRANSMISSION — manual decryption required. See COMMON REFERENCE.</div>}
              </li>
            ))}
          </ul>
        )}
        {tab === 'feature' && <OrgFeature factionId={faction.id} commandMode={commandMode} />}
      </div>
    </div>
  )
}
