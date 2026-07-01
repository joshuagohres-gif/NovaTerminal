import { useEffect, useRef } from 'react'

// A ~1.7s cosmic cold-boot overlay shown on launch. Purely CSS-animated (no
// assets, CSP-safe). Skippable with any key / click, and disableable via the
// "Boot animation" setting (App decides whether to mount this at all).
export default function BootSequence({ onDone }) {
  const doneRef = useRef(false)

  useEffect(() => {
    const finish = () => { if (!doneRef.current) { doneRef.current = true; onDone() } }
    const t = setTimeout(finish, 5000)
    window.addEventListener('keydown', finish)
    window.addEventListener('mousedown', finish)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', finish)
      window.removeEventListener('mousedown', finish)
    }
  }, [onDone])

  return (
    <div className="boot">
      <div className="boot-inner">
        <div className="boot-logo">✦</div>
        <div className="boot-brand">NOVA<span>TERMINAL</span></div>
        <ul className="boot-log">
          <li style={{ animationDelay: '0.3s' }}>initializing subsystems… <b>ok</b></li>
          <li style={{ animationDelay: '1.0s' }}>mounting cosmic backgrounds… <b>ok</b></li>
          <li style={{ animationDelay: '1.7s' }}>calibrating warp core… <b>ok</b></li>
          <li style={{ animationDelay: '2.4s' }}>linking subspace relay… <b>ok</b></li>
          <li style={{ animationDelay: '3.1s' }}>spawning shell… <b>ok</b></li>
        </ul>
        <div className="boot-bar"><span /></div>
        <div className="boot-online">NOVA CORE ONLINE</div>
      </div>
      <div className="boot-skip">press any key to skip</div>
    </div>
  )
}
