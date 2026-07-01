import { createRoot } from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './styles.css'

// NOTE: deliberately NOT wrapped in React.StrictMode. StrictMode double-mounts
// effects in dev, which churns the xterm terminals (create/dispose/recreate) and
// triggered an xterm "dimensions" error + drag-time instability on this machine.
createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)
