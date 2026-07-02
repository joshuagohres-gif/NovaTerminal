import { firebaseConfig, isConfigured } from './firebaseConfig'

// Firestore-backed store for ARIES filings. Firebase is dynamically imported so
// it only loads in the ARIES window when sync is actually configured (the main
// terminal never pulls it in). One document per filing, keyed by entry id.
const COLLECTION = 'aries_travelers'
let ctx = null

async function ctxInit() {
  if (ctx) return ctx
  const { initializeApp } = await import('firebase/app')
  const fs = await import('firebase/firestore')
  const app = initializeApp(firebaseConfig)
  ctx = { db: fs.getFirestore(app), fs }
  return ctx
}

export const remoteEnabled = () => isConfigured()

// Subscribe to live updates. onList(list) fires on every change; returns a
// promise resolving to an unsubscribe function.
export async function subscribe(onList, onError) {
  const { db, fs } = await ctxInit()
  return fs.onSnapshot(
    fs.collection(db, COLLECTION),
    (snap) => onList(snap.docs.map((d) => d.data())),
    (err) => onError?.(err)
  )
}

export async function saveEntry(entry) {
  const { db, fs } = await ctxInit()
  await fs.setDoc(fs.doc(db, COLLECTION, entry.id), entry)
}

export async function deleteEntry(id) {
  const { db, fs } = await ctxInit()
  await fs.deleteDoc(fs.doc(db, COLLECTION, id))
}

// Generic collection helpers (used by org-terminal features, e.g. fleet orders).
export async function subscribeTo(coll, onList, onError) {
  const { db, fs } = await ctxInit()
  return fs.onSnapshot(fs.collection(db, coll), (snap) => onList(snap.docs.map((d) => d.data())), (err) => onError?.(err))
}
export async function saveDocIn(coll, docData) {
  const { db, fs } = await ctxInit()
  await fs.setDoc(fs.doc(db, coll, docData.id), docData)
}
export async function deleteDocIn(coll, id) {
  const { db, fs } = await ctxInit()
  await fs.deleteDoc(fs.doc(db, coll, id))
}
