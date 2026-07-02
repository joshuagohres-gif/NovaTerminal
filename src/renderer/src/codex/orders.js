import { remoteEnabled, subscribeTo, saveDocIn, deleteDocIn } from './store'

// FLEETNET orders. Uses Firestore when central sync is configured (GM → players
// across machines); otherwise falls back to localStorage with cross-window
// 'storage' events so the command console + a marine window sync on one machine.
const COLL = 'fleet_orders'
const LS = 'aries_fleet_orders'
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS)) || [] } catch { return [] } }
const writeLocal = (list) => { try { localStorage.setItem(LS, JSON.stringify(list)) } catch { /* quota */ } }
const ping = () => { try { window.dispatchEvent(new StorageEvent('storage', { key: LS })) } catch { /* older */ } }

export function subscribeOrders(onList) {
  if (remoteEnabled()) {
    let unsub = () => {}
    subscribeTo(COLL, onList, (e) => console.error('fleet sync', e)).then((u) => { unsub = u }).catch((e) => console.error(e))
    return () => unsub()
  }
  onList(readLocal())
  const h = (e) => { if (e.key === LS) onList(readLocal()) }
  window.addEventListener('storage', h)
  return () => window.removeEventListener('storage', h)
}

export async function sendOrder(order) {
  if (remoteEnabled()) return saveDocIn(COLL, order)
  writeLocal([...readLocal(), order]); ping()
}
export async function removeOrder(id) {
  if (remoteEnabled()) return deleteDocIn(COLL, id)
  writeLocal(readLocal().filter((o) => o.id !== id)); ping()
}
export async function ackOrder(order, marineId) {
  const acks = Array.isArray(order.acks) ? order.acks : []
  if (acks.some((a) => a.toLowerCase() === marineId.toLowerCase())) return
  const updated = { ...order, acks: [...acks, marineId] }
  if (remoteEnabled()) return saveDocIn(COLL, updated)
  writeLocal(readLocal().map((o) => (o.id === order.id ? updated : o))); ping()
}
