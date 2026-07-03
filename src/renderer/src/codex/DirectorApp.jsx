import { useEffect, useRef, useState } from 'react'
import { FACTIONS, FACTION_TERMINALS } from './lore'
import { ADMIN_PIN } from './pins'
import { subscribeChannel, postChannel, removeChannel, uid, byNewest, balanceOf, caesar } from './channels'
import './codex.css'

// GM Director Console (route #director, opened by `aries system direct`,
// admin-PIN gated). One window to run the live game: NewsNet, per-org
// bulletins, NPC messaging, the credit ledger, alert/intrusion events,
// cipher intercepts, VK subjects + dossiers, and the campaign chronicle.
// Everything posts through channels.js — the same surface the future
// AI-faction layer will use.

const TABS = [
  ['news', 'NEWS'], ['bulletins', 'BULLETINS'], ['mail', 'MESSAGES'], ['ledger', 'LEDGER'],
  ['events', 'EVENTS'], ['intercepts', 'INTERCEPTS'], ['assets', 'ASSETS'], ['chronicle', 'CHRONICLE']
]
const FACTION_OPTS = [['ALL', 'ALL ORGS'], ...FACTIONS.map((f) => [f.id, FACTION_TERMINALS[f.id]?.codename || f.label])]

function useChannel(key) {
  const [list, setList] = useState([])
  useEffect(() => subscribeChannel(key, (l) => setList(byNewest(l))), [key])
  return list
}

const when = (ts) => (ts ? new Date(ts).toLocaleTimeString() : '')

function Row({ head, sub, onDelete, children }) {
  return (
    <li className="feat-item col">
      <div className="case-row">
        <span><b>{head}</b>{sub ? <span className="dim"> — {sub}</span> : null}</span>
        {onDelete && <span className="feat-link" onClick={onDelete}>✕</span>}
      </div>
      {children}
    </li>
  )
}

function NewsTab() {
  const news = useChannel('aries_news')
  const [headline, setHeadline] = useState('')
  const [priority, setPriority] = useState('ROUTINE')
  const post = (e) => {
    e.preventDefault()
    if (!headline.trim()) return
    postChannel('aries_news', { id: uid(), ts: Date.now(), headline: headline.trim(), priority })
    setHeadline('')
  }
  return (
    <>
      <form className="dir-form" onSubmit={post}>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option>ROUTINE</option><option>PRIORITY</option><option>FLASH</option>
        </select>
        <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline — appears on every terminal's NewsNet crawl" />
        <button type="submit">TRANSMIT</button>
      </form>
      <ul className="feat-list">
        {news.map((n) => (
          <Row key={n.id} head={`[${n.priority}] ${n.headline}`} sub={when(n.ts)} onDelete={() => removeChannel('aries_news', n.id)} />
        ))}
      </ul>
    </>
  )
}

function BulletinsTab() {
  const bulletins = useChannel('aries_bulletins')
  const [faction, setFaction] = useState('marines')
  const [from, setFrom] = useState('')
  const [body, setBody] = useState('')
  const post = (e) => {
    e.preventDefault()
    if (!body.trim()) return
    const sender = from.trim() || (FACTION_TERMINALS[faction]?.codename || 'ARIES') + ' CONTROL'
    postChannel('aries_bulletins', { id: uid(), ts: Date.now(), faction, from: sender, body: body.trim() })
    setBody('')
  }
  return (
    <>
      <form className="dir-form col" onSubmit={post}>
        <div className="dir-row">
          <select value={faction} onChange={(e) => setFaction(e.target.value)}>
            {FACTION_OPTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From (default: org control)" />
        </div>
        <textarea rows="3" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Bulletin — appears in that org terminal's TRAFFIC tab" />
        <button type="submit">POST BULLETIN</button>
      </form>
      <ul className="feat-list">
        {bulletins.map((b) => (
          <Row key={b.id} head={`${FACTION_OPTS.find(([id]) => id === b.faction)?.[1] || b.faction} · ${b.from}`} sub={when(b.ts)} onDelete={() => removeChannel('aries_bulletins', b.id)}>
            <div className="feat-note kbody">{b.body}</div>
          </Row>
        ))}
      </ul>
    </>
  )
}

function MailTab() {
  const mail = useChannel('aries_mail')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [body, setBody] = useState('')
  const post = (e) => {
    e.preventDefault()
    if (!body.trim() || !from.trim()) return
    postChannel('aries_mail', { id: uid(), ts: Date.now(), from: from.trim(), to: to.trim() || 'ALL', body: body.trim() })
    setBody('')
  }
  return (
    <>
      <form className="dir-form col" onSubmit={post}>
        <div className="dir-row">
          <input value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From (any NPC: ANONYMOUS, ELIJAH BAILEY…)" />
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To (traveler designation, or ALL)" />
        </div>
        <textarea rows="3" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message — delivered to that traveler's Codex COMMS tab" />
        <button type="submit">SEND</button>
      </form>
      <ul className="feat-list">
        {mail.map((m) => (
          <Row key={m.id} head={`${m.from} → ${m.to}`} sub={when(m.ts)} onDelete={() => removeChannel('aries_mail', m.id)}>
            <div className="feat-note kbody">{m.body}</div>
          </Row>
        ))}
      </ul>
    </>
  )
}

function LedgerTab() {
  const ledger = useChannel('aries_ledger')
  const [account, setAccount] = useState('')
  const [delta, setDelta] = useState('')
  const [memo, setMemo] = useState('')
  const accounts = [...new Set(ledger.map((t) => (t.account || '').trim()).filter(Boolean))]
  const post = (e) => {
    e.preventDefault()
    const d = Number(delta)
    if (!account.trim() || !d) return
    postChannel('aries_ledger', { id: uid(), ts: Date.now(), account: account.trim(), delta: d, memo: memo.trim() })
    setDelta(''); setMemo('')
  }
  return (
    <>
      <form className="dir-form" onSubmit={post}>
        <input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="Account (traveler designation)" />
        <input value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="±₡ (e.g. 5000 or -1200)" style={{ maxWidth: 140 }} />
        <input value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Memo" />
        <button type="submit">POST</button>
      </form>
      {accounts.length > 0 && (
        <div className="dir-balances">
          {accounts.map((a) => <span key={a}><b>{a}</b>: ₡{balanceOf(ledger, a).toLocaleString()}</span>)}
        </div>
      )}
      <ul className="feat-list">
        {ledger.map((t) => (
          <Row key={t.id} head={`${t.account} ${t.delta >= 0 ? '+' : ''}₡${Number(t.delta).toLocaleString()}`} sub={`${t.memo || ''} · ${when(t.ts)}`} onDelete={() => removeChannel('aries_ledger', t.id)} />
        ))}
      </ul>
    </>
  )
}

function EventsTab() {
  const events = useChannel('aries_events')
  const [target, setTarget] = useState('ALL')
  const [body, setBody] = useState('')
  const alerts = events.filter((e) => e.kind === 'alert')
  const level = alerts[0]?.level || 'GREEN'
  const setLevel = (lv) => postChannel('aries_events', { id: uid(), ts: Date.now(), kind: 'alert', level: lv })
  const intrude = (e) => {
    e.preventDefault()
    if (!body.trim()) return
    postChannel('aries_events', { id: uid(), ts: Date.now(), kind: 'intrusion', target, body: body.trim() })
    setBody('')
  }
  return (
    <>
      <div className="dir-form">
        <span className="dim">COLONY ALERT: <b>{level}</b></span>
        {['GREEN', 'AMBER', 'RED'].map((lv) => (
          <button key={lv} className={level === lv ? 'on' : ''} onClick={() => setLevel(lv)}>{lv}</button>
        ))}
      </div>
      <form className="dir-form col" onSubmit={intrude}>
        <div className="dir-row">
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {FACTION_OPTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <span className="dim">TERMINAL INTRUSION — hijacks the targeted org terminals for ~10s</span>
        </div>
        <textarea rows="3" value={body} onChange={(e) => setBody(e.target.value)} placeholder={'Intrusion payload, one line per row\ne.g.  WE SEE YOU\\nTHE ACCORDS WILL BURN'} />
        <button type="submit">TRIGGER INTRUSION</button>
      </form>
      <ul className="feat-list">
        {events.map((ev) => (
          <Row key={ev.id} head={ev.kind === 'alert' ? `ALERT → ${ev.level}` : `INTRUSION → ${ev.target}`} sub={when(ev.ts)} onDelete={() => removeChannel('aries_events', ev.id)}>
            {ev.body ? <div className="feat-note kbody">{ev.body}</div> : null}
          </Row>
        ))}
      </ul>
    </>
  )
}

function InterceptsTab() {
  const intercepts = useChannel('aries_intercepts')
  const [label, setLabel] = useState('')
  const [target, setTarget] = useState('ALL')
  const [shift, setShift] = useState(3)
  const [plain, setPlain] = useState('')
  const cipherText = caesar(plain, Number(shift) || 0)
  const post = (e) => {
    e.preventDefault()
    if (!plain.trim()) return
    postChannel('aries_intercepts', {
      id: uid(), ts: Date.now(), label: label.trim() || 'UNIDENTIFIED SIGNAL',
      targets: [target], cipher: 'caesar', shift: Number(shift) || 0, text: caesar(plain.trim(), Number(shift) || 0)
    })
    setPlain('')
  }
  return (
    <>
      <form className="dir-form col" onSubmit={post}>
        <div className="dir-row">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Signal label (e.g. ENCRYPTED BURST — CAPITAL DISTRICT)" />
          <select value={target} onChange={(e) => setTarget(e.target.value)}>
            {FACTION_OPTS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
          </select>
          <input value={shift} onChange={(e) => setShift(e.target.value)} placeholder="Shift" style={{ maxWidth: 70 }} />
        </div>
        <textarea rows="3" value={plain} onChange={(e) => setPlain(e.target.value)} placeholder="Plaintext — encrypted with a Caesar shift before posting. Players decode by hand (BLACKFILE teaches the method)." />
        {plain.trim() && <div className="feat-note kbody dim">CIPHERTEXT: {cipherText}</div>}
        <button type="submit">POST INTERCEPT</button>
      </form>
      <ul className="feat-list">
        {intercepts.map((ic) => (
          <Row key={ic.id} head={`${ic.label} → ${(ic.targets || []).join(', ')}`} sub={`shift ${ic.shift} · ${when(ic.ts)}`} onDelete={() => removeChannel('aries_intercepts', ic.id)}>
            <div className="feat-note kbody">{ic.text}</div>
            <div className="feat-note kbody dim">DECODED: {caesar(ic.text || '', -(ic.shift || 0))}</div>
          </Row>
        ))}
      </ul>
    </>
  )
}

function AssetsTab() {
  const vkAll = useChannel('aries_vk')
  const vk = vkAll.filter((s) => s.kind !== 'report')
  const reports = vkAll.filter((s) => s.kind === 'report')
  const truthOf = (subject) => vk.find((s) => s.name.trim().toLowerCase() === (subject || '').trim().toLowerCase())
  const dossiers = useChannel('aries_dossiers')
  const [name, setName] = useState('')
  const [android, setAndroid] = useState(false)
  const [dName, setDName] = useState('')
  const [dBody, setDBody] = useState('')
  const addVk = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    postChannel('aries_vk', { id: uid(), ts: Date.now(), name: name.trim(), android })
    setName(''); setAndroid(false)
  }
  const addDossier = (e) => {
    e.preventDefault()
    if (!dName.trim()) return
    postChannel('aries_dossiers', { id: uid(), ts: Date.now(), name: dName.trim(), body: dBody.trim(), unlocked: false })
    setDName(''); setDBody('')
  }
  return (
    <>
      <h4>VOIGHT-KAMPFF SUBJECTS</h4>
      <form className="dir-form" onSubmit={addVk}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject name (as players will type it)" />
        <label className="dim"><input type="checkbox" checked={android} onChange={(e) => setAndroid(e.target.checked)} /> ANDROID</label>
        <button type="submit">REGISTER</button>
      </form>
      <ul className="feat-list">
        {vk.map((s) => (
          <Row key={s.id} head={s.name} sub={s.android ? 'ANDROID' : 'HUMAN'} onDelete={() => removeChannel('aries_vk', s.id)} />
        ))}
      </ul>
      {reports.length > 0 && (
        <>
          <h4>VK TEST REPORTS (operator-scored — truth shown for your eyes)</h4>
          <ul className="feat-list">
            {reports.map((r) => {
              const t = truthOf(r.subject)
              const actual = t ? (t.android ? 'ANDROID' : 'HUMAN') : 'not on file'
              const hit = t ? ((r.verdict === 'POSITIVE') === !!t.android && r.verdict !== 'INCONCLUSIVE' ? '✓ correct' : r.verdict === 'INCONCLUSIVE' ? '— undecided' : '✗ WRONG') : ''
              return (
                <Row key={r.id} head={`${r.subject} → ${r.verdict} (EQ ${r.eq})`} sub={`actual: ${actual} ${hit} · ratings ${Array.isArray(r.ratings) ? r.ratings.join('') : ''}${r.baselineUnsettled != null ? ` · baseline ${r.baselineUnsettled} unsettled` : ''} · ${when(r.ts)}`} onDelete={() => removeChannel('aries_vk', r.id)} />
              )
            })}
          </ul>
        </>
      )}
      <h4>DOSSIERS (BLACKFILE)</h4>
      <form className="dir-form col" onSubmit={addDossier}>
        <input value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Person of interest" />
        <textarea rows="3" value={dBody} onChange={(e) => setDBody(e.target.value)} placeholder="Dossier contents (players see it once unlocked)" />
        <button type="submit">FILE DOSSIER</button>
      </form>
      <ul className="feat-list">
        {dossiers.map((d) => (
          <Row key={d.id} head={d.name} sub={d.unlocked ? 'UNLOCKED' : 'LOCKED'} onDelete={() => removeChannel('aries_dossiers', d.id)}>
            <div className="feat-note kbody">{d.body}</div>
            <div className="feat-link" onClick={() => postChannel('aries_dossiers', { ...d, unlocked: !d.unlocked })}>
              {d.unlocked ? 'LOCK' : 'UNLOCK FOR PLAYERS'}
            </div>
          </Row>
        ))}
      </ul>
    </>
  )
}

function ChronicleTab() {
  const chronicle = useChannel('aries_chronicle')
  const [stardate, setStardate] = useState('3526.')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const post = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    postChannel('aries_chronicle', { id: uid(), ts: Date.now(), stardate: stardate.trim(), title: title.trim(), body: body.trim() })
    setTitle(''); setBody('')
  }
  return (
    <>
      <form className="dir-form col" onSubmit={post}>
        <div className="dir-row">
          <input value={stardate} onChange={(e) => setStardate(e.target.value)} placeholder="Stardate" style={{ maxWidth: 120 }} />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Incident title (session recap entry)" />
        </div>
        <textarea rows="4" value={body} onChange={(e) => setBody(e.target.value)} placeholder="ARIES incident report — players read these in the Codex Destination Briefing" />
        <button type="submit">FILE REPORT</button>
      </form>
      <ul className="feat-list">
        {chronicle.map((c) => (
          <Row key={c.id} head={`${c.stardate} · ${c.title}`} sub={when(c.ts)} onDelete={() => removeChannel('aries_chronicle', c.id)}>
            <div className="feat-note kbody">{c.body}</div>
          </Row>
        ))}
      </ul>
    </>
  )
}

export default function DirectorApp() {
  const [phase, setPhase] = useState('gate')
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const [tab, setTab] = useState('news')
  const inputRef = useRef(null)
  useEffect(() => { requestAnimationFrame(() => inputRef.current?.focus()) }, [])

  if (phase === 'gate') {
    const submit = (e) => {
      e?.preventDefault()
      if (pin.trim() === ADMIN_PIN) setPhase('console')
      else { setErr(true); setPin('') }
    }
    return (
      <div className="org-gate fs-director" style={{ '--f-accent': '#e8b64c', '--f-bg': '#12100a', '--f-ink': '#f2e9cf' }}>
        <div className="aries-scanlines" />
        <div className="og-code">DIRECTOR</div>
        <div className="og-org">ARIES CAMPAIGN CONTROL</div>
        <form onSubmit={submit} className={'og-form' + (err ? ' shake' : '')}>
          <input ref={inputRef} type="password" inputMode="numeric" className="og-pin" value={pin} maxLength={12} placeholder="• • • • • •" onChange={(e) => { setPin(e.target.value); setErr(false) }} />
          <button className="og-go" type="submit">AUTHENTICATE</button>
        </form>
        <div className="og-label">{err ? 'ACCESS DENIED' : 'DIRECTOR AUTH — ADMIN PIN'}</div>
      </div>
    )
  }

  return (
    <div className="fterm fs-director" style={{ '--f-accent': '#e8b64c', '--f-bg': '#12100a', '--f-ink': '#f2e9cf' }}>
      <div className="aries-scanlines" />
      <header className="fterm-head">
        <span className="fterm-name">DIRECTOR</span>
        <span className="fterm-org">ARIES CAMPAIGN CONTROL · GM EYES ONLY</span>
      </header>
      <nav className="fterm-tabs">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </nav>
      <div className="fterm-body">
        {tab === 'news' && <NewsTab />}
        {tab === 'bulletins' && <BulletinsTab />}
        {tab === 'mail' && <MailTab />}
        {tab === 'ledger' && <LedgerTab />}
        {tab === 'events' && <EventsTab />}
        {tab === 'intercepts' && <InterceptsTab />}
        {tab === 'assets' && <AssetsTab />}
        {tab === 'chronicle' && <ChronicleTab />}
      </div>
    </div>
  )
}
