import { useEffect, useRef, useState } from 'react'

// Short per-org boot sequence (themed via the --f-* vars passed in `style`).
// Reveals lines quickly (~3s total); skippable with any key/click.
export default function OrgBoot({ lines, style, className, onDone }) {
  const [n, setN] = useState(0)
  const doneRef = useRef(false)

  useEffect(() => {
    const finish = () => { if (!doneRef.current) { doneRef.current = true; onDone() } }
    const iv = setInterval(() => setN((x) => (x < lines.length ? x + 1 : x)), 360)
    const total = setTimeout(finish, lines.length * 360 + 700)
    const skip = () => finish()
    window.addEventListener('keydown', skip)
    window.addEventListener('mousedown', skip)
    return () => { clearInterval(iv); clearTimeout(total); window.removeEventListener('keydown', skip); window.removeEventListener('mousedown', skip) }
  }, [lines, onDone])

  return (
    <div className={'oboot ' + (className || '')} style={style}>
      <div className="aries-scanlines" />
      <pre className="oboot-scr">
        {lines.slice(0, n).map((l, i) => {
          const cls = i === 0 ? 'ob-hdr' : i === lines.length - 1 ? 'ob-done' : l.startsWith('>') ? 'ob-ok' : ''
          return <div key={i} className={cls}>{l}</div>
        })}
        <span className="aries-cursor">▊</span>
      </pre>
    </div>
  )
}
