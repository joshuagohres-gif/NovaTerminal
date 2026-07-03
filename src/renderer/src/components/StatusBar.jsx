import { useEffect, useState } from 'react'
import { getTheme } from '../lib/themes'
import SysStats from './SysStats'

// Bottom status bar. Left: cwd + git branch/dirty (from OSC 7 + git IPC).
// Right: last command's exit code + duration, active theme, clock.
export default function StatusBar({ info, themeId, customThemes, perfActive, sysStats }) {
  const [git, setGit] = useState(null)
  const [now, setNow] = useState('')
  const cwd = info?.cwd

  // Git branch/dirty for the active pane's cwd; refresh on cwd change + slowly.
  useEffect(() => {
    let cancelled = false
    const load = () => {
      if (cwd) window.nova.git.info(cwd).then((g) => { if (!cancelled) setGit(g) })
      else setGit(null)
    }
    load()
    const t = setInterval(load, 5000)
    return () => { cancelled = true; clearInterval(t) }
  }, [cwd])

  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
    tick()
    const t = setInterval(tick, 15000)
    return () => clearInterval(t)
  }, [])

  const shortCwd = cwd ? cwd.replace(/^\/home\/[^/]+/, '~').replace(/^\/root/, '~') : ''
  const exit = info?.exit
  const dur = info?.durationMs
  const durText = dur != null ? (dur >= 1000 ? (dur / 1000).toFixed(dur >= 10000 ? 0 : 1) + 's' : dur + 'ms') : null

  return (
    <div className="statusbar">
      <div className="sb-left">
        {shortCwd && <span className="sb-cwd" title={cwd}>{shortCwd}</span>}
        {git?.branch && (
          <span className="sb-git">⎇ {git.branch}{git.dirty && <span className="sb-dirty">●</span>}</span>
        )}
      </div>
      <div className="sb-right">
        {info?.running
          ? <span className="sb-run">running…</span>
          : exit != null && (
            <span className={'sb-exit ' + (exit === 0 ? 'ok' : 'bad')}>
              {exit === 0 ? '✓' : '✗ ' + exit}{durText && <span className="sb-dur"> · {durText}</span>}
            </span>
          )}
        <SysStats enabled={sysStats} />
        {perfActive && <span className="sb-perf" title="Performance mode engaged — effects suppressed">⚡eco</span>}
        <span className="sb-theme">{getTheme(themeId, customThemes || []).label}</span>
        <span className="sb-clock">{now}</span>
      </div>
    </div>
  )
}
