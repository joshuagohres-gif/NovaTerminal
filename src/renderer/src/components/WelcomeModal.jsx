// First-run welcome. Surfaces the flashy-but-hidden features so people actually
// discover them, then never shows again (seenWelcome persists).
export default function WelcomeModal({ onClose }) {
  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal welcome" role="dialog" aria-label="Welcome">
        <header className="modal-head">
          <span className="modal-title"><span className="logo">✦</span> Welcome to NovaTerminal</span>
          <button className="modal-x" onClick={onClose} title="Close">×</button>
        </header>
        <div className="modal-body">
          <p className="welcome-lead">A real terminal with a cosmic streak. A few things worth knowing:</p>
          <ul className="welcome-list">
            <li><b>Command palette</b> — <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> runs any action (tabs, splits, themes, effects).</li>
            <li><b>Split panes</b> — the ⬌ / ⬍ buttons; drag the divider to resize.</li>
            <li><b>Search scrollback</b> — <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>F</kbd>. Font zoom — <kbd>Ctrl</kbd> <kbd>+</kbd>/<kbd>−</kbd>/<kbd>0</kbd>.</li>
            <li><b>Themes, backgrounds, audio &amp; effects</b> — all live in <b>⚙ Settings</b>.</li>
            <li><b>It remembers</b> — your tabs, splits, and preferences come back next launch.</li>
          </ul>
          <div className="set-row">
            <button className="btn" onClick={onClose}>Get started →</button>
          </div>
        </div>
      </div>
    </>
  )
}
