import { remoteEnabled, subscribeTo, saveDocIn, deleteDocIn } from './store'

// Generic GM↔player channels. Each channel is a Firestore collection when
// central sync is configured, else a localStorage list with cross-window
// 'storage' events (same-machine fallback). Every entry needs a unique `id`.
// This is also the interface the future AI-faction layer reads/writes — an AI
// faction is just another client posting through these channels.
//
// Channels in use:
//   aries_news        — NewsNet ticker items {id, ts, headline, priority}
//   aries_bulletins   — org traffic {id, ts, faction|'ALL', from, body}
//   aries_mail        — messages {id, ts, from, to (designation|'ALL'), body}
//   aries_ledger      — credit transactions {id, ts, account, delta, memo}
//   aries_events      — {id, ts, kind:'alert'|'intrusion', level, target, body}
//   aries_intercepts  — {id, ts, targets:[faction]|['ALL'], cipher, shift, text, label}
//   aries_vk          — VK subjects {id, name, android, note}
//   aries_dossiers    — {id, name, body, unlocked}
//   aries_chronicle   — incident log {id, ts, stardate, title, body}

export const uid = () => globalThis.crypto?.randomUUID?.() || 'ch-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)

const readLocal = (key) => { try { return JSON.parse(localStorage.getItem(key)) || [] } catch { return [] } }
const writeLocal = (key, list) => { try { localStorage.setItem(key, JSON.stringify(list)) } catch { /* quota */ } }
const ping = (key) => { try { window.dispatchEvent(new StorageEvent('storage', { key })) } catch { /* older */ } }

// Subscribe to a channel; onList(entries) fires on every change. Returns unsubscribe.
export function subscribeChannel(key, onList) {
  if (remoteEnabled()) {
    let unsub = () => {}
    subscribeTo(key, onList, (e) => console.error(key + ' sync', e)).then((u) => { unsub = u }).catch((e) => console.error(e))
    return () => unsub()
  }
  onList(readLocal(key))
  const h = (e) => { if (e.key === key) onList(readLocal(key)) }
  window.addEventListener('storage', h)
  return () => window.removeEventListener('storage', h)
}

// Insert or replace an entry (matched by entry.id).
export async function postChannel(key, entry) {
  if (remoteEnabled()) return saveDocIn(key, entry)
  const list = readLocal(key)
  const i = list.findIndex((x) => x.id === entry.id)
  if (i >= 0) list[i] = entry; else list.push(entry)
  writeLocal(key, list); ping(key)
}

export async function removeChannel(key, id) {
  if (remoteEnabled()) return deleteDocIn(key, id)
  writeLocal(key, readLocal(key).filter((x) => x.id !== id)); ping(key)
}

export const byNewest = (list) => [...list].sort((a, b) => (b.ts || 0) - (a.ts || 0))

// Ledger helper: an account's balance is the sum of its transaction deltas.
export const balanceOf = (ledger, account) => {
  const a = (account || '').trim().toLowerCase()
  if (!a) return 0
  return ledger.filter((t) => (t.account || '').trim().toLowerCase() === a).reduce((s, t) => s + (Number(t.delta) || 0), 0)
}

// Caesar cipher (used by the Director intercept composer; players decode by
// hand using the BLACKFILE Field Ciphers reference).
export function caesar(text, shift) {
  const s = ((shift % 26) + 26) % 26
  return text.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97
    return String.fromCharCode(((c.charCodeAt(0) - base + s) % 26) + base)
  })
}
