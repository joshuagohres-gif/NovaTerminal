// ARIES central sync — Firebase config.
//
// The real config lives in `firebaseConfig.local.js` (gitignored — this repo is
// public and the Firestore rules are open, so the key must never be committed).
// Create that file next to this one with:
//   export const firebaseConfig = { apiKey: '…', authDomain: '…', projectId: '…',
//     storageBucket: '…', messagingSenderId: '…', appId: '…' }
// Builds made without it fall back to local per-machine storage and everything
// still works on one machine. Full steps in ARIES_SETUP.md.
const local = import.meta.glob('./firebaseConfig.local.js', { eager: true })
const override = local['./firebaseConfig.local.js']?.firebaseConfig || {}

export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
  ...override
}

export const isConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
