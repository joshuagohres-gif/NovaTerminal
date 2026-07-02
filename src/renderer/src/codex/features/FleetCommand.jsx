import { useEffect, useState } from 'react'
import { subscribeOrders, sendOrder, removeOrder, ackOrder } from '../orders'

const uid = () => globalThis.crypto?.randomUUID?.() || 'ord-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)
const PRIORITIES = ['ROUTINE', 'PRIORITY', 'FLASH']
const fmt = (ts) => { try { return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return '' } }

export default function FleetCommand({ commandMode }) {
  const [orders, setOrders] = useState([])
  useEffect(() => subscribeOrders((list) => setOrders(list.slice().sort((a, b) => b.ts - a.ts))), [])
  return commandMode ? <CommandConsole orders={orders} /> : <MarineView orders={orders} />
}

function MarineView({ orders }) {
  const [id, setId] = useState(() => localStorage.getItem('aries_marine_id') || '')
  const [draft, setDraft] = useState('')

  if (!id) {
    return (
      <div className="feat">
        <h4>FLEET ORDERS — SIGN IN</h4>
        <form className="feat-row" onSubmit={(e) => { e.preventDefault(); const v = draft.trim(); if (v) { localStorage.setItem('aries_marine_id', v); setId(v) } }}>
          <input autoFocus className="feat-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Marine ID (e.g. R-2291 / surname)" />
          <button className="feat-btn" type="submit">AUTHENTICATE</button>
        </form>
        <div className="feat-note">Enter your Marine ID to receive orders addressed to you or the fleet.</div>
      </div>
    )
  }

  const mine = orders.filter((o) => o.to === 'ALL' || o.to?.toLowerCase() === id.toLowerCase())
  return (
    <div className="feat">
      <h4>FLEET ORDERS — {id} <button className="feat-link" onClick={() => { localStorage.removeItem('aries_marine_id'); setId('') }}>change</button></h4>
      {mine.length === 0 && <div className="feat-note">No orders on file. Stand by.</div>}
      <ul className="ord-list">
        {mine.map((o) => {
          const acked = (o.acks || []).some((a) => a.toLowerCase() === id.toLowerCase())
          return (
            <li key={o.id} className={'ord ord-' + (o.priority || 'ROUTINE').toLowerCase()}>
              <div className="ord-head"><span className="ord-pri">{o.priority}</span><span className="ord-to">TO: {o.to}</span><span className="ord-ts">{fmt(o.ts)}</span></div>
              <div className="ord-body">{o.body}</div>
              <button className="feat-btn sm" disabled={acked} onClick={() => ackOrder(o, id)}>{acked ? '✓ ACKNOWLEDGED' : 'ACKNOWLEDGE'}</button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function CommandConsole({ orders }) {
  const [to, setTo] = useState('ALL')
  const [priority, setPriority] = useState('ROUTINE')
  const [body, setBody] = useState('')
  const send = (e) => {
    e.preventDefault()
    if (!body.trim()) return
    sendOrder({ id: uid(), to: to.trim() || 'ALL', from: 'COMMAND', priority, body: body.trim(), ts: Date.now(), acks: [] })
    setBody('')
  }
  return (
    <div className="feat">
      <h4>COMMAND CONSOLE — TRANSMIT ORDER</h4>
      <form className="cmd-form" onSubmit={send}>
        <div className="feat-row">
          <input className="feat-input" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient Marine ID or ALL" />
          <select className="feat-input" value={priority} onChange={(e) => setPriority(e.target.value)}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select>
        </div>
        <textarea className="feat-input" rows="3" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Order text…" />
        <button className="feat-btn" type="submit">▶ TRANSMIT</button>
      </form>
      <h4>TRANSMITTED ({orders.length})</h4>
      <ul className="ord-list">
        {orders.map((o) => (
          <li key={o.id} className={'ord ord-' + (o.priority || 'ROUTINE').toLowerCase()}>
            <div className="ord-head">
              <span className="ord-pri">{o.priority}</span><span className="ord-to">TO: {o.to}</span><span className="ord-ts">{fmt(o.ts)}</span>
              <button className="feat-link" onClick={() => removeOrder(o.id)}>delete</button>
            </div>
            <div className="ord-body">{o.body}</div>
            <div className="ord-ack">ACK: {(o.acks || []).join(', ') || '—'}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}
