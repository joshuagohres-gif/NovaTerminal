# ARIES — Central Sync Setup (Firebase / Firestore)

Enables the admin to see everyone's filings **live**, across machines. Until you
complete this, ARIES works fine but stores filings **locally per machine**.

## 1. Create a Firebase project
1. Go to <https://console.firebase.google.com> → **Add project** (any name, e.g. `aries-campaign`). Google Analytics is optional (skip it).
2. In the project, click the **Web** icon (`</>`) to **register a web app** (nickname e.g. `aries`). **Do not** enable Firebase Hosting.
3. Copy the shown **`firebaseConfig`** object (apiKey, authDomain, projectId, …).

## 2. Enable Firestore
1. Left sidebar → **Build → Firestore Database → Create database**.
2. Start in **Production mode** (we set rules next). Pick any region close to you.

## 3. Paste your config
Open `src/renderer/src/codex/firebaseConfig.js` and fill in the values you copied:
```js
export const firebaseConfig = {
  apiKey: 'AIza...',
  authDomain: 'aries-campaign.firebaseapp.com',
  projectId: 'aries-campaign',
  storageBucket: 'aries-campaign.appspot.com',
  messagingSenderId: '1234567890',
  appId: '1:1234567890:web:abcdef'
}
```
That's the only file you edit. `isConfigured()` flips on automatically once
`apiKey` + `projectId` are set.

## 4. Set Firestore security rules
Firestore → **Rules** tab → paste → **Publish**:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /aries_travelers/{doc} {
      allow read, write: if true;
    }
  }
}
```
> ⚠️ These rules are **open** (anyone with the app can read/write the
> `aries_travelers` collection). That's fine for a private friends' game. Keep
> the repo **private** so the config isn't public, or we can add Firebase App
> Check / anonymous-auth gating later to lock it down.

## 5. Rebuild & distribute
- `npm run build` then launch — the config is **baked into the build**.
- When you package installers for friends (`npm run dist:*`), the same config
  ships with them, so **every copy syncs to your one Firestore**. All friends
  must run a build made **after** you pasted the config.

## How it behaves
- Each filing is one Firestore document in `aries_travelers` (keyed by entry id).
- `aries system start` → traveler files their **one** plan; sees others redacted.
- `aries system admin` + admin PIN → sees **all** filings live (with each PIN).
- The open editing form is shielded from live snapshots so typing isn't clobbered.
- Offline or unconfigured → automatic fallback to local storage.
