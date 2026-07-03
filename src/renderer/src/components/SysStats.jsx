import { useEffect, useRef, useState } from 'react'

// System diagnostics segment for the status bar: CPU · MEM · TEMP · BAT (· GPU
// when nvidia-smi answers). Polls main every 2.5s only while the window is
// visible; click opens a detail popover (load, uptime, app process breakdown).

const GB = 1024 * 1024 * 1024
const MB = 1024 * 1024
const gb = (b) => (b / GB).toFixed(1)
const fmtUp = (s) => {
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`
}
const PROC_LABEL = { Browser: 'main', Tab: 'renderer', GPU: 'gpu', Utility: 'utility', Zygote: 'zygote' }

export default function SysStats({ enabled }) {
  const [stats, setStats] = useState(null)
  const [open, setOpen] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!enabled) { setStats(null); return }
    let cancelled = false
    const poll = async () => {
      if (document.hidden) return // no sampling cost while invisible
      const s = await window.nova.sys.stats().catch(() => null)
      if (!cancelled && s) setStats(s)
    }
    poll()
    timerRef.current = setInterval(poll, 2500)
    const onVis = () => { if (!document.hidden) poll() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelled = true
      clearInterval(timerRef.current)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [enabled])

  if (!enabled || !stats) return null

  const { cpu, mem, battery, temp, gpu, app, load, cores, uptime } = stats
  const memPct = mem ? Math.round((mem.used / mem.total) * 100) : null
  const hot = (v, warn, bad) => (v >= bad ? 'bad' : v >= warn ? 'warn' : '')

  return (
    <span className="sys-stats">
      <button className="sys-seg" onClick={() => setOpen((o) => !o)} title="System diagnostics — click for details">
        {cpu != null && <span className={'sys-item ' + hot(cpu, 70, 90)}>⚙ {cpu}%</span>}
        {mem && <span className={'sys-item ' + hot(memPct, 80, 92)}>▦ {gb(mem.used)}/{gb(mem.total)}G</span>}
        {temp != null && <span className={'sys-item ' + hot(temp, 75, 90)}>{temp}°C</span>}
        {gpu && <span className={'sys-item ' + hot(gpu.util, 80, 95)}>GPU {gpu.util}%</span>}
        {battery && (
          <span className={'sys-item ' + (battery.percent <= 15 && !battery.charging ? 'bad' : '')}>
            {battery.charging ? '⚡' : '🔋'}{battery.percent}%
            {battery.watts != null && battery.watts !== 0 && (
              <span className="sys-watts">{battery.watts > 0 ? '+' : ''}{battery.watts}W</span>
            )}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="sys-backdrop" onClick={() => setOpen(false)} />
          <div className="sys-pop">
            <div className="sys-pop-head">SYSTEM DIAGNOSTICS</div>
            <div className="sys-row"><span>CPU</span><b>{cpu != null ? cpu + '%' : '—'} · load {load?.toFixed(2)} / {cores} cores</b></div>
            <div className="sys-row"><span>Memory</span><b>{mem ? `${gb(mem.used)} / ${gb(mem.total)} GB (${memPct}%)` : '—'}</b></div>
            {temp != null && <div className="sys-row"><span>Hottest sensor</span><b>{temp}°C</b></div>}
            {gpu && <div className="sys-row"><span>GPU</span><b>{gpu.util}% · {Math.round(gpu.memUsed / MB)} / {Math.round(gpu.memTotal / MB)} MB</b></div>}
            {battery && (
              <div className="sys-row">
                <span>Battery</span>
                <b>{battery.percent}% · {battery.status}{battery.watts != null ? ` · ${Math.abs(battery.watts)}W ${battery.watts < 0 ? 'draw' : 'in'}` : ''}</b>
              </div>
            )}
            <div className="sys-row"><span>System uptime</span><b>{fmtUp(uptime || 0)}</b></div>
            {app && (
              <>
                <div className="sys-pop-sub">THIS APP · {app.cpu}% CPU · {gb(app.mem)} GB</div>
                {app.procs
                  .slice()
                  .sort((a, b) => b.mem - a.mem)
                  .slice(0, 6)
                  .map((p, i) => (
                    <div className="sys-row dim" key={i}>
                      <span>{PROC_LABEL[p.type] || p.type.toLowerCase()}</span>
                      <b>{p.cpu}% · {Math.round(p.mem / MB)} MB</b>
                    </div>
                  ))}
              </>
            )}
          </div>
        </>
      )}
    </span>
  )
}
