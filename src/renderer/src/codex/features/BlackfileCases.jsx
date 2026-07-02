import { useEffect, useRef, useState } from 'react'
import { CASES } from '../lore'
import { subscribeChannel, byNewest } from '../channels'

// BLACKFILE feature: static open cases + two live sections fed by the GM
// Director console — a Voight-Kampff empathy-test bench (subjects registered
// under aries_vk) and Persons-of-Interest dossiers (aries_dossiers, shown
// only once the GM unlocks them).

const VK_PROBES = [
  'Baseline calibration — resting response…',
  'PROBE 1: "You see a tortoise on its back in the desert sun. You are not helping. Why?"',
  'PROBE 2: "A childhood memory — describe the smell of your mother’s kitchen."',
  'PROBE 3: "Your ship decompresses. You can save the navigator or the cargo. Choose."',
  'PROBE 4: "Someone gives you a calfskin wallet for your birthday."',
  'Cross-referencing pupil latency, capillary response, affect timing…'
]

function VoightKampff() {
  const [subjects, setSubjects] = useState([])
  const [name, setName] = useState('')
  const [lines, setLines] = useState([])
  const [running, setRunning] = useState(false)
  const timers = useRef([])
  useEffect(() => subscribeChannel('aries_vk', setSubjects), [])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const run = (e) => {
    e.preventDefault()
    const subject = name.trim()
    if (!subject || running) return
    setRunning(true)
    setLines([`SUBJECT: ${subject.toUpperCase()} — commencing Voight-Kampff sequence.`])
    timers.current.forEach(clearTimeout)
    timers.current = VK_PROBES.map((p, i) =>
      setTimeout(() => setLines((ls) => [...ls, p]), 900 * (i + 1))
    )
    timers.current.push(setTimeout(() => {
      const hit = subjects.find((s) => s.name.trim().toLowerCase() === subject.toLowerCase())
      const verdict = !hit
        ? 'RESULT: INCONCLUSIVE — subject not on file. Field observation recommended.'
        : hit.android
          ? 'RESULT: POSITIVE — response profile consistent with NOVA-SERIES SYNTHETIC. Detain per Bailey Code clause three.'
          : 'RESULT: NEGATIVE — human baseline within tolerance. Release subject.'
      setLines((ls) => [...ls, verdict])
      setRunning(false)
    }, 900 * (VK_PROBES.length + 1)))
  }

  return (
    <>
      <h4>VOIGHT-KAMPFF BENCH</h4>
      <form className="feat-row" onSubmit={run}>
        <input className="feat-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject name" />
        <button className="feat-btn sm" type="submit" disabled={running || !name.trim()}>{running ? 'TESTING…' : 'RUN TEST'}</button>
      </form>
      {lines.length > 0 && (
        <div className="vk-log">{lines.map((l, i) => <div key={i}>{l}</div>)}</div>
      )}
    </>
  )
}

export default function BlackfileCases() {
  const [open, setOpen] = useState(null)
  const [dossiers, setDossiers] = useState([])
  const [openD, setOpenD] = useState(null)
  useEffect(() => subscribeChannel('aries_dossiers', (l) => setDossiers(byNewest(l).filter((d) => d.unlocked))), [])
  return (
    <div className="feat">
      <h4>OPEN CASE FILES</h4>
      <ul className="feat-list">
        {CASES.map((c) => (
          <li key={c.id} className="feat-item col">
            <div className="case-row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <span><b>{c.id}</b> · {c.title}</span>
              <span className={'case-status s-' + c.status.toLowerCase()}>{c.status}</span>
            </div>
            {open === c.id && <div className="feat-note">{c.detail}</div>}
          </li>
        ))}
      </ul>
      {dossiers.length > 0 && (
        <>
          <h4>PERSONS OF INTEREST — CLEARED FOR YOUR EYES</h4>
          <ul className="feat-list">
            {dossiers.map((d) => (
              <li key={d.id} className="feat-item col">
                <div className="case-row" onClick={() => setOpenD(openD === d.id ? null : d.id)}>
                  <span><b>{d.name}</b></span>
                  <span className="feat-link">{openD === d.id ? '−' : '+'}</span>
                </div>
                {openD === d.id && <div className="feat-note kbody">{d.body}</div>}
              </li>
            ))}
          </ul>
        </>
      )}
      <VoightKampff />
    </div>
  )
}
