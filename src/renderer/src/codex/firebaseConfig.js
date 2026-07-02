// ARIES central sync — Firebase config.
//
// Paste your Firebase *web app* config below to enable live cross-machine sync
// (so the admin sees every filing as friends submit it). Until apiKey +
// projectId are filled in, ARIES falls back to local per-machine storage and
// everything still works on one machine. Full steps in ARIES_SETUP.md.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: ''
}

export const isConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
