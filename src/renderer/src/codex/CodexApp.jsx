import { useEffect, useRef, useState } from 'react'
import CodexBoot from './CodexBoot'
import CodexGate from './CodexGate'
import { ADMIN_PIN } from './pins'
import { remoteEnabled, subscribe, saveEntry, deleteEntry } from './store'
import './codex.css'

const uid = () => globalThis.crypto?.randomUUID?.() || 'trav-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)
const ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']

function blankTraveler(pin) {
  return {
    id: uid(),
    pin,
    designation: '', species: '', vocation: '', origin: '', tier: 1,
    scores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    disposition: '', cargo: '', dossier: ''
  }
}

// Other travelers are anonymous: non-admins only see a first initial + first
// three letters of the surname (last word of the designation).
function redact(name) {
  const n = (name || '').trim()
  if (!n) return 'UNFILED'
  const parts = n.split(/\s+/)
  const first = parts[0][0].toUpperCase()
  const surname = parts.length > 1 ? parts[parts.length - 1] : parts[0]
  return `${first}. ${surname.slice(0, 3)}`
}

export default function CodexApp() {
  const adminOnly = window.location.hash === '#codex-admin'
  const [phase, setPhase] = useState('boot') // boot | gate | system
  const [role, setRole] = useState(null) // 'admin' | 'user'
  const [pin, setPin] = useState(null)

  const [roster, setRoster] = useState([])
  const [selId, setSelId] = useState(null)
  const [tab, setTab] = useState('plan')
  const [loaded, setLoaded] = useState(false)
  const remote = remoteEnabled()
  const editingRef = useRef(null) // id whose form is open locally (shielded from snapshot echo)

  // Load the roster: live Firestore subscription when sync is configured,
  // otherwise the local per-machine file. The subscription preserves the entry
  // currently being edited so an echoed snapshot can't clobber in-progress typing.
  useEffect(() => {
    if (remote) {
      let unsub = () => {}
      subscribe((list) => {
        setLoaded(true)
        setRoster((prev) => {
          const editId = editingRef.current
          if (!editId) return list
          const localEdited = prev.find((c) => c.id === editId)
          if (!localEdited) return list
          return list.some((c) => c.id === editId)
            ? list.map((c) => (c.id === editId ? localEdited : c))
            : [...list, localEdited]
        })
      }, (err) => console.error('ARIES sync error', err)).then((u) => { unsub = u }).catch((e) => console.error(e))
      return () => unsub()
    }
    window.nova.codex.list().then((r) => { setRoster(Array.isArray(r) ? r : []); setLoaded(true) })
  }, [remote])

  // Local mode: debounced bulk save. (Remote mode writes per-entry below.)
  useEffect(() => {
    if (remote || !loaded) return
    const t = setTimeout(() => window.nova.codex.save(roster), 400)
    return () => clearTimeout(t)
  }, [roster, loaded, remote])

  const isAdmin = role === 'admin'
  const myEntry = roster.find((c) => c.pin === pin)
  // Non-admins can only ever act on their own single filing.
  const effectiveSel = isAdmin ? selId : myEntry?.id
  const sel = roster.find((c) => c.id === effectiveSel)

  // Remote mode: shield the open entry from snapshot echo + debounce-write it.
  useEffect(() => {
    if (!remote) return
    editingRef.current = effectiveSel || null
    if (!sel) return
    const snapshot = sel
    const t = setTimeout(() => { saveEntry(snapshot).catch((e) => console.error(e)) }, 500)
    return () => clearTimeout(t)
  }, [remote, sel, effectiveSel])

  const onAuth = (r, p) => {
    setRole(r); setPin(p); setPhase('system')
    if (r !== 'admin') {
      const mine = roster.find((c) => c.pin === p)
      if (mine) setSelId(mine.id)
    }
  }

  const update = (patch) => setRoster((rs) => rs.map((c) => (c.id === effectiveSel ? { ...c, ...patch } : c)))
  const updateScore = (k, v) => setRoster((rs) => rs.map((c) => (c.id === effectiveSel ? { ...c, scores: { ...c.scores, [k]: v } } : c)))
  const addTraveler = () => {
    if (!isAdmin && myEntry) return // one filing per traveler
    const c = blankTraveler(isAdmin ? ADMIN_PIN : pin)
    setRoster((rs) => [...rs, c]); setSelId(c.id); setTab('plan')
    if (remote) saveEntry(c).catch((e) => console.error(e))
  }
  const removeTraveler = (id) => {
    setRoster((rs) => rs.filter((c) => c.id !== id))
    if (selId === id) setSelId(null)
    if (remote) deleteEntry(id).catch((e) => console.error(e))
  }
  const mod = (score) => { const m = Math.floor((score - 10) / 2); return (m >= 0 ? '+' : '') + m }

  if (phase === 'boot') return <CodexBoot onDone={() => setPhase('gate')} />
  if (phase === 'gate') return <CodexGate adminOnly={adminOnly} onAuth={onAuth} />

  const others = roster.filter((c) => c.pin !== pin)

  return (
    <div className="aries">
      <div className="aries-scanlines" />
      <header className="aries-head">
        <div className="aries-brand">✦ ARIES</div>
        <div className="aries-title">INTERSTELLAR TRAVEL&nbsp;PLAN — FILING TERMINAL</div>
        <div className={'aries-stamp' + (isAdmin ? ' admin' : '')}>{isAdmin ? 'ADMINISTRATOR' : 'TRAVELER'}</div>
      </header>

      <div className="aries-body">
        <aside className="aries-roster">
          {isAdmin ? (
            <>
              <div className="aries-roster-head">ALL FILINGS · {roster.length}</div>
              <ul>
                {roster.map((c) => (
                  <li key={c.id} className={c.id === selId ? 'active' : ''} onClick={() => setSelId(c.id)}>
                    <span className="rt-name">{c.designation || 'UNFILED TRAVELER'}</span>
                    <span className="rt-sub">PIN {c.pin || '—'} · {[c.species, c.vocation].filter(Boolean).join(' · ') || '—'}</span>
                    <button className="rt-del" onClick={(e) => { e.stopPropagation(); removeTraveler(c.id) }} title="Remove filing">×</button>
                  </li>
                ))}
                {roster.length === 0 && <li className="rt-empty">No filings on record.</li>}
              </ul>
              <button className="aries-new" onClick={addTraveler}>＋ NEW FILING</button>
            </>
          ) : (
            <>
              <div className="aries-roster-head">YOUR TRAVEL PLAN</div>
              <ul>
                {myEntry ? (
                  <li className="active">
                    <span className="rt-name">{myEntry.designation || 'UNFILED TRAVELER'}</span>
                    <span className="rt-sub">{[myEntry.species, myEntry.vocation].filter(Boolean).join(' · ') || 'your filing'}</span>
                  </li>
                ) : (
                  <button className="aries-new" onClick={addTraveler}>＋ FILE TRAVEL PLAN</button>
                )}
              </ul>
              <div className="aries-roster-head">OTHER TRAVELERS · {others.length}</div>
              <ul>
                {others.map((c) => (
                  <li key={c.id} className="redacted" title="Anonymous filing">
                    <span className="rt-name">{redact(c.designation)}</span>
                    <span className="rt-sub">▓▓ redacted ▓▓</span>
                  </li>
                ))}
                {others.length === 0 && <li className="rt-empty">No other filings yet.</li>}
              </ul>
            </>
          )}
        </aside>

        <main className="aries-main">
          {!sel ? (
            <div className="aries-empty">
              <p>{isAdmin ? 'SELECT A FILING' : 'NO FILING ON RECORD'}</p>
              <p className="dim">{isAdmin ? 'Choose a traveler from the registry.' : 'File your interstellar travel plan to begin, Traveler.'}</p>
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
                  <div className="fld"><label>DESIGNATION</label><input value={sel.designation} onChange={(e) => update({ designation: e.target.value })} placeholder="Traveler name (First Last)" /></div>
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
                  <p className="dim">World lore and the starting-planet dossier will be transmitted here once declassified by the Authority.</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <footer className="aries-foot">
        <span>ARIES ORBITAL AUTHORITY</span>
        <span className="dim">{isAdmin ? `${roster.length} filing(s) · local registry` : 'one filing per traveler · autosaved'}</span>
      </footer>
    </div>
  )
}
