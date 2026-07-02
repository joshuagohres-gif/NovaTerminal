import { useEffect, useState } from 'react'
import { subscribeChannel, postChannel, uid, byNewest, balanceOf } from './channels'

// Codex COMMS tab — a traveler's secure mailbox + credit ledger. Mail is
// addressed by designation ('ALL' = broadcast); admins see all traffic.
// Outgoing traveler mail lands in the Director console (and the recipient's
// Codex if addressed to another traveler's designation).
export default function CodexComms({ sel, isAdmin }) {
  const [mail, setMail] = useState([])
  const [ledger, setLedger] = useState([])
  const [to, setTo] = useState('ARIES CONTROL')
  const [body, setBody] = useState('')
  useEffect(() => subscribeChannel('aries_mail', (l) => setMail(byNewest(l))), [])
  useEffect(() => subscribeChannel('aries_ledger', (l) => setLedger(byNewest(l))), [])

  const me = (sel?.designation || '').trim().toLowerCase()
  const mine = isAdmin ? mail : mail.filter((m) => {
    const t = (m.to || '').trim().toLowerCase()
    const f = (m.from || '').trim().toLowerCase()
    return t === me || t === 'all' || f === me
  })
  const balance = balanceOf(ledger, sel?.designation)
  const myTx = ledger.filter((t) => (t.account || '').trim().toLowerCase() === me)

  const send = (e) => {
    e.preventDefault()
    if (!body.trim() || !me) return
    postChannel('aries_mail', { id: uid(), ts: Date.now(), from: sel.designation.trim(), to: to.trim() || 'ARIES CONTROL', body: body.trim() })
    setBody('')
  }

  return (
    <div className="aries-comms">
      <h3>SECURE COMMS — {sel?.designation || 'UNFILED'}</h3>
      <div className="comms-balance">
        LEDGER BALANCE: <b>₡{balance.toLocaleString()}</b>
        {myTx.length > 0 && (
          <span className="dim"> · last: {myTx[0].delta >= 0 ? '+' : ''}₡{Number(myTx[0].delta).toLocaleString()} {myTx[0].memo ? `(${myTx[0].memo})` : ''}</span>
        )}
      </div>
      <form className="comms-form" onSubmit={send}>
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To (designation, or ARIES CONTROL)" />
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder={me ? 'Transmit a message…' : 'File a designation before transmitting.'} disabled={!me} />
        <button type="submit" disabled={!me || !body.trim()}>SEND</button>
      </form>
      <ul className="comms-list">
        {mine.length === 0 && <li className="dim">No traffic on this channel.</li>}
        {mine.map((m) => {
          const inbound = (m.to || '').trim().toLowerCase() === me || (m.to || '').toUpperCase() === 'ALL'
          return (
            <li key={m.id} className={inbound ? 'in' : 'out'}>
              <div className="comms-meta">
                <b>{m.from}</b> → {m.to} <span className="dim">{m.ts ? new Date(m.ts).toLocaleTimeString() : ''}</span>
              </div>
              <div className="comms-body">{m.body}</div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
