import { useEffect, useRef, useState } from 'react'

// ~15s retro-future high-security cold boot for the ARIES window. 70s mainframe
// aesthetic, stark orange/white. Lines reveal sequentially; ENTER/ESC skips.
const LINES = [
  { t: 'ARIES ORBITAL AUTHORITY', cls: 'hdr' },
  { t: 'MU/TH/UR-7 SECURE MAINFRAME   ·   rev 7.74', cls: 'sub' },
  { t: '========================================', cls: 'rule' },
  { t: '> POWER-ON SELF TEST ............... OK', cls: 'ok' },
  { t: '> CORE MEMORY 000640K .............. OK', cls: 'ok' },
  { t: '> FERRITE CACHE ................... OK', cls: 'ok' },
  { t: '> CRYO-TAPE SUBSYSTEM ............. ONLINE', cls: 'ok' },
  { t: '> REACTION-CONTROL BUS ............ NOMINAL', cls: 'ok' },
  { t: '> QUANTUM LATTICE CLOCK ........... SYNC', cls: 'ok' },
  { t: '> ANSIBLE UPLINK ................. ACQUIRING', cls: '' },
  { t: '> ANSIBLE UPLINK ................. LOCKED', cls: 'ok' },
  { t: '> STELLAR CARTOGRAPHY DB .......... MOUNTED', cls: 'ok' },
  { t: '> SECURITY LATTICE ............... ARMED', cls: 'ok' },
  { t: '> BIOMETRIC GATE ................. VERIFIED', cls: 'ok' },
  { t: '> CLEARANCE ...................... TRAVELER / TIER-III', cls: 'ok' },
  { t: '> STARDATE ....................... 3526 A.D.', cls: 'ok' },
  { t: '> DESTINATION .................... NEW CARTHAGE · GAEA PRIME', cls: 'ok' },
  { t: '----------------------------------------', cls: 'rule' },
  { t: '   ** RESTRICTED SYSTEM **', cls: 'warn' },
  { t: '   Unauthorized filing is a Class-VII offense', cls: 'warn' },
  { t: '   under the Orion Compact, Art. 12.', cls: 'warn' },
  { t: '----------------------------------------', cls: 'rule' },
  { t: '> DECRYPTING TRAVEL REGISTRY ...... 100%', cls: 'ok' },
  { t: '> LOADING FILING PROTOCOLS ........ DONE', cls: 'ok' },
  { t: '> INITIALIZING PLAN INTAKE ........ DONE', cls: 'ok' },
  { t: '', cls: '' },
  { t: 'CLEARANCE GRANTED', cls: 'grant' },
  { t: 'WELCOME, TRAVELER.', cls: 'grant' },
  { t: 'INTERSTELLAR TRAVEL PLAN FILING SYSTEM', cls: 'grant' }
]

export default function CodexBoot({ onDone }) {
  const [n, setN] = useState(0)
  const doneRef = useRef(false)

  useEffect(() => {
    const finish = () => { if (!doneRef.current) { doneRef.current = true; onDone() } }
    const iv = setInterval(() => setN((x) => (x < LINES.length ? x + 1 : x)), 520)
    const done = setTimeout(finish, 15000)
    const skip = (e) => { if (e.key === 'Enter' || e.key === 'Escape') finish() }
    window.addEventListener('keydown', skip)
    return () => { clearInterval(iv); clearTimeout(done); window.removeEventListener('keydown', skip) }
  }, [onDone])

  return (
    <div className="aries-boot">
      <div className="aries-scanlines" />
      <pre className="aries-boot-scr">
        {LINES.slice(0, n).map((l, i) => <div key={i} className={l.cls}>{l.t || ' '}</div>)}
        <span className="aries-cursor">▊</span>
      </pre>
      <div className="aries-skip">▸ press ENTER to skip</div>
    </div>
  )
}
