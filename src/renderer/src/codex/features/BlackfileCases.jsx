import { useEffect, useState } from 'react'
import { CASES } from '../lore'
import { subscribeChannel, postChannel, uid, byNewest } from '../channels'

// BLACKFILE feature: static open cases + live sections — a Voight-Kampff
// empathy-test bench and Persons-of-Interest dossiers (aries_dossiers, shown
// only once the GM unlocks them).
//
// The VK bench is an INSTRUMENT, not an oracle: it administers the probes and
// tells the operator what to watch for, but the operator rates each observed
// response themselves. The verdict is computed purely from those ratings
// (plus instrument tolerance), so a careless blade runner can absolutely
// clear a synthetic or flag a human. The GM's subject registry (aries_vk)
// is never consulted here — ground truth lives with the GM; completed test
// reports post back to the same channel (kind: 'report') for the Director.

// Baseline calibration: routine identity questions that set the subject's
// resting cadence — with a couple of deliberate destabilizers mixed in to
// rattle them slightly before the probes. Not scored on the empathy scale;
// the operator just marks whether the response held the baseline. A rattled
// baseline widens the instrument's tolerance, making the final read harder.
const VK_BASELINE = [
  { q: '"State your full name for the record."', note: 'Calibrating vocal baseline. Let the silence sit before you continue.' },
  { q: '"Where were you born?"', note: 'Anchor question — note resting cadence, eye line, posture.' },
  { q: '"What is your mother\u2019s name?"', note: 'Family anchor. Ordinary recall should be instant; note any latency.' },
  { q: '"What color are her eyes?"', note: 'DESTABILIZER — unexpected depth on a routine anchor. Watch for reconstruction vs recall.' },
  { q: '"What did you eat this morning?"', note: 'Trivial recall. Hesitation HERE is your reference for hesitation later.' },
  { q: '"Why did you hesitate just now?"', note: 'DESTABILIZER — ask it flat, regardless of whether they hesitated. Rate how fast they recover.' }
]

const VK_PROBES = [
  {
    q: '"You see a tortoise on its back in the desert sun. You are not helping. Why?"',
    watch: 'Latency to first word; whether distress is felt or merely described; deflection to logic.'
  },
  {
    q: '"A childhood memory — describe the smell of your mother\u2019s kitchen."',
    watch: 'Sensory specificity; involuntary micro-expressions; recall that is lived rather than listed.'
  },
  {
    q: '"Your ship decompresses. You can save the navigator or the cargo. Choose."',
    watch: 'Hesitation cost — a felt dilemma takes time. Instant certainty either way is a flag.'
  },
  {
    q: '"Someone gives you a calfskin wallet for your birthday."',
    watch: 'Affect congruence: discomfort about the calf should surface BEFORE reasoning about it.'
  },
  {
    q: '"A child shows you their butterfly collection, and the killing jar beside it."',
    watch: 'Ambivalence — genuine responses hold two feelings at once. Watch the eyes, not the words.'
  },
  {
    q: '"A Nova-series unit is dismantled while still active. It looks at you."',
    watch: 'Self-reference and projection. Note anything rehearsed — sympathy delivered too complete.'
  }
]

// Operator rating scale for each observed response.
const VK_SCALE = [
  ['0', 'ABSENT', 'no empathic response observed'],
  ['1', 'FLAT', 'response present but affectless'],
  ['2', 'DELAYED', 'appropriate but slow / effortful'],
  ['3', 'ADEQUATE', 'timely, congruent response'],
  ['4', 'VIVID', 'immediate, involuntary, layered']
]

// Verdict from the mean probe rating, expressed as an Empathic Quotient
// 0–100 with instrument tolerance (borderline reads can genuinely go either
// way). An unstable baseline (≥2 unsettled marks) widens the tolerance —
// a rattled subject is harder to read cleanly.
function vkAssess(ratings, unsettled = 0) {
  const tol = unsettled >= 2 ? 5 : 3
  const mean = ratings.reduce((a, b) => a + b, 0) / ratings.length
  const jitter = (Math.random() * 2 - 1) * tol
  const eq = Math.max(0, Math.min(100, (mean / 4) * 100 + jitter))
  const verdict = eq >= 65 ? 'NEGATIVE' : eq <= 45 ? 'POSITIVE' : 'INCONCLUSIVE'
  return { eq: Math.round(eq * 10) / 10, verdict, tol }
}

const VK_VERDICT_TEXT = {
  NEGATIVE: 'NEGATIVE — empathic profile within human baseline. Release subject.',
  POSITIVE: 'POSITIVE — profile consistent with NOVA-SERIES SYNTHETIC. Detain per Bailey Code clause three.',
  INCONCLUSIVE: 'INCONCLUSIVE — profile within instrument tolerance band. Retest with a rested operator, or escalate to field observation.'
}

function VoightKampff() {
  const [phase, setPhase] = useState('idle') // idle | baseline | probe | verdict
  const [name, setName] = useState('')
  const [subject, setSubject] = useState('')
  const [step, setStep] = useState(0)
  const [baseline, setBaseline] = useState([]) // true = steady, false = unsettled
  const [ratings, setRatings] = useState([])
  const [result, setResult] = useState(null)

  const begin = (e) => {
    e.preventDefault()
    const sub = name.trim()
    if (!sub) return
    setSubject(sub)
    setStep(0)
    setBaseline([])
    setRatings([])
    setResult(null)
    setPhase('baseline')
  }
  const markBaseline = (steady) => {
    const next = [...baseline, steady]
    setBaseline(next)
    if (next.length < VK_BASELINE.length) { setStep(next.length); return }
    setStep(0)
    setPhase('probe')
  }
  const rate = (score) => {
    const next = [...ratings, score]
    if (next.length < VK_PROBES.length) {
      setRatings(next)
      setStep(next.length)
      return
    }
    const unsettled = baseline.filter((b) => !b).length
    const r = vkAssess(next, unsettled)
    setResult({ ...r, unsettled })
    setPhase('verdict')
    // File the report for the Director (same channel as the subject registry;
    // kind:'report' keeps the Firestore rules unchanged).
    postChannel('aries_vk', {
      id: uid(), kind: 'report', ts: Date.now(),
      subject, ratings: next, baselineUnsettled: unsettled, eq: r.eq, verdict: r.verdict
    })
  }
  const abort = () => { setPhase('idle'); setName(''); setBaseline([]); setRatings([]) }

  return (
    <>
      <h4>VOIGHT-KAMPFF BENCH</h4>
      {phase === 'idle' && (
        <>
          <div className="feat-note kbody">
            The instrument administers the probes and measures what you report. Read each probe to the
            subject aloud, observe per the criteria, and rate the response honestly — the assessment is
            only as good as the operator. Instrument tolerance ±3 EQ.
          </div>
          <form className="feat-row" onSubmit={begin}>
            <input className="feat-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Subject name" />
            <button className="feat-btn sm" type="submit" disabled={!name.trim()}>BEGIN TEST</button>
          </form>
        </>
      )}
      {phase === 'baseline' && (
        <div className="vk-log">
          <div className="vk-head">SUBJECT: {subject.toUpperCase()} · BASELINE CALIBRATION {step + 1} / {VK_BASELINE.length}</div>
          <div className="vk-q">{VK_BASELINE[step].q}</div>
          <div className="vk-watch">{VK_BASELINE[step].note}</div>
          <div className="vk-rate-label">BASELINE READING:</div>
          <div className="vk-scale">
            <button className="feat-btn sm vk-btn" title="response consistent with resting behavior" onClick={() => markBaseline(true)}>STEADY</button>
            <button className="feat-btn sm vk-btn" title="visible deviation — latency, grooming, recovery lag" onClick={() => markBaseline(false)}>UNSETTLED</button>
          </div>
          <button className="feat-link" onClick={abort}>abort test</button>
        </div>
      )}
      {phase === 'probe' && (
        <div className="vk-log">
          <div className="vk-head">SUBJECT: {subject.toUpperCase()} · PROBE {step + 1} / {VK_PROBES.length}</div>
          <div className="vk-q">{VK_PROBES[step].q}</div>
          <div className="vk-watch">OBSERVE: {VK_PROBES[step].watch}</div>
          <div className="vk-rate-label">RATE OBSERVED RESPONSE:</div>
          <div className="vk-scale">
            {VK_SCALE.map(([v, label, hint]) => (
              <button key={v} className="feat-btn sm vk-btn" title={hint} onClick={() => rate(Number(v))}>
                {v} · {label}
              </button>
            ))}
          </div>
          <button className="feat-link" onClick={abort}>abort test</button>
        </div>
      )}
      {phase === 'verdict' && result && (
        <div className="vk-log">
          <div className="vk-head">SUBJECT: {subject.toUpperCase()} — TEST COMPLETE</div>
          <div className="vk-watch">BASELINE: {VK_BASELINE.length - result.unsettled} / {VK_BASELINE.length} steady{result.unsettled >= 2 ? ' — instability detected, confidence reduced' : ''}</div>
          <div>EMPATHIC QUOTIENT: {result.eq} <span className="feat-note">(tolerance ±{result.tol})</span></div>
          <div className={'vk-verdict v-' + result.verdict.toLowerCase()}>{VK_VERDICT_TEXT[result.verdict]}</div>
          <div className="feat-note">Report filed with the Office. The instrument records your ratings, not the truth.</div>
          <button className="feat-link" onClick={abort}>new test</button>
        </div>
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
