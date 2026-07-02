import { useState } from 'react'
import { MARKET, JOBS } from '../lore'

const CK = 'aries_darknet_credits'
const SK = 'aries_darknet_stash'

export default function DarknetMarket() {
  const [credits, setCredits] = useState(() => { const v = Number(localStorage.getItem(CK)); return Number.isFinite(v) && v > 0 ? v : 15000 })
  const [stash, setStash] = useState(() => { try { return JSON.parse(localStorage.getItem(SK)) || [] } catch { return [] } })
  const persist = (c, s) => { setCredits(c); setStash(s); try { localStorage.setItem(CK, String(c)); localStorage.setItem(SK, JSON.stringify(s)) } catch { /* quota */ } }
  const buy = (it) => { if (credits < it.price) return; persist(credits - it.price, [...stash, it.name]) }
  const take = (j) => persist(credits + j.pay, stash)
  return (
    <div className="feat">
      <h4>BLACK MARKET · ₡{credits.toLocaleString()}</h4>
      <ul className="feat-list">
        {MARKET.map((it) => (
          <li key={it.name} className="feat-item">
            <div><b>{it.name}</b> — ₡{it.price.toLocaleString()}<div className="feat-note">{it.note}</div></div>
            <button className="feat-btn sm" disabled={credits < it.price} onClick={() => buy(it)}>ACQUIRE</button>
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
