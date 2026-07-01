import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'

const DEFAULT_ACCENT = [242, 206, 138]

export default function TerminalPane({ id, active, focused, opts, cursorFx, accent, powerMode, fontSize }) {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)
  const termRef = useRef(null)
  const fitFnRef = useRef(null)
  const stepRef = useRef(null)
  const emitRef = useRef(null)
  const fxRef = useRef(cursorFx)
  fxRef.current = cursorFx
  const pmRef = useRef(powerMode)
  pmRef.current = powerMode
  const accentRef = useRef(accent || DEFAULT_ACCENT)
  accentRef.current = accent || DEFAULT_ACCENT

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    const term = new Terminal({
      fontFamily: '"Share Tech Mono", "JetBrains Mono", monospace',
      fontSize: fontSize || 13,
      cursorBlink: true,
      allowTransparency: true,
      theme: {
        background: 'rgba(0,0,0,0)',
        foreground: '#f0e6d0',
        cursor: '#f2ce8a',
        cursorAccent: '#16120a',
        selectionBackground: '#4a3a1f'
      }
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    // Clickable URLs — opened externally by the main process's window-open handler.
    term.loadAddon(new WebLinksAddon())
    term.open(host)
    termRef.current = term

    const offData = window.nova.pty.onData(({ id: pid, data }) => {
      if (pid === id) term.write(data)
    })
    const inputSub = term.onData((data) => window.nova.pty.input(id, data))
    window.nova.pty.create(id, opts)

    // ----- cursor trail overlay (canvas 2D, no WebGL) -----
    const ctx = canvas.getContext('2d')
    let particles = []
    let sparks = [] // power-mode keystroke sparks
    let dx = 0, dy = 0, tx = 0, ty = 0, inited = false

    // NOTE: cell size uses an xterm private field with a public-ish fallback.
    // If a future xterm upgrade changes internals, the trail simply misaligns
    // (covered by a guard test) rather than crashing.
    const cell = () => {
      const c = term._core?._renderService?.dimensions?.css?.cell
      return c && c.width ? { w: c.width, h: c.height } : { w: 8.4, h: 17 }
    }
    const screenOffset = () => {
      const screen = host.querySelector('.xterm-screen')
      if (!screen) return { x: 0, y: 0 }
      const sr = screen.getBoundingClientRect()
      const hr = host.getBoundingClientRect()
      return { x: sr.left - hr.left, y: sr.top - hr.top }
    }
    const updateTarget = () => {
      const b = term.buffer.active
      const { w, h } = cell()
      const off = screenOffset()
      tx = off.x + (b.cursorX + 0.5) * w
      ty = off.y + (b.cursorY + 0.5) * h
      if (!inited) { dx = tx; dy = ty; inited = true }
    }
    const resizeCanvas = () => {
      canvas.width = host.clientWidth
      canvas.height = host.clientHeight
    }
    const doFit = () => {
      try {
        fit.fit()
        window.nova.pty.resize(id, term.cols, term.rows)
        resizeCanvas()
      } catch { /* ignore */ }
    }
    fitFnRef.current = doFit
    const ro = new ResizeObserver(doFit)
    ro.observe(host)
    const offCursor = term.onCursorMove(updateTarget)
    const offRender = term.onRender(updateTarget)

    // Power mode: emit a few subtle sparks at the caret on each keystroke.
    // Intentionally small, low-opacity, with a gentle upward drift — no shake,
    // no burst; just a soft ember. Independent of the cursor-trail toggle.
    const emitSparks = () => {
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.2
        const spd = 0.4 + Math.random() * 0.9
        sparks.push({ x: tx, y: ty, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1 })
      }
      if (sparks.length > 90) sparks.splice(0, sparks.length - 90)
    }
    emitRef.current = emitSparks
    const offInput = term.onData(() => { if (pmRef.current) emitSparks() })

    resizeCanvas()
    updateTarget()

    // one animation frame of work (driven by the active-only loop below)
    stepRef.current = () => {
      const k = 0.3
      const moved = Math.hypot(tx - dx, ty - dy)
      if (fxRef.current && moved > 2) {
        particles.push({ x: dx, y: dy, life: 1 })
        if (particles.length > 140) particles.shift()
      }
      dx += (tx - dx) * k
      dy += (ty - dy) * k

      ctx.clearRect(0, 0, canvas.width, canvas.height)
      if (fxRef.current) {
        const A = accentRef.current
        for (const p of particles) {
          p.life -= 0.05
          const a = Math.max(0, p.life)
          ctx.fillStyle = `rgba(${A[0]},${A[1]},${A[2]},${a * 0.45})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, 1.5 + a * 3, 0, Math.PI * 2)
          ctx.fill()
        }
        particles = particles.filter((p) => p.life > 0)
        const { h } = cell()
        const g = ctx.createRadialGradient(dx, dy, 0, dx, dy, h * 1.8)
        g.addColorStop(0, `rgba(${A[0]},${A[1]},${A[2]},0.32)`)
        g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g
        ctx.fillRect(dx - h * 2.5, dy - h * 2.5, h * 5, h * 5)
      } else if (particles.length) {
        particles = []
      }

      // power-mode sparks (independent of the cursor-trail toggle above)
      if (sparks.length) {
        const A = accentRef.current
        for (const s of sparks) {
          s.x += s.vx; s.y += s.vy; s.vy += 0.015; s.life -= 0.03
          const a = Math.max(0, s.life)
          ctx.fillStyle = `rgba(${A[0]},${A[1]},${A[2]},${a * 0.5})`
          ctx.beginPath()
          ctx.arc(s.x, s.y, 0.8 + a * 1.4, 0, Math.PI * 2)
          ctx.fill()
        }
        sparks = sparks.filter((s) => s.life > 0)
      }
    }

    doFit()
    // re-fit once the web font finishes loading (cell metrics depend on it)
    if (document.fonts?.ready) document.fonts.ready.then(() => { try { doFit() } catch { /* disposed */ } })

    return () => {
      offData()
      inputSub.dispose()
      offInput.dispose()
      offCursor.dispose()
      offRender.dispose()
      ro.disconnect()
      term.dispose()
      stepRef.current = null
    }
  }, [id])

  // Run the rAF loop ONLY while this tab is active; hidden tabs don't animate.
  // focus follows the active pane (not every visible pane in a split)
  useEffect(() => {
    if (focused) requestAnimationFrame(() => termRef.current?.focus())
  }, [focused])

  // Live font-size changes (Ctrl +/−/0 or the settings stepper) — reflow to fit.
  useEffect(() => {
    const term = termRef.current
    if (!term || !fontSize) return
    term.options.fontSize = fontSize
    requestAnimationFrame(() => fitFnRef.current?.())
  }, [fontSize])

  useEffect(() => {
    if (!active) return
    requestAnimationFrame(() => { fitFnRef.current?.() })
    let raf = 0
    let stopped = false
    const run = () => {
      if (stopped) return
      stepRef.current?.()
      raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      const c = canvasRef.current?.getContext('2d')
      if (c && canvasRef.current) c.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
  }, [active])

  return (
    <div className="terminal-host" ref={hostRef}>
      <canvas className="cursor-fx" ref={canvasRef} />
    </div>
  )
}
