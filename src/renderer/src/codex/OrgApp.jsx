import { useEffect, useRef, useState } from 'react'
import { factionById, factionTerminal, FACTION_BOOTS } from './lore'
import { ORG_PINS, ADMIN_PIN } from './pins'
import FactionTerminal from './FactionTerminal'
import OrgBoot from './OrgBoot'
import './codex.css'

// Standalone org-terminal window (route #org-<faction> or #orgcmd-<faction>).
// Launched by the org's shell command (e.g. `fleetnet connect` / `fleetnet
// command`). Normal access needs the org PIN; command mode needs the admin PIN.
export default function OrgApp({ factionId, commandMode }) {
  const faction = factionById(factionId)
  const t = faction ? factionTerminal(factionId) : null
  const [phase, setPhase] = useState('gate') // gate | boot | terminal
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => { requestAnimationFrame(() => inputRef.current?.focus()) }, [])

  if (!faction || !t) {
    return <div className="fterm"><div className="fterm-body">UNKNOWN TERMINAL.</div></div>
  }

  const style = { '--f-accent': t.accent, '--f-bg': t.bg, '--f-ink': t.ink }
  const fsClass = 'fs-' + factionId

  if (phase === 'terminal') return <FactionTerminal faction={faction} commandMode={commandMode} />
  if (phase === 'boot') {
    return <OrgBoot lines={FACTION_BOOTS[factionId] || [t.codename]} style={style} className={fsClass} onDone={() => setPhase('terminal')} />
  }

  const expected = commandMode ? ADMIN_PIN : ORG_PINS[factionId]
  const submit = (e) => {
    e?.preventDefault()
    if (pin.trim() === expected) setPhase('boot')
    else { setErr(true); setPin('') }
  }

  return (
    <div className={'org-gate ' + fsClass} style={style}>
      <div className="aries-scanlines" />
      <div className="og-code">{t.codename}</div>
      <div className="og-org">{faction.label}</div>
      <form onSubmit={submit} className={'og-form' + (err ? ' shake' : '')}>
        <input
          ref={inputRef}
          type="password"
          inputMode="numeric"
          className="og-pin"
          value={pin}
          maxLength={12}
          placeholder="• • • • • •"
          onChange={(e) => { setPin(e.target.value); setErr(false) }}
        />
        <button className="og-go" type="submit">CONNECT</button>
      </form>
      <div className="og-label">{err ? 'ACCESS DENIED' : commandMode ? 'COMMAND AUTH — ADMIN PIN' : 'ORG PIN REQUIRED'}</div>
    </div>
  )
}
