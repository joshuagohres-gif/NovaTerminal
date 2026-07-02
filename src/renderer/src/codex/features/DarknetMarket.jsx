import { useEffect, useState } from 'react'
import { MARKET, JOBS } from '../lore'
import { subscribeChannel, postChannel, uid, balanceOf } from '../channels'

const CK = 'aries_darknet_credits'
const SK = 'aries_darknet_stash'
const IK = 'aries_ledger_id'

// DARKNET market. If the operator links a ledger ID (their traveler
// designation), purchases and job payouts post to the central credit ledger —
// the same one the GM and the Codex COMMS tab see. Otherwise it falls back to
// the old per-window local credits.
export default function DarknetMarket() {
  const [ledger, setLedger] = useState([])
  const [ledgerId, setLedgerId] = useState(() => localStorage.getItem(IK) || '')
  const [idInput, setIdInput] = useState('')
  const [credits, setCredits] = useState(() => { const v = Number(localStorage.getItem(CK)); return Number.isFinite(v) && v > 0 ? v : 15000 })
  const [stash, setStash] = useState(() => { try { return JSON.parse(localStorage.getItem(SK)) || [] } catch { return [] } })
  useEffect(() => subscribeChannel('aries_ledger', setLedger), [])

  const linked = !!ledgerId.trim()
  const balance = linked ? balanceOf(ledger, ledgerId) : credits

  const persistLocal = (c, s) => { setCredits(c); setStash(s); try { localStorage.setItem(CK, String(c)); localStorage.setItem(SK, JSON.stringify(s)) } catch { /* quota */ } }
  const saveStash = (s) => { setStash(s); try { localStorage.setItem(SK, JSON.stringify(s)) } catch { /* quota */ } }
  const link = (e) => {
    e.preventDefault()
    const v = idInput.trim()
    if (!v) return
    setLedgerId(v); try { localStorage.setItem(IK, v) } catch { /* quota */ }
  }
  const unlink = () => { setLedgerId(''); try { localStorage.removeItem(IK) } catch { /* quota */ } }

  const buy = (it) => {
    if (balance < it.price) return
    if (linked) {
      postChannel('aries_ledger', { id: uid(), ts: Date.now(), account: ledgerId.trim(), delta: -it.price, memo: 'DARKNET: ' + it.name })
      saveStash([...stash, it.name])
    } else persistLocal(credits - it.price, [...stash, it.name])
  }
  const take = (j) => {
    if (linked) postChannel('aries_ledger', { id: uid(), ts: Date.now(), account: ledgerId.trim(), delta: j.pay, memo: 'DARKNET JOB: ' + j.title })
    else persistLocal(credits + j.pay, stash)
  }

  return (
    <div className="feat">
      <h4>BLACK MARKET · ₡{balance.toLocaleString()}{linked ? <span className="feat-note"> · ledger: {ledgerId} <button className="feat-link" onClick={unlink}>unlink</button></span> : null}</h4>
      {!linked && (
        <form className="feat-row" onSubmit={link}>
          <input className="feat-input" value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="Link ledger ID (your traveler designation) — optional" />
          <button className="feat-btn sm" type="submit" disabled={!idInput.trim()}>LINK</button>
        </form>
      )}
      <ul className="feat-list">
        {MARKET.map((it) => (
          <li key={it.name} className="feat-item">
            <div><b>{it.name}</b> — ₡{it.price.toLocaleString()}<div className="feat-note">{it.note}</div></div>
            <button className="feat-btn sm" disabled={balance < it.price} onClick={() => buy(it)}>ACQUIRE</button>
          </li>
        ))}
      </ul>
      <h4>JOB CONTRACTS</h4>
      <ul className="feat-list">
        {JOBS.map((j) => (
          <li key={j.title} className="feat-item">
            <div><b>{j.title}</b> — ₡{j.pay.toLocaleString()} <span className={'risk r-' + j.risk.toLowerCase()}>{j.risk}</span></div>
            <button className="feat-btn sm" onClick={() => take(j)}>TAKE JOB</button>
          </li>
        ))}
      </ul>
      {stash.length > 0 && <div className="feat-note">STASH: {stash.join(', ')}</div>}
    </div>
  )
}
