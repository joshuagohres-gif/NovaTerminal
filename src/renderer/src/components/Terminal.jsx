import { useEffect, useRef } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { SearchAddon } from '@xterm/addon-search'
import { searchAddons } from '../lib/termRegistry'
import '@xterm/xterm/css/xterm.css'

const DEFAULT_ACCENT = [242, 206, 138]

export default function TerminalPane({ id, active, focused, opts, cursorFx, accent, powerMode, fontSize, reduceMotion, autosuggest, onCwd, onCmdStart, onCmdEnd, onPrompt }) {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)
  const termRef = useRef(null)
  const fitFnRef = useRef(null)
  const stepRef = useRef(null)
  const emitRef = useRef(null)
  const cbRef = useRef({})
  cbRef.current = { onCwd, onCmdStart, onCmdEnd, onPrompt }
  const fxRef = useRef(cursorFx)
  fxRef.current = cursorFx
  const pmRef = useRef(powerMode)
  pmRef.current = powerMode
  const rmRef = useRef(reduceMotion)
  rmRef.current = reduceMotion
  const asRef = useRef(autosuggest)
  asRef.current = autosuggest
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
    const search = new SearchAddon()
    term.loadAddon(search)
    searchAddons.set(id, search)
    term.open(host)
    termRef.current = term

    // ----- history ghost-text autosuggest (renderer-side; no shell hooks) -----
    // We mirror the line being typed, then show the tail of the most recent
    // matching history command as dim "ghost" text; → accepts it. Purely an
    // overlay — it never injects input unless you explicitly accept.
    let lineBuf = ''
    let suggestion = ''
    let history = []
    const ghost = document.createElement('div')
    ghost.className = 'term-ghost'
    ghost.style.display = 'none'
    host.appendChild(ghost)
    const positionGhost = () => {
      if (!suggestion) { ghost.style.display = 'none'; return }
      const b = term.buffer.active
      const c = term._core?._renderService?.dimensions?.css?.cell
      const w = c && c.width ? c.width : 8.4
      const h = c && c.height ? c.height : 17
      const screen = host.querySelector('.xterm-screen')
      let ox = 0, oy = 0
      if (screen) {
        const sr = screen.getBoundingClientRect(); const hr = host.getBoundingClientRect()
        ox = sr.left - hr.left; oy = sr.top - hr.top
      }
      ghost.textContent = suggestion
      ghost.style.left = (ox + b.cursorX * w) + 'px'
      ghost.style.top = (oy + b.cursorY * h) + 'px'
      ghost.style.fontFamily = term.options.fontFamily
      ghost.style.fontSize = (term.options.fontSize || 13) + 'px'
      ghost.style.lineHeight = h + 'px'
      ghost.style.display = ''
    }
    const refreshSuggestion = () => {
      suggestion = ''
      if (asRef.current && lineBuf.length > 0) {
        for (let i = history.length - 1; i >= 0; i--) {
          const hc = history[i]
          if (hc !== lineBuf && hc.startsWith(lineBuf)) { suggestion = hc.slice(lineBuf.length); break }
        }
      }
      positionGhost()
    }
    const resetLine = () => { lineBuf = ''; suggestion = ''; positionGhost() }

    // Copy-on-select + right-click paste (via the main-process clipboard bridge).
    const offSel = term.onSelectionChange(() => {
      const sel = term.getSelection()
      if (sel) window.nova.clipboard.write(sel)
    })
    const onContext = (e) => {
      e.preventDefault()
      window.nova.clipboard.read().then((text) => { if (text) term.paste(text) })
    }
    host.addEventListener('contextmenu', onContext)

    const offData = window.nova.pty.onData(({ id: pid, data }) => {
      if (pid === id) term.write(data)
    })
    const inputSub = term.onData((data) => window.nova.pty.input(id, data))
    window.nova.pty.create(id, opts)

    // Mirror typed input into lineBuf to drive the ghost suggestion. Reset on
    // anything we can't cleanly track (escape sequences / arrows / kill) so a
    // desynced buffer just yields no suggestion rather than a wrong one.
    const isPrintable = (s) => { for (const ch of s) { const c = ch.codePointAt(0); if (c < 0x20 || c === 0x7f) return false } return true }
    const offLine = term.onData((data) => {
      if (data === '\r' || data === '\n') {
        const cmd = lineBuf.trim()
        if (cmd) { history = history.filter((h) => h !== cmd); history.push(cmd); if (history.length > 500) history.shift() }
        resetLine(); return
      }
      if (data === '\x7f' || data === '\b') { lineBuf = lineBuf.slice(0, -1); refreshSuggestion(); return }
      if (data === '\x15') { lineBuf = ''; refreshSuggestion(); return } // Ctrl-U
      if (data === '\x03' || data === '\x04') { resetLine(); return } // Ctrl-C / Ctrl-D
      if (data.charCodeAt(0) === 0x1b) { resetLine(); return } // arrows / escape seqs
      if (isPrintable(data)) { lineBuf += data; refreshSuggestion(); return }
      resetLine()
    })
    // Accept the suggestion with → (only when one is showing; otherwise the key
    // passes through to the shell as normal cursor movement).
    term.attachCustomKeyEventHandler((e) => {
      if (e.type === 'keydown' && e.key === 'ArrowRight' && suggestion) {
        window.nova.pty.input(id, suggestion)
        lineBuf += suggestion
        suggestion = ''
        positionGhost()
        return false
      }
      return true
    })

    // Shell-integration markers (OSC 133 semantic prompts + OSC 7 cwd). These
    // are consumed for status/gutter/timing and NOT rendered to the screen.
    // A colored bar in the left margin marks each prompt line, tinted by that
    // command's exit code (green ok / red failed).
    let pendingDeco = null
    const makePromptDeco = () => {
      const marker = term.registerMarker(0)
      if (!marker) return null
      const deco = term.registerDecoration({ marker, x: 0, width: 1 })
      if (!deco) return null
      deco._color = 'rgba(255,255,255,0.22)'
      deco.onRender((el) => {
        deco._el = el
        el.style.borderLeft = '2px solid ' + deco._color
        el.style.height = '100%'
        el.style.marginLeft = '-7px'
      })
      return deco
    }
    const oscInt = term.parser.registerOscHandler(133, (data) => {
      const t = data[0]
      if (t === 'C') { cbRef.current.onCmdStart?.(id); resetLine() }
      else if (t === 'D') {
        const ec = parseInt(data.split(';')[1] ?? '', 10)
        cbRef.current.onCmdEnd?.(id, ec)
        if (pendingDeco) {
          const color = ec === 0 ? '#57ff8f' : '#ff6b6b'
          pendingDeco._color = color
          if (pendingDeco._el) pendingDeco._el.style.borderLeftColor = color
          pendingDeco = null
        }
      } else if (t === 'A') {
        cbRef.current.onPrompt?.(id)
        pendingDeco = makePromptDeco()
        resetLine()
      }
      return true
    })
    const oscCwd = term.parser.registerOscHandler(7, (data) => {
      const m = /^file:\/\/[^/]*(\/.*)$/.exec(data || '')
      if (m) { try { cbRef.current.onCwd?.(id, decodeURIComponent(m[1])) } catch { /* bad path */ } }
      return true
    })
    // Private OSC emitted by the `aries system start` shell command → open the
    // hidden D&D Codex window.
    const oscCodex = term.parser.registerOscHandler(1338, () => {
      try { window.nova.codex.open() } catch { /* codex unavailable */ }
      return true
    })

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
      positionGhost()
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
      if (rmRef.current) return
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
      if (rmRef.current) { if (particles.length) particles = []; if (sparks.length) sparks = []; return }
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
      offLine.dispose()
      ghost.remove()
      offInput.dispose()
      oscInt.dispose()
      oscCwd.dispose()
      oscCodex.dispose()
      offSel.dispose()
      host.removeEventListener('contextmenu', onContext)
      searchAddons.delete(id)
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
