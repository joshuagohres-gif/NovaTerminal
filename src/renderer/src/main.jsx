import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './styles.css'

// The ARIES game apps are lazy chunks so the terminal window never parses them
// (startup cost); they load on demand in their own game windows.
const CodexApp = lazy(() => import('./codex/CodexApp'))
const OrgApp = lazy(() => import('./codex/OrgApp'))
const DirectorApp = lazy(() => import('./codex/DirectorApp'))

// One bundle, several apps by route hash: #codex[-admin] → the ARIES Codex,
// #org-<faction> → that org's terminal (PIN-gated), #director → the GM console,
// otherwise the terminal.
const hash = window.location.hash
const orgMatch = /^#org-([a-z_]+)$/.exec(hash)
const cmdMatch = /^#orgcmd-([a-z_]+)$/.exec(hash)
const isCodex = hash === '#codex' || hash === '#codex-admin'
const isQuake = hash === '#quake'
const game = hash === '#director'
  ? <DirectorApp />
  : cmdMatch
    ? <OrgApp factionId={cmdMatch[1]} commandMode />
    : orgMatch ? <OrgApp factionId={orgMatch[1]} /> : isCodex ? <CodexApp /> : null
const rootApp = game ? <Suspense fallback={null}>{game}</Suspense> : <App quake={isQuake} />

// NOTE: deliberately NOT wrapped in React.StrictMode. StrictMode double-mounts
// effects in dev, which churns the xterm terminals (create/dispose/recreate) and
// triggered an xterm "dimensions" error + drag-time instability on this machine.
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    {rootApp}
  </ErrorBoundary>
)
