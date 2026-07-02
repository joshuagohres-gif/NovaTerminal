import { useEffect, useRef, useState } from 'react'
import CodexBoot from './CodexBoot'
import CodexGate from './CodexGate'
import { ADMIN_PIN } from './pins'
import { remoteEnabled, subscribe, saveEntry, deleteEntry } from './store'
import { subscribeChannel, byNewest } from './channels'
import CodexComms from './CodexComms'
import NewsTicker from './NewsTicker'
import { SETTING, REPUBLIC, ACCORDS, SPECIES, FACTIONS, factionById, DISTRICTS, NOTABLES, SIMPLE_AUGS, ADVANCED_AUGS, cyberneticsClearance } from './lore'
import './codex.css'

const uid = () => globalThis.crypto?.randomUUID?.() || 'trav-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)
const ABILITIES = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']
const speciesLabel = (id) => SPECIES.find((s) => s.id === id)?.label || id || ''

function blankTraveler(pin) {
  return {
    id: uid(),
    pin,
    designation: '', species: '', faction: '', role: '', rank: '', origin: '', tier: 1,
    scores: { STR: 10, DEX: 10, CON: 10, INT: 10, WIS: 10, CHA: 10 },
    disposition: '', cargo: '', dossier: '', cybernetics: []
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
  const [chronicle, setChronicle] = useState([])
  useEffect(() => subscribeChannel('aries_chronicle', (l) => setChronicle(byNewest(l))), [])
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
  const fac = sel ? factionById(sel.faction) : null
  const spec = sel ? SPECIES.find((s) => s.id === sel.species) : null
  const speciesMods = spec?.mods || {}
  const clearance = sel ? cyberneticsClearance(sel.faction, sel.role) : 'SIMPLE'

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
      <NewsTicker />

      <div className="aries-body">
        <aside className="aries-roster">
          {isAdmin ? (
            <>
              <div className="aries-roster-head">ALL FILINGS · {roster.length}</div>
              <ul>
                {roster.map((c) => (
                  <li key={c.id} className={c.id === selId ? 'active' : ''} onClick={() => setSelId(c.id)}>
                    <span className="rt-name">{c.designation || 'UNFILED TRAVELER'}</span>
                    <span className="rt-sub">PIN {c.pin || '—'} · {[speciesLabel(c.species), c.role].filter(Boolean).join(' · ') || '—'}</span>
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
                    <span className="rt-sub">{[speciesLabel(myEntry.species), myEntry.role].filter(Boolean).join(' · ') || 'your filing'}</span>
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
                <button className={tab === 'comms' ? 'on' : ''} onClick={() => setTab('comms')}>COMMS</button>
              </nav>

              {tab === 'plan' && (
                <div className="aries-form">
                  <div className="fld"><label>DESIGNATION</label><input value={sel.designation} onChange={(e) => update({ designation: e.target.value })} placeholder="Traveler name (First Last)" /></div>
                  <div className="fld">
                    <label>SPECIES</label>
                    <select value={sel.species} onChange={(e) => update({ species: e.target.value })}>
                      <option value="">— select —</option>
                      {SPECIES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </div>
                  {spec && (
                    <div className="fld wide species-note">
                      <div>{spec.note}</div>
                      <div className="species-traits"><b>MODIFIERS:</b> {Object.entries(spec.mods).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(' · ') || 'none'}</div>
                      <div className="species-traits"><b>TRAIT:</b> {spec.restriction}</div>
                    </div>
                  )}
                  <div className="fld">
                    <label>ALLEGIANCE</label>
                    <select value={sel.faction} onChange={(e) => update({ faction: e.target.value, role: '', rank: '' })}>
                      <option value="">— select —</option>
                      {FACTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                    </select>
                  </div>
                  {fac && (
                    <div className="fld">
                      <label>ROLE</label>
                      <select value={sel.role} onChange={(e) => update({ role: e.target.value })}>
                        <option value="">— select —</option>
                        {fac.roles.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  )}
                  {fac?.ranks && (
                    <div className="fld">
                      <label>RANK</label>
                      <select value={sel.rank} onChange={(e) => update({ rank: e.target.value })}>
                        <option value="">— select —</option>
                        {fac.ranks.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  )}
                  <div className="fld"><label>POINT OF ORIGIN</label><input value={sel.origin} onChange={(e) => update({ origin: e.target.value })} placeholder="Home world / district / background" /></div>
                  <div className="fld sm"><label>CLEARANCE TIER</label><input type="number" min="1" max="20" value={sel.tier} onChange={(e) => update({ tier: Number(e.target.value) })} /></div>
                  <div className="aries-scores">
                    <div className="scores-head">ATTRIBUTE ARRAY · base + species → effective (mod)</div>
                    <div className="scores-grid">
                      {ABILITIES.map((k) => {
                        const base = sel.scores[k]
                        const sm = speciesMods[k] || 0
                        const eff = base + sm
                        return (
                          <div key={k} className="score">
                            <div className="score-k">{k}</div>
                            <input type="number" min="1" max="30" value={base} onChange={(e) => updateScore(k, Number(e.target.value))} />
                            <div className="score-spc">{sm !== 0 ? `${sm > 0 ? '+' : ''}${sm} spc` : ' '}</div>
                            <div className="score-total">{eff} <span className="score-abil">({mod(eff)})</span></div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
              {tab === 'manifest' && (
                <div className="aries-form">
                  <div className="fld"><label>DISPOSITION</label><input value={sel.disposition} onChange={(e) => update({ disposition: e.target.value })} placeholder="e.g. Chaotic Good" /></div>
                  <div className="fld wide cyber">
                    <label>CYBERNETICS — CLEARANCE: <span className={'cyber-badge' + (clearance === 'ADVANCED' ? ' adv' : '')}>{clearance}</span></label>
                    <div className="cyber-note">
                      {clearance === 'ADVANCED'
                        ? 'Full-body replacement AUTHORIZED for this station.'
                        : 'Simple enhancements only — full-body replacement requires medical need or government approval.'}
                    </div>
                    <div className="cyber-grid">
                      {(clearance === 'ADVANCED' ? [...SIMPLE_AUGS, ...ADVANCED_AUGS] : SIMPLE_AUGS).map((a) => {
                        const on = (sel.cybernetics || []).includes(a)
                        const advanced = ADVANCED_AUGS.includes(a)
                        return (
                          <button
                            type="button"
                            key={a}
                            className={'cyber-chip' + (on ? ' on' : '') + (advanced ? ' adv' : '')}
                            onClick={() => { const ch = sel.cybernetics || []; update({ cybernetics: on ? ch.filter((x) => x !== a) : [...ch, a] }) }}
                          >{on ? '✓ ' : ''}{a}</button>
                        )
                      })}
                    </div>
                  </div>
                  <div className="fld wide"><label>DECLARED CARGO &amp; EQUIPMENT</label><textarea rows="5" value={sel.cargo} onChange={(e) => update({ cargo: e.target.value })} placeholder="Weapons, kit, contraband…" /></div>
                  <div className="fld wide"><label>DOSSIER / BACKSTORY</label><textarea rows="8" value={sel.dossier} onChange={(e) => update({ dossier: e.target.value })} placeholder="Who is this traveler, and why are they bound for the destination?" /></div>
                </div>
              )}
              {tab === 'destination' && (
                <div className="aries-briefing">
                  <h3>DESTINATION BRIEFING — {SETTING.colony}</h3>
                  <div className="brief-meta">
                    <span>YEAR {SETTING.year}</span>
                    <span>{SETTING.system} · {SETTING.distance}</span>
                    <span>{SETTING.star}</span>
                  </div>
                  <p>
                    <b>{SETTING.capital}</b> is the capital of {SETTING.colony} — the third world colonized by the
                    Republic of Humanity beyond the solar system, founded in {SETTING.founded}. It sits on the Earth-sized terraform moon <b>{SETTING.moon}</b>,
                    in orbit of the vast ringed gas giant <b>{SETTING.giant}</b>, around a {SETTING.star.toLowerCase()}. Home to {SETTING.population} and
                    the only official spaceport on the moon. Common currency: {SETTING.currency}. {SETTING.tagline}
                  </p>
                  <h4>TRAVEL ADVISORY — {ACCORDS.name.toUpperCase()}</h4>
                  <p>
                    {ACCORDS.blurb} <span className="dim">{ACCORDS.where} · {ACCORDS.when}</span>
                  </p>
                  <h4>THE REPUBLIC OF HUMANITY</h4>
                  <p>{REPUBLIC.government} <b>Current executive: {REPUBLIC.director}.</b></p>
                  <ul className="brief-list">
                    {REPUBLIC.colonies.map((c) => <li key={c.name}><b>{c.name}</b> — <span className="dim">{c.note}</span></li>)}
                  </ul>
                  <h4>PRIMARY DISTRICTS</h4>
                  <ul className="brief-list">
                    {DISTRICTS.map((d) => <li key={d.name}><b>{d.name}</b> — <span className="dim">{d.note}</span></li>)}
                  </ul>
                  <h4>KNOWN SPECIES</h4>
                  <ul className="brief-list">
                    {SPECIES.map((s) => <li key={s.id}><b>{s.label}</b> — <span className="dim">{s.note}</span></li>)}
                  </ul>
                  <h4>PERSONS OF NOTE</h4>
                  <ul className="brief-list">
                    {NOTABLES.map((n, i) => <li key={i} className="dim">{n}</li>)}
                  </ul>
                  {chronicle.length > 0 && (
                    <>
                      <h4>ARIES INCIDENT LOG</h4>
                      <ul className="brief-list">
                        {chronicle.map((c) => (
                          <li key={c.id}><b>{c.stardate} — {c.title}</b>{c.body ? <span className="dim"> — {c.body}</span> : null}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
              {tab === 'comms' && <CodexComms sel={sel} isAdmin={isAdmin} />}
            </>
          )}
        </main>
      </div>

      <footer className="aries-foot">
        <span>ARIES ORBITAL AUTHORITY · {SETTING.year} · {SETTING.colony}</span>
        <span className="dim">{isAdmin ? `${roster.length} filing(s) · local registry` : 'one filing per traveler · autosaved'}</span>
      </footer>
    </div>
  )
}
