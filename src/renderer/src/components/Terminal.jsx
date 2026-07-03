import { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { SearchAddon } from '@xterm/addon-search'
import { SerializeAddon } from '@xterm/addon-serialize'
import { WebglAddon } from '@xterm/addon-webgl'
import { searchAddons } from '../lib/termRegistry'
import { commandColor } from '../lib/commandColors'
import { createBatcher, createFloodGate } from '../lib/flood'
import { createBlockTracker } from '../lib/blocks'
import '@xterm/xterm/css/xterm.css'

const DEFAULT_ACCENT = [242, 206, 138]
const PARK_AFTER_MS = 10 * 60 * 1000 // hidden this long → dispose the view (PTY lives on)
const PARK_BUF_MAX = 512 * 1024 // output retained while parked

export default function TerminalPane({ id, active, focused, opts, cursorFx, accent, powerMode, fontSize, reduceMotion, autosuggest, cmdColors, scrollback, parkTabs, renderer, cmdBlocks, safePaste, peers, fontFamily, xtermTheme, onCwd, onCmdStart, onCmdEnd, onPrompt, onAskPaste }) {
  const hostRef = useRef(null)
  const canvasRef = useRef(null)
  const termRef = useRef(null)
  const fitFnRef = useRef(null)
  const stepRef = useRef(null)
  const emitRef = useRef(null)
  const cbRef = useRef({})
  cbRef.current = { onCwd, onCmdStart, onCmdEnd, onPrompt, onAskPaste }
  const spRef = useRef(safePaste)
  spRef.current = safePaste
  const peersRef = useRef(peers)
  peersRef.current = peers
  // Tab parking: long-hidden panes serialize their buffer and dispose the xterm
  // instance (the biggest per-tab memory cost); the PTY keeps running and its
  // output accumulates in a capped buffer until the pane is shown again.
  const [parked, setParked] = useState(false)
  const sinkRef = useRef(null) // live batcher's push, or null while parked
  const parkBufRef = useRef([])
  const restoreRef = useRef('')
  const serializeRef = useRef(null)
  const sbRef = useRef(scrollback)
  sbRef.current = scrollback
  const blocksOnRef = useRef(cmdBlocks)
  blocksOnRef.current = cmdBlocks
  const famRef = useRef(fontFamily)
  famRef.current = fontFamily
  const xthemeRef = useRef(xtermTheme)
  xthemeRef.current = xtermTheme
  const famStack = (f) => (f && f.trim() ? `"${f.trim()}", "Share Tech Mono", monospace` : '"Share Tech Mono", "JetBrains Mono", monospace')
  const fxRef = useRef(cursorFx)
  fxRef.current = cursorFx
  const pmRef = useRef(powerMode)
  pmRef.current = powerMode
  const rmRef = useRef(reduceMotion)
  rmRef.current = reduceMotion
  const asRef = useRef(autosuggest)
  asRef.current = autosuggest
  const csRef = useRef(cmdColors)
  csRef.current = cmdColors
  const accentRef = useRef(accent || DEFAULT_ACCENT)
  accentRef.current = accent || DEFAULT_ACCENT

  // PTY output subscription lives OUTSIDE the terminal-creation effect so it
  // survives parking: while a live terminal exists, chunks flow to its batcher;
  // while parked, they accumulate (capped) for replay on unpark.
  useEffect(() => {
    const off = window.nova.pty.onData(({ id: pid, data }) => {
      if (pid !== id) return
      if (sinkRef.current) { sinkRef.current(data); return }
      const buf = parkBufRef.current
      buf.push(data)
      let total = 0
      for (const c of buf) total += c.length
      while (buf.length > 1 && total > PARK_BUF_MAX) total -= buf.shift().length
    })
    return off
  }, [id])

  // Park after the pane has been hidden a while; unpark the moment it's shown.
  useEffect(() => {
    if (active) { if (parked) setParked(false); return }
    if (!parkTabs || parked) return
    const t = setTimeout(() => {
      try { restoreRef.current = serializeRef.current?.serialize({ scrollback: Math.min(2000, sbRef.current || 2000) }) || '' } catch { restoreRef.current = '' }
      setParked(true)
    }, PARK_AFTER_MS)
    return () => clearTimeout(t)
  }, [active, parked, parkTabs])

  useEffect(() => {
    if (parked) return undefined
    const host = hostRef.current
    const canvas = canvasRef.current
    const term = new Terminal({
      fontFamily: famStack(famRef.current),
      fontSize: fontSize || 13,
      cursorBlink: true,
      allowTransparency: true,
      scrollback: sbRef.current || 5000,
      // Theme-matched colors (ANSI ramp + cursor/selection) from lib/themes.js;
      // background stays transparent so the space imagery shows through.
      theme: xthemeRef.current || {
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
    const serialize = new SerializeAddon()
    term.loadAddon(serialize)
    serializeRef.current = serialize
    term.open(host)
    termRef.current = term

    // WebGL renderer — much faster glyph drawing, but only where the GPU is
    // actually on (main disables it on this Linux config). Any failure —
    // load error or a later lost context — falls back to the DOM renderer.
    let webgl = null
    if (renderer !== 'dom') {
      window.nova.flags().then((f) => {
        if (!f?.gpu || !termRef.current || termRef.current !== term) return
        try {
          webgl = new WebglAddon()
          webgl.onContextLoss(() => { try { webgl.dispose() } catch { /* gone */ } webgl = null })
          term.loadAddon(webgl)
        } catch { webgl = null /* DOM renderer keeps working */ }
      }).catch(() => {})
    }

    // ----- history ghost-text autosuggest (renderer-side; no shell hooks) -----
    // We mirror the line being typed, then show the tail of the most recent
    // matching history command as dim "ghost" text; → accepts it. Purely an
    // overlay — it never injects input unless you explicitly accept.
    let lineBuf = ''
    let suggestion = ''
    let history = []
    // Seed the ghost history with frecency-ranked persisted commands (best
    // last — the suggestion lookup scans from the end).
    window.nova.history?.suggest('', '', 200).then((cmds) => {
      if (Array.isArray(cmds) && cmds.length) history = [...cmds].reverse().concat(history)
    }).catch(() => {})
    const ghost = document.createElement('div')
    ghost.className = 'term-ghost'
    ghost.style.display = 'none'
    host.appendChild(ghost)
    // Command-type coloring: a second non-interactive overlay that recolors the
    // leading command word (aries=red, git/gh=amber, …) over the shell's echo.
    const cmdEl = document.createElement('div')
    cmdEl.className = 'term-cmd'
    cmdEl.style.display = 'none'
    host.appendChild(cmdEl)

    // Shared cell metrics + screen offset for both overlays.
    const metrics = () => {
      const c = term._core?._renderService?.dimensions?.css?.cell
      const w = c && c.width ? c.width : 8.4
      const h = c && c.height ? c.height : 17
      const screen = host.querySelector('.xterm-screen')
      let ox = 0, oy = 0
      if (screen) {
        const sr = screen.getBoundingClientRect(); const hr = host.getBoundingClientRect()
        ox = sr.left - hr.left; oy = sr.top - hr.top
      }
      return { w, h, ox, oy }
    }
    const styleOverlay = (el, h) => {
      el.style.fontFamily = term.options.fontFamily
      el.style.fontSize = (term.options.fontSize || 13) + 'px'
      el.style.lineHeight = h + 'px'
    }
    const positionGhost = () => {
      if (!suggestion) { ghost.style.display = 'none'; return }
      const b = term.buffer.active
      const { w, h, ox, oy } = metrics()
      ghost.textContent = suggestion
      ghost.style.left = (ox + b.cursorX * w) + 'px'
      ghost.style.top = (oy + b.cursorY * h) + 'px'
      styleOverlay(ghost, h)
      ghost.style.display = ''
    }
    // Recolor the leading command token in place (overlay covers the echo).
    const positionCmd = () => {
      if (!csRef.current) { cmdEl.style.display = 'none'; return }
      const idx = lineBuf.search(/\S/)
      if (idx < 0) { cmdEl.style.display = 'none'; return }
      const word = lineBuf.slice(idx).split(/\s/)[0]
      const color = commandColor(word)
      if (!color) { cmdEl.style.display = 'none'; return }
      const b = term.buffer.active
      // cursor sits at end of lineBuf, so the word starts here:
      const startCol = b.cursorX - lineBuf.length + idx
      if (startCol < 0 || startCol + word.length > term.cols) { cmdEl.style.display = 'none'; return }
      const { w, h, ox, oy } = metrics()
      cmdEl.textContent = word
      cmdEl.style.color = color
      cmdEl.style.left = (ox + startCol * w) + 'px'
      cmdEl.style.top = (oy + b.cursorY * h) + 'px'
      styleOverlay(cmdEl, h)
      cmdEl.style.display = ''
    }
    // ----- command-block gutter (OSC 133-driven) -----
    // One glyph per block start in the viewport; click for actions (copy the
    // command, copy its output, re-run). All DOM overlay — never injects input;
    // markers are created via rAF, NEVER inside the OSC parser callback.
    const blocks = createBlockTracker()
    const gutter = document.createElement('div')
    gutter.className = 'term-gutter'
    host.appendChild(gutter)
    const menu = document.createElement('div')
    menu.className = 'block-menu'
    menu.style.display = 'none'
    host.appendChild(menu)
    const hideMenu = () => { menu.style.display = 'none' }
    const blockText = (hit, skipFirstLine) => {
      const b = term.buffer.active
      const last = Math.min(hit.endLine === Infinity ? b.length - 1 : hit.endLine, b.length - 1)
      const lines = []
      for (let l = hit.startLine + (skipFirstLine ? 1 : 0); l <= last; l++) {
        const row = b.getLine(l)
        if (row) lines.push(row.translateToString(true))
      }
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
      return lines.join('\n')
    }
    const showMenu = (hit, topPx) => {
      menu.innerHTML = ''
      const label = document.createElement('div')
      label.className = 'block-menu-cmd'
      label.textContent = (hit.block.cmd || '(command)').slice(0, 60)
      menu.appendChild(label)
      const add = (text, fn) => {
        const btn = document.createElement('button')
        btn.textContent = text
        btn.onclick = (e) => { e.stopPropagation(); fn(); hideMenu() }
        menu.appendChild(btn)
      }
      add('copy cmd', () => window.nova.clipboard.write(hit.block.cmd || ''))
      add('copy output', () => window.nova.clipboard.write(blockText(hit, true)))
      add('re-run', () => { if (hit.block.cmd) window.nova.pty.input(id, hit.block.cmd + '\r') })
      menu.style.top = Math.max(0, topPx - 4) + 'px'
      menu.style.display = ''
    }
    let gutterKey = ''
    const renderGutter = () => {
      if (!blocksOnRef.current) {
        if (gutter.childElementCount) { gutter.innerHTML = ''; gutterKey = '' }
        return
      }
      const b = term.buffer.active
      const { h, oy } = metrics()
      const top = b.viewportY
      const bottom = top + term.rows
      // Skip identical frames — typing must not churn overlay DOM (artifacts
      // + layout thrash on the software-rendered stack).
      const key = top + ':' + h + ':' + blocks.list().map((x) => x.marker.line + (x.running ? 'r' : x.exit)).join(',')
      if (key === gutterKey) return
      gutterKey = key
      gutter.innerHTML = ''
      for (const blk of blocks.list()) {
        const line = blk.marker.line
        if (line < top || line >= bottom) continue
        const g = document.createElement('div')
        g.className = 'term-gutter-glyph ' + (blk.running ? 'run' : blk.exit === 0 ? 'ok' : 'bad')
        g.textContent = '❯'
        g.title = blk.cmd || ''
        g.style.top = (oy + (line - top) * h) + 'px'
        g.onclick = (e) => {
          e.stopPropagation()
          const hit = blocks.at(line)
          if (hit) showMenu(hit, oy + (line - top) * h)
        }
        gutter.appendChild(g)
      }
    }
    const offScroll = term.onScroll(() => { renderGutter(); hideMenu() })
    host.addEventListener('mousedown', hideMenu)

    const refreshSuggestion = () => {
      suggestion = ''
      if (asRef.current && lineBuf.length > 0) {
        for (let i = history.length - 1; i >= 0; i--) {
          const hc = history[i]
          if (hc !== lineBuf && hc.startsWith(lineBuf)) { suggestion = hc.slice(lineBuf.length); break }
        }
      }
      positionGhost()
      positionCmd()
    }
    const resetLine = () => { lineBuf = ''; suggestion = ''; positionGhost(); positionCmd() }

    // Copy-on-select + right-click paste (via the main-process clipboard bridge).
    const offSel = term.onSelectionChange(() => {
      const sel = term.getSelection()
      if (sel) window.nova.clipboard.write(sel)
    })
    const risky = (text) => text.includes('\n') || text.includes('\r') || text.length > 500
    const onContext = (e) => {
      e.preventDefault()
      window.nova.clipboard.read().then((text) => {
        if (!text) return
        if (spRef.current && risky(text)) cbRef.current.onAskPaste?.(id, text)
        else term.paste(text)
      })
    }
    host.addEventListener('contextmenu', onContext)
    // Keyboard/browser paste path (Ctrl+Shift+V etc): intercept before xterm.
    const onPasteEvt = (e) => {
      const text = e.clipboardData?.getData('text') ?? ''
      if (!spRef.current || !risky(text)) return // let xterm paste normally
      e.preventDefault()
      e.stopPropagation()
      cbRef.current.onAskPaste?.(id, text)
    }
    host.addEventListener('paste', onPasteEvt, true)

    // Flood protection: one xterm write per animation frame, and pause the PTY
    // when xterm's write queue backs up (see lib/flood.js).
    const gate = createFloodGate({
      onPause: () => window.nova.pty.pause(id),
      onResume: () => window.nova.pty.resume(id)
    })
    const batcher = createBatcher(requestAnimationFrame)
    batcher.onFlush((data) => {
      gate.add(data.length)
      try { term.write(data, () => gate.drain(data.length)) } catch { gate.drain(data.length) }
    })
    // Replay anything captured while this pane was parked, then go live.
    if (restoreRef.current) { term.write(restoreRef.current); restoreRef.current = '' }
    if (parkBufRef.current.length) {
      batcher.push(parkBufRef.current.join(''))
      parkBufRef.current = []
    }
    sinkRef.current = (data) => batcher.push(data)
    // Broadcast input: when this pane's tab is in broadcast mode, keystrokes
    // also go to its sibling panes (peers is empty otherwise).
    const inputSub = term.onData((data) => {
      window.nova.pty.input(id, data)
      const ps = peersRef.current
      if (ps && ps.length) for (const p of ps) window.nova.pty.input(p, data)
    })
    window.nova.pty.create(id, opts)

    // Mirror typed input into lineBuf to drive the ghost suggestion. Reset on
    // anything we can't cleanly track (escape sequences / arrows / kill) so a
    // desynced buffer just yields no suggestion rather than a wrong one.
    const isPrintable = (s) => { for (const ch of s) { const c = ch.codePointAt(0); if (c < 0x20 || c === 0x7f) return false } return true }
    let lastCmd = '' // most recent submitted command line (for block labels)
    const offLine = term.onData((data) => {
      if (data === '\r' || data === '\n') {
        const cmd = lineBuf.trim()
        if (cmd) { lastCmd = cmd; history = history.filter((h) => h !== cmd); history.push(cmd); if (history.length > 500) history.shift() }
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
      // Ctrl+Up / Ctrl+Down: jump between command blocks (prompt rows).
      if (e.type === 'keydown' && e.ctrlKey && !e.shiftKey && !e.altKey && blocksOnRef.current &&
          (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        const top = term.buffer.active.viewportY
        const target = e.key === 'ArrowUp' ? blocks.prevLine(top) : blocks.nextLine(top)
        if (target != null) term.scrollToLine(target)
        else if (e.key === 'ArrowDown') term.scrollToBottom()
        return false
      }
      return true
    })

    // Shell-integration markers (OSC 133 semantic prompts + OSC 7 cwd). Consumed
    // for the status bar / timing / autosuggest and NOT rendered to the screen.
    // NOTE: we deliberately do NOT create xterm decorations from inside this OSC
    // callback — doing so corrupted the parser's render state and made typed text
    // stop painting. Exit-code feedback lives in the status bar instead.
    const oscInt = term.parser.registerOscHandler(133, (data) => {
      const t = data[0]
      if (t === 'C') {
        const cmdText = lastCmd
        cbRef.current.onCmdStart?.(id, cmdText)
        requestAnimationFrame(() => {
          if (termRef.current !== term) return
          try { blocks.onCmdStart(term.registerMarker(0), cmdText, Date.now()); renderGutter() } catch { /* disposed */ }
        })
        resetLine()
      } else if (t === 'D') {
        const exit = parseInt(data.split(';')[1] ?? '', 10)
        cbRef.current.onCmdEnd?.(id, exit)
        blocks.onCmdEnd(exit, Date.now()) // pure bookkeeping — no xterm calls here
        requestAnimationFrame(() => { if (termRef.current === term) renderGutter() })
      } else if (t === 'A') {
        cbRef.current.onPrompt?.(id)
        requestAnimationFrame(() => {
          if (termRef.current !== term) return
          try { blocks.onPrompt(term.registerMarker(0)) } catch { /* disposed */ }
        })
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
    const oscCodex = term.parser.registerOscHandler(1338, (data) => {
      try { window.nova.codex.open(data || 'start') } catch { /* codex unavailable */ }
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
      positionCmd()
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
        renderGutter()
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
      sinkRef.current = null
      batcher.clear()
      gate.reset() // ensure a paused pty resumes even mid-flood
      inputSub.dispose()
      offLine.dispose()
      ghost.remove()
      cmdEl.remove()
      offInput.dispose()
      oscInt.dispose()
      oscCwd.dispose()
      oscCodex.dispose()
      offSel.dispose()
      offScroll.dispose()
      gutter.remove()
      menu.remove()
      host.removeEventListener('mousedown', hideMenu)
      host.removeEventListener('contextmenu', onContext)
      host.removeEventListener('paste', onPasteEvt, true)
      searchAddons.delete(id)
      serializeRef.current = null
      offCursor.dispose()
      offRender.dispose()
      ro.disconnect()
      try { webgl?.dispose() } catch { /* already lost */ }
      term.dispose()
      termRef.current = null
      stepRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, parked])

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

  // Live scrollback changes from the settings slider.
  useEffect(() => {
    const term = termRef.current
    if (term && scrollback) term.options.scrollback = scrollback
  }, [scrollback])

  // Live theme changes — xterm repaints existing output in the new palette.
  useEffect(() => {
    const term = termRef.current
    if (term && xtermTheme) term.options.theme = xtermTheme
  }, [xtermTheme])

  // Live font-family changes from the settings picker.
  useEffect(() => {
    const term = termRef.current
    if (!term) return
    term.options.fontFamily = famStack(fontFamily)
    requestAnimationFrame(() => fitFnRef.current?.())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fontFamily])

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
