import { useEffect, useState } from 'react'
import CodexBoot from './CodexBoot'
import './codex.css'

const uid = () => globalThis.crypto?.randomUUID?.() || 'trav-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)
const ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']

// A traveler = a D&D character, themed as an interstellar travel-plan filing.
// Fields map to familiar sheet data but are deliberately generic for now;
// lore/rules details get layered in once the campaign docs arrive.
function blankTraveler() {
  return {
    id: uid(),
    designation: '',   // character name
    species: '',       // race
    vocation: '',       // class
    origin: '',         // home world / background
    tier: 1,            // level / clearance tier
    scores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    disposition: '',    // alignment
    cargo: '',          // equipment / declared cargo
    dossier: ''         // backstory / notes
  }
}

export default function CodexApp() {
  const [booted, setBooted] = useState(false)
  const [roster, setRoster] = useState([])
  const [selId, setSelId] = useState(null)
  const [tab, setTab] = useState('plan') // plan | manifest | destination
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    window.nova.codex.list().then((r) => {
      const list = Array.isArray(r) ? r : []
      setRoster(list)
      if (list.length) setSelId(list[0].id)
      setLoaded(true)
    })
  }, [])

  // Persist the roster (debounced) after the initial load.
  useEffect(() => {
    if (!loaded) return
    const t = setTimeout(() => window.nova.codex.save(roster), 400)
    return () => clearTimeout(t)
  }, [roster, loaded])

  const sel = roster.find((c) => c.id === selId)
  const update = (patch) => setRoster((rs) => rs.map((c) => (c.id === selId ? { ...c, ...patch } : c)))
  const updateScore = (k, v) => setRoster((rs) => rs.map((c) => (c.id === selId ? { ...c, scores: { ...c.scores, [k]: v } } : c)))
  const addTraveler = () => { const c = blankTraveler(); setRoster((rs) => [...rs, c]); setSelId(c.id); setTab('plan') }
  const removeTraveler = (id) => {
    setRoster((rs) => rs.filter((c) => c.id !== id))
    if (selId === id) setSelId((prev) => { const rest = roster.filter((c) => c.id !== id); return rest[0]?.id || null })
  }
  const mod = (score) => { const m = Math.floor((score - 10) / 2); return (m >= 0 ? '+' : '') + m }

  if (!booted) return <CodexBoot onDone={() => setBooted(true)} />

  return (
    <div className="aries">
      <div className="aries-scanlines" />
      <header className="aries-head">
        <div className="aries-brand">✦ ARIES</div>
        <div className="aries-title">INTERSTELLAR TRAVEL&nbsp;PLAN — FILING TERMINAL</div>
        <div className="aries-stamp">TIER-III · SECURE</div>
      </header>

      <div className="aries-body">
        <aside className="aries-roster">
          <div className="aries-roster-head">TRAVELER MANIFEST</div>
          <ul>
            {roster.map((c) => (
              <li
                key={c.id}
                className={c.id === selId ? 'active' : ''}
                onClick={() => setSelId(c.id)}
              >
                <span className="rt-name">{c.designation || 'UNFILED TRAVELER'}</span>
                <span className="rt-sub">{[c.species, c.vocation].filter(Boolean).join(' · ') || '—'}</span>
                <button className="rt-del" onClick={(e) => { e.stopPropagation(); removeTraveler(c.id) }} title="Remove filing">×</button>
              </li>
            ))}
            {roster.length === 0 && <li className="rt-empty">No filings on record.</li>}
          </ul>
          <button className="aries-new" onClick={addTraveler}>＋ NEW TRAVEL PLAN</button>
        </aside>

        <main className="aries-main">
          {!sel ? (
            <div className="aries-empty">
              <p>NO FILING SELECTED.</p>
              <p className="dim">File a new interstellar travel plan to begin, Traveler.</p>
            </div>
          ) : (
            <>
              <nav className="aries-tabs">
                <button className={tab === 'plan' ? 'on' : ''} onClick={() => setTab('plan')}>TRAVEL PLAN</button>
                <button className={tab === 'manifest' ? 'on' : ''} onClick={() => setTab('manifest')}>MANIFEST</button>
                <button className={tab === 'destination' ? 'on' : ''} onClick={() => setTab('destination')}>DESTINATION BRIEFING</button>
              </nav>

              {tab === 'plan' && (
                <div className="aries-form">
                  <div className="fld"><label>DESIGNATION</label><input value={sel.designation} onChange={(e) => update({ designation: e.target.value })} placeholder="Traveler name" /></div>
                  <div className="fld"><label>SPECIES</label><input value={sel.species} onChange={(e) => update({ species: e.target.value })} placeholder="e.g. Human" /></div>
                  <div className="fld"><label>VOCATION</label><input value={sel.vocation} onChange={(e) => update({ vocation: e.target.value })} placeholder="e.g. Ranger" /></div>
                  <div className="fld"><label>POINT OF ORIGIN</label><input value={sel.origin} onChange={(e) => update({ origin: e.target.value })} placeholder="Home world / background" /></div>
                  <div className="fld sm"><label>CLEARANCE TIER</label><input type="number" min="1" max="20" value={sel.tier} onChange={(e) => update({ tier: Number(e.target.value) })} /></div>

                  <div className="aries-scores">
                    <div className="scores-head">ATTRIBUTE ARRAY</div>
                    <div className="scores-grid">
                      {ABILITIES.map((k) => (
                        <div key={k} className="score">
                          <div className="score-k">{k}</div>
                          <input type="number" min="1" max="30" value={sel.scores[k]} onChange={(e) => updateScore(k, Number(e.target.value))} />
                          <div className="score-mod">{mod(sel.scores[k])}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === 'manifest' && (
                <div className="aries-form">
                  <div className="fld"><label>DISPOSITION</label><input value={sel.disposition} onChange={(e) => update({ disposition: e.target.value })} placeholder="e.g. Chaotic Good" /></div>
                  <div className="fld wide"><label>DECLARED CARGO &amp; EQUIPMENT</label><textarea rows="5" value={sel.cargo} onChange={(e) => update({ cargo: e.target.value })} placeholder="Weapons, kit, contraband…" /></div>
                  <div className="fld wide"><label>DOSSIER / BACKSTORY</label><textarea rows="8" value={sel.dossier} onChange={(e) => update({ dossier: e.target.value })} placeholder="Who is this traveler, and why are they bound for the destination?" /></div>
                </div>
              )}

              {tab === 'destination' && (
                <div className="aries-briefing">
                  <h3>DESTINATION BRIEFING</h3>
                  <p className="classified">▓▓▓ BRIEFING PENDING CLEARANCE ▓▓▓</p>
                  <p className="dim">World lore, the starting planet dossier, and travel advisories will be
                    transmitted here once declassified by the Authority (GM).</p>
                  <ul className="briefing-stub">
                    <li>THE DESTINATION — <span className="dim">[classified]</span></li>
                    <li>KNOWN FACTIONS — <span className="dim">[classified]</span></li>
                    <li>TRAVEL ADVISORIES — <span className="dim">[classified]</span></li>
                    <li>THE COMPACT — <span className="dim">[classified]</span></li>
                  </ul>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <footer className="aries-foot">
        <span>ARIES ORBITAL AUTHORITY</span>
        <span className="dim">{roster.length} filing(s) on record · autosaved</span>
      </footer>
    </div>
  )
}
