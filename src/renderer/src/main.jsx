import { createRoot } from 'react-dom/client'
import App from './App'
import CodexApp from './codex/CodexApp'
import ErrorBoundary from './components/ErrorBoundary'
import './styles.css'

// One bundle, two apps: the hidden "ARIES" window loads index.html#codex and
// mounts the D&D Codex instead of the terminal (so it never spawns PTYs).
const isCodex = window.location.hash === '#codex'

// NOTE: deliberately NOT wrapped in React.StrictMode. StrictMode double-mounts
// effects in dev, which churns the xterm terminals (create/dispose/recreate) and
// triggered an xterm "dimensions" error + drag-time instability on this machine.
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    {isCodex ? <CodexApp /> : <App />}
  </ErrorBoundary>
)
