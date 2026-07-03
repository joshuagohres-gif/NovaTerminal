import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import TerminalPane from './components/Terminal'
import Background, { IMAGE_BACKGROUNDS, VIDEO_BACKGROUNDS } from './components/Background'
import SettingsPanel from './components/SettingsPanel'
import BootSequence from './components/BootSequence'
import WelcomeModal from './components/WelcomeModal'
import CommandPalette from './components/CommandPalette'
import SearchBar from './components/SearchBar'
import HistorySearch from './components/HistorySearch'
import PasteConfirm from './components/PasteConfirm'
import StatusBar from './components/StatusBar'
import AudioLayer, { MUSIC_TRACKS } from './components/AudioLayer'
import { createTab, removeTabState } from './lib/tabs'
import { applyTheme, accentArray, xtermTheme, THEMES } from './lib/themes'
import { playChime } from './lib/chime'
import { resolvePerfActive, createJankProbe } from './lib/perfMode'

const uid = () =>
  globalThis.crypto?.randomUUID?.() || 'id-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)

// Each tab can hold multiple terminal panes (split view). The first pane reuses
// the tab id as its PTY id; extra panes get fresh ids.
function defaultLayout(tab) {
  return { dir: 'row', panes: [{ id: tab.id, kind: tab.kind, account: tab.account, cwd: tab.cwd, cmd: tab.cmd }], activePane: tab.id }
}

export default function App({ quake = false }) {
  const first = useRef(null)
  if (!first.current) first.current = createTab(uid(), 'shell')

  const [profiles, setProfiles] = useState([])
  const [tabs, setTabs] = useState([first.current])
  const [activeId, setActiveId] = useState(first.current.id)
  const [newOpen, setNewOpen] = useState(false)
  const [layout, setLayout] = useState({}) // tabId -> { dir, panes:[{id,kind,account}], activePane }

  const [bgMode, setBgMode] = useState('image')
  const [bgIndex, setBgIndex] = useState(0)
  const [autoBg, setAutoBg] = useState(false)
  const [crt, setCrt] = useState(false)
  const [cursorFx, setCursorFx] = useState(true)
  const [powerMode, setPowerMode] = useState(false)
  const [theme, setTheme] = useState('golden')
  const [bgOpacity, setBgOpacity] = useState(1)
  const [fontSize, setFontSize] = useState(13)
  const [bootAnim, setBootAnim] = useState(true)
  const [audio, setAudio] = useState(false)
  const [music, setMusic] = useState(false)
  const [musicTrack, setMusicTrack] = useState(0)
  const [audioVolume, setAudioVolume] = useState(0.5)
  const [shellIntegration, setShellIntegration] = useState(true)
  const [notifyDone, setNotifyDone] = useState(true)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [autosuggest, setAutosuggest] = useState(true)
  const [cmdColors, setCmdColors] = useState(true)
  const [pauseBgOnBlur, setPauseBgOnBlur] = useState(true)
  const [perfMode, setPerfMode] = useState('off')
  const [scrollback, setScrollback] = useState(5000)
  const [parkTabs, setParkTabs] = useState(true)
  const [renderer, setRenderer] = useState('auto')
  const [cmdBlocks, setCmdBlocks] = useState(true)
  const [notifySecs, setNotifySecs] = useState(8)
  const [historyLog, setHistoryLog] = useState(true)
  const [safePaste, setSafePaste] = useState(true)
  const [histOpen, setHistOpen] = useState(false)
  const [pasteReq, setPasteReq] = useState(null) // {paneId, text}
  const [broadcastTabs, setBroadcastTabs] = useState(() => new Set())
  const [clipHist, setClipHist] = useState([])
  const [fontFamily, setFontFamily] = useState('')
  const [bgInterval, setBgInterval] = useState(12)
  const [bgShuffle, setBgShuffle] = useState(false)
  const [customThemes, setCustomThemes] = useState([])
  const [launchProfiles, setLaunchProfiles] = useState([])
  const [quakeEnabled, setQuakeEnabled] = useState(true)
  const [quakeHideOnBlur, setQuakeHideOnBlur] = useState(true)
  const [framelessPref, setFramelessPref] = useState(false)
  const [glassPanels, setGlassPanels] = useState(true)
  const [sysStats, setSysStats] = useState(true)
  const [onBattery, setOnBattery] = useState(false)
  const [janky, setJanky] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const osReduce = useRef(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false)
  const [updateVersion, setUpdateVersion] = useState(null)
  const [booting, setBooting] = useState(!quake) // quake window skips the boot cinematic
  const [frameless, setFramelessActive] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [renamingId, setRenamingId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const loadedRef = useRef(false)
  const sessionLoadedRef = useRef(false)
  const dragId = useRef(null)

  const bgList = bgMode === 'video' ? VIDEO_BACKGROUNDS : IMAGE_BACKGROUNDS
  const bg = bgList[bgIndex % (bgList.length || 1)]
  const hasVideos = VIDEO_BACKGROUNDS.length > 0
  const allThemes = useMemo(() => [...THEMES, ...customThemes], [customThemes])
  // A tab can override the global theme; the override applies while it's active.
  const activeTab = tabs.find((t) => t.id === activeId)
  const effTheme = activeTab?.theme || theme
  const accent = accentArray(effTheme, customThemes)
  const termTheme = useMemo(() => xtermTheme(effTheme, customThemes), [effTheme, customThemes])
  const motionReduced = reduceMotion || osReduce.current
  // Performance mode suppresses the expensive cosmetics (video decode, trail,
  // sparks, CRT) without touching functionality. AUTO watches battery + jank.
  const perfActive = resolvePerfActive(perfMode, { onBattery, janky })
  const fxCursor = cursorFx && !perfActive
  const fxPower = powerMode && !perfActive
  const fxCrt = crt && !perfActive

  const tabsRef = useRef(tabs); tabsRef.current = tabs
  const activeRef = useRef(activeId); activeRef.current = activeId
  const layoutRef = useRef(layout); layoutRef.current = layout

  const layoutOf = (tab) => layoutRef.current[tab.id] || defaultLayout(tab)

  // Per-pane shell-integration info (cwd / running / last exit / duration),
  // fed by the OSC 133/7 markers. Kept in a ref (updated on every command, not
  // per-render) and mirrored into state only for the active pane so the status
  // bar / reactive background can react without a re-render storm.
  const paneInfoRef = useRef({})
  const [activeInfo, setActiveInfo] = useState({})
  const activePaneId = () => {
    const l = layoutRef.current[activeRef.current]
    return l ? l.activePane : activeRef.current
  }
  const updatePaneInfo = (id, patch) => {
    const next = { ...(paneInfoRef.current[id] || {}), ...patch }
    paneInfoRef.current[id] = next
    if (id === activePaneId()) setActiveInfo(next)
  }
  const termHandlers = {
    onCwd: (id, cwd) => updatePaneInfo(id, { cwd }),
    onCmdStart: (id, cmd) => updatePaneInfo(id, { running: true, startTs: Date.now(), exit: undefined, cmd }),
    onCmdEnd: (id, exit) => {
      const info = paneInfoRef.current[id] || {}
      const durationMs = info.startTs ? Date.now() - info.startTs : null
      updatePaneInfo(id, { running: false, exit, durationMs })
      // Persist to command history (main-side JSONL; skipped when disabled).
      if (historyLog && info.cmd) {
        window.nova.history.record({ cmd: info.cmd, cwd: info.cwd || '', exit, durationMs, ts: Date.now() })
      }
      // Alert when a long command finishes while the window isn't focused.
      if (notifyDone && durationMs != null && durationMs >= notifySecs * 1000 && !document.hasFocus()) {
        try {
          const label = info.cmd ? `\`${String(info.cmd).slice(0, 48)}\`` : 'Command'
          const n = new Notification('NovaTerminal', { body: `${label} finished (exit ${exit}) in ${Math.round(durationMs / 1000)}s` })
          n.onclick = () => { try { window.focus() } catch { /* best effort */ } }
        } catch { /* notifications unavailable */ }
        playChime(0.04 + audioVolume * 0.15)
      }
    }
  }

  useEffect(() => { window.nova.profiles().then(setProfiles) }, [])
  useEffect(() => { window.nova.flags().then((f) => setFramelessActive(!!f?.frameless)) }, [])

  // AUTO performance mode inputs: battery discharge + sustained frame jank.
  useEffect(() => {
    if (perfMode !== 'auto') { setOnBattery(false); setJanky(false); return }
    let bat = null
    const upd = () => setOnBattery(bat ? !bat.charging : false)
    navigator.getBattery?.().then((b) => { bat = b; upd(); b.addEventListener('chargingchange', upd) }).catch(() => {})
    const probe = createJankProbe({ onChange: setJanky })
    let raf = 0
    let stopped = false
    let last = performance.now()
    const loop = (ts) => {
      if (stopped) return
      probe.sample(ts, ts - last)
      last = ts
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      bat?.removeEventListener('chargingchange', upd)
    }
  }, [perfMode])

  // Apply the effective theme's CSS variables (global or per-tab override).
  useEffect(() => { applyTheme(effTheme, customThemes) }, [effTheme, customThemes])

  // Refresh the mirrored active-pane info when the active tab/pane changes.
  useEffect(() => { setActiveInfo(paneInfoRef.current[activePaneId()] || {}) }, [activeId, layout])

  // When the auto-updater finishes downloading a release, surface a restart toast.
  useEffect(() => window.nova.update.onReady((v) => setUpdateVersion(v || '')), [])

  // Restore the last session's tabs + splits (PTYs respawn fresh in each pane's
  // saved cwd). Kill the throwaway default pane spawned on first render.
  useEffect(() => {
    if (quake) { sessionLoadedRef.current = true; return } // quake = scratch terminal, no session
    window.nova.session.get().then((snap) => {
      if (snap && Array.isArray(snap.tabs) && snap.tabs.length) {
        window.nova.pty.kill(first.current.id)
        setTabs(snap.tabs)
        setLayout(snap.layout && typeof snap.layout === 'object' ? snap.layout : {})
        const ok = snap.activeId && snap.tabs.some((t) => t.id === snap.activeId)
        setActiveId(ok ? snap.activeId : snap.tabs[0].id)
      }
      sessionLoadedRef.current = true
    })
  }, [])

  // Persist the session (debounced) after the initial restore. Panes store their
  // latest known cwd so a restore reopens them in the right place.
  useEffect(() => {
    if (!sessionLoadedRef.current || quake) return
    const liveCwd = (id, fallback) => paneInfoRef.current[id]?.cwd || fallback
    const snap = {
      activeId,
      tabs: tabs.map((t) => ({ id: t.id, title: t.title, kind: t.kind, account: t.account, customTitle: t.customTitle, cwd: liveCwd(t.id, t.cwd), cmd: t.cmd, theme: t.theme })),
      layout: Object.fromEntries(Object.entries(layout).map(([k, l]) => [k, {
        dir: l.dir, activePane: l.activePane, sizes: l.sizes,
        panes: l.panes.map((p) => ({ id: p.id, kind: p.kind, account: p.account, cwd: liveCwd(p.id, p.cwd), cmd: p.cmd }))
      }]))
    }
    const t = setTimeout(() => window.nova.session.set(snap), 400)
    return () => clearTimeout(t)
  }, [tabs, layout, activeId])

  // Load persisted preferences once on startup, then seed all effect state.
  useEffect(() => {
    window.nova.settings.get().then((s) => {
      if (!s) return
      setBgMode(s.bgMode); setBgIndex(s.bgIndex); setAutoBg(s.autoBg)
      setCrt(s.crt); setCursorFx(s.cursorFx); setPowerMode(s.powerMode)
      setTheme(s.theme); setBgOpacity(s.bgOpacity); setFontSize(s.fontSize)
      setBootAnim(s.bootAnim); setAudio(s.audio); setMusic(s.music)
      setMusicTrack(s.musicTrack); setAudioVolume(s.audioVolume)
      setShellIntegration(s.shellIntegration)
      setNotifyDone(s.notifyDone)
      setReduceMotion(s.reduceMotion)
      setAutosuggest(s.autosuggest)
      setCmdColors(s.cmdColors)
      setPauseBgOnBlur(s.pauseBgOnBlur)
      setPerfMode(s.perfMode)
      setScrollback(s.scrollback)
      setParkTabs(s.parkTabs)
      setRenderer(s.renderer)
      setCmdBlocks(s.cmdBlocks)
      setNotifySecs(s.notifySecs)
      setHistoryLog(s.historyLog)
      setSafePaste(s.safePaste)
      setFontFamily(s.fontFamily)
      setBgInterval(s.bgInterval)
      setBgShuffle(s.bgShuffle)
      setCustomThemes(Array.isArray(s.customThemes) ? s.customThemes : [])
      setLaunchProfiles(Array.isArray(s.launchProfiles) ? s.launchProfiles : [])
      setQuakeEnabled(s.quakeEnabled)
      setQuakeHideOnBlur(s.quakeHideOnBlur)
      setFramelessPref(s.frameless)
      setGlassPanels(s.glassPanels)
      setSysStats(s.sysStats)
      if (!s.seenWelcome) setWelcomeOpen(true)
      // Skip the boot animation if disabled or motion is reduced (setting or OS).
      if (s.bootAnim === false || s.reduceMotion || osReduce.current) setBooting(false)
      loadedRef.current = true
    })
  }, [])

  // Persist preferences (debounced) whenever any of them change — but never
  // before the initial load, or we'd overwrite saved prefs with defaults.
  useEffect(() => {
    if (!loadedRef.current) return
    const t = setTimeout(() => window.nova.settings.set({
      bgMode, bgIndex, autoBg, crt, cursorFx, powerMode, theme,
      bgOpacity, fontSize, bootAnim, audio, music, musicTrack, audioVolume, shellIntegration, notifyDone, reduceMotion, autosuggest, cmdColors,
      pauseBgOnBlur, perfMode, scrollback, parkTabs, renderer, cmdBlocks, notifySecs,
      historyLog, safePaste, fontFamily, bgInterval, bgShuffle, customThemes, launchProfiles,
      quakeEnabled, quakeHideOnBlur, frameless: framelessPref, glassPanels, sysStats
    }), 300)
    return () => clearTimeout(t)
  }, [bgMode, bgIndex, autoBg, crt, cursorFx, powerMode, theme,
      bgOpacity, fontSize, bootAnim, audio, music, musicTrack, audioVolume, shellIntegration, notifyDone, reduceMotion, autosuggest, cmdColors,
      pauseBgOnBlur, perfMode, scrollback, parkTabs, renderer, cmdBlocks, notifySecs,
      historyLog, safePaste, fontFamily, bgInterval, bgShuffle, customThemes, launchProfiles,
      quakeEnabled, quakeHideOnBlur, framelessPref, glassPanels, sysStats])
  useEffect(() => window.nova.pty.onExit(({ id }) => onPaneExit(id)), [])
  useEffect(() => {
    if (!autoBg || bgList.length < 2) return
    const step = () => setBgIndex((i) => {
      if (!bgShuffle) return (i + 1) % bgList.length
      let n = i
      while (n === i) n = Math.floor(Math.random() * bgList.length)
      return n
    })
    const t = setInterval(step, Math.max(3, bgInterval) * 1000)
    return () => clearInterval(t)
  }, [autoBg, bgMode, bgList.length, bgInterval, bgShuffle])

  function addProfileTab(p) {
    const tab = { id: uid(), title: p.name, kind: 'custom', cmd: p.cmd, cwd: p.cwd || paneInfoRef.current[activePaneId()]?.cwd, theme: p.theme || undefined }
    setTabs((t) => [...t, tab])
    setActiveId(tab.id)
    setNewOpen(false)
  }

  function addTab(kind, account) {
    const tab = createTab(uid(), kind, account, profiles)
    tab.cwd = paneInfoRef.current[activePaneId()]?.cwd // open in the active pane's dir
    setTabs((t) => [...t, tab])
    setActiveId(tab.id)
    setNewOpen(false)
  }

  function killTabPtys(tabId) {
    const l = layoutRef.current[tabId]
    if (l) l.panes.forEach((p) => window.nova.pty.kill(p.id))
    else window.nova.pty.kill(tabId)
  }

  function removeTab(id) {
    killTabPtys(id)
    setLayout((L) => { const n = { ...L }; delete n[id]; return n })
    const res = removeTabState(tabsRef.current, activeRef.current, id, uid())
    setTabs(res.tabs)
    setActiveId(res.activeId)
  }
  const closeTab = (id, e) => { e.stopPropagation(); removeTab(id) }

  function startRename(t) { setRenamingId(t.id); setRenameValue(t.title) }
  function commitRename(id) {
    const title = renameValue.trim()
    setTabs((ts) => ts.map((t) => (t.id === id ? { ...t, title: title || t.title, customTitle: title || t.customTitle } : t)))
    setRenamingId(null)
  }
  function reorderTabs(fromId, toId) {
    if (!fromId || fromId === toId) return
    setTabs((ts) => {
      const arr = [...ts]
      const fi = arr.findIndex((t) => t.id === fromId)
      const ti = arr.findIndex((t) => t.id === toId)
      if (fi < 0 || ti < 0) return ts
      const [m] = arr.splice(fi, 1)
      arr.splice(ti, 0, m)
      return arr
    })
  }

  function splitActive(dir) {
    const tab = tabsRef.current.find((t) => t.id === activeRef.current)
    if (!tab) return
    const l = layoutOf(tab)
    const pane = { id: uid(), kind: 'shell', cwd: paneInfoRef.current[activePaneId()]?.cwd }
    setLayout((L) => ({ ...L, [tab.id]: { dir, panes: [...l.panes, pane], activePane: pane.id } }))
  }
  // Drag a divider to resize adjacent panes. Stores per-pane flex-grow weights
  // in layout.sizes; the drag is absolute (captured start + delta) so it doesn't drift.
  function startResize(tabId, i, e) {
    e.preventDefault(); e.stopPropagation()
    const l = layoutRef.current[tabId]
    if (!l) return
    const container = e.currentTarget.parentElement
    const rect = container.getBoundingClientRect()
    const horizontal = l.dir === 'row'
    const total = horizontal ? rect.width : rect.height
    const sizes = l.sizes && l.sizes.length === l.panes.length ? [...l.sizes] : l.panes.map(() => 1)
    const sumGrow = sizes.reduce((a, b) => a + b, 0) || 1
    const start = horizontal ? e.clientX : e.clientY
    const move = (ev) => {
      const cur = horizontal ? ev.clientX : ev.clientY
      const deltaGrow = (sumGrow * (cur - start)) / (total || 1)
      const next = [...sizes]
      next[i] = Math.max(0.15, sizes[i] + deltaGrow)
      next[i + 1] = Math.max(0.15, sizes[i + 1] - deltaGrow)
      setLayout((L) => ({ ...L, [tabId]: { ...L[tabId], sizes: next } }))
    }
    const up = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }
  function focusPane(tabId, paneId) {
    const l = layoutRef.current[tabId]
    if (!l || l.activePane === paneId) return
    setLayout((L) => ({ ...L, [tabId]: { ...l, activePane: paneId } }))
  }
  function closePane(tabId, paneId, e) {
    if (e) e.stopPropagation()
    const tab = tabsRef.current.find((t) => t.id === tabId)
    const l = layoutRef.current[tabId] || (tab && defaultLayout(tab))
    if (!l) return
    const rest = l.panes.filter((p) => p.id !== paneId)
    window.nova.pty.kill(paneId)
    if (rest.length === 0) { removeTab(tabId); return }
    setLayout((L) => ({ ...L, [tabId]: { ...l, panes: rest, activePane: rest[rest.length - 1].id } }))
  }
  function onPaneExit(paneId) {
    for (const t of tabsRef.current) {
      const l = layoutOf(t)
      if (l.panes.some((p) => p.id === paneId)) {
        if (l.panes.length === 1) removeTab(t.id)
        else closePane(t.id, paneId)
        return
      }
    }
  }

  // Global shortcuts: Ctrl+Shift+P command palette; Ctrl +/−/0 font zoom.
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); setPaletteOpen((o) => !o); return }
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyF') { e.preventDefault(); setSearchOpen((o) => !o); return }
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyR') { e.preventDefault(); setHistOpen((o) => !o); return }
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); setFontSize((n) => Math.min(40, n + 1)) }
        else if (e.key === '-' || e.key === '_') { e.preventDefault(); setFontSize((n) => Math.max(8, n - 1)) }
        else if (e.key === '0') { e.preventDefault(); setFontSize(13) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Refresh the clipboard-history entries whenever the palette opens.
  useEffect(() => {
    if (paletteOpen) window.nova.clipboard.history().then((h) => setClipHist(Array.isArray(h) ? h : []))
  }, [paletteOpen])

  const toggleBroadcast = () => {
    const tid = activeRef.current
    setBroadcastTabs((prev) => {
      const next = new Set(prev)
      if (next.has(tid)) next.delete(tid)
      else next.add(tid)
      return next
    })
  }

  // Actions available in the command palette. Rebuilt when the profile list or
  // background mode changes so labels/handlers stay current.
  const commands = useMemo(() => {
    const list = bgMode === 'video' ? VIDEO_BACKGROUNDS : IMAGE_BACKGROUNDS
    return [
      { id: 'new-shell', title: 'New shell tab', hint: 'tab', run: () => addTab('shell') },
      ...profiles.map((p) => ({ id: 'claude-' + p.id, title: 'New Claude tab · ' + p.label, hint: 'tab', run: () => addTab('claude', p.id) })),
      { id: 'split-row', title: 'Split left / right', hint: '⬌', run: () => splitActive('row') },
      { id: 'split-col', title: 'Split top / bottom', hint: '⬍', run: () => splitActive('col') },
      { id: 'bg-next', title: 'Next background', hint: 'background', run: () => setBgIndex((i) => (i + 1) % (list.length || 1)) },
      { id: 'bg-mode', title: bgMode === 'video' ? 'Use image backgrounds' : 'Use video backgrounds', hint: 'background', run: () => { if (hasVideos) { setBgMode((m) => (m === 'video' ? 'image' : 'video')); setBgIndex(0) } } },
      { id: 'toggle-auto', title: 'Toggle auto-cycle backgrounds', hint: 'effect', run: () => setAutoBg((v) => !v) },
      { id: 'toggle-crt', title: 'Toggle CRT / scanlines', hint: 'effect', run: () => setCrt((v) => !v) },
      { id: 'toggle-trail', title: 'Toggle cursor trail', hint: 'effect', run: () => setCursorFx((v) => !v) },
      { id: 'toggle-power', title: 'Toggle power mode', hint: 'effect', run: () => setPowerMode((v) => !v) },
      ...allThemes.map((t) => ({ id: 'theme-' + t.id, title: 'Theme: ' + t.label, hint: 'theme', run: () => setTheme(t.id) })),
      ...allThemes.map((t) => ({ id: 'tabtheme-' + t.id, title: 'Tab theme: ' + t.label, hint: 'this tab only', run: () => setTabs((ts) => ts.map((x) => (x.id === activeRef.current ? { ...x, theme: t.id } : x))) })),
      { id: 'tabtheme-clear', title: 'Tab theme: follow global', hint: 'this tab only', run: () => setTabs((ts) => ts.map((x) => (x.id === activeRef.current ? { ...x, theme: undefined } : x))) },
      ...launchProfiles.map((p) => ({ id: 'launch-' + p.id, title: 'New tab · ' + p.name, hint: 'profile', run: () => addProfileTab(p) })),
      { id: 'toggle-hum', title: 'Toggle ambient hum', hint: 'audio', run: () => setAudio((v) => !v) },
      { id: 'toggle-music', title: 'Toggle sci-fi music', hint: 'audio', run: () => setMusic((v) => !v) },
      ...(MUSIC_TRACKS.length > 1 ? [{ id: 'music-next', title: 'Next music track', hint: 'audio', run: () => setMusicTrack((t) => (t + 1) % MUSIC_TRACKS.length) }] : []),
      { id: 'perf-mode', title: 'Performance mode: cycle off / on / auto', hint: 'effect', run: () => setPerfMode((m) => (m === 'off' ? 'on' : m === 'on' ? 'auto' : 'off')) },
      { id: 'hist-search', title: 'Search command history', hint: 'Ctrl+Shift+R', run: () => setHistOpen(true) },
      { id: 'broadcast', title: 'Toggle broadcast input (this tab\u2019s panes)', hint: '\u21f6', run: toggleBroadcast },
      ...clipHist.map((t, i) => ({ id: 'clip-' + i, title: 'Paste: ' + (t.length > 48 ? t.slice(0, 48) + '\u2026' : t).replace(/\n/g, ' \u23ce '), hint: 'clipboard', run: () => window.nova.pty.input(activePaneId(), t) })),
      { id: 'search', title: 'Search scrollback', hint: 'Ctrl+Shift+F', run: () => setSearchOpen(true) },
      { id: 'settings', title: 'Open settings…', hint: 'settings', run: () => setSettingsOpen(true) }
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profiles, bgMode, hasVideos, clipHist, allThemes, launchProfiles])

  return (
    <div className={'app' + (fxCrt ? ' crt' : '') + (motionReduced ? ' reduce-motion' : '') + (frameless ? ' frameless' : '') + (quake ? ' quake' : '') + (glassPanels && !perfActive ? ' glass' : '')}>
      <Background src={bg?.src} opacity={bgOpacity} dim={!!activeInfo.running} pauseOnBlur={pauseBgOnBlur} forcePause={perfActive} />
      <AudioLayer
        hum={audio}
        music={music}
        musicTrack={musicTrack}
        volume={audioVolume}
        onTrackEnd={() => setMusicTrack((t) => (t + 1) % (MUSIC_TRACKS.length || 1))}
      />

      <header className="topbar">
        <div className="brand">
          <span className="logo">✦</span> Nova<span className="brand-dim">Terminal</span>
        </div>
        <div className="spacer" />
        <div className="controls">
          <button className="ctl ctl-bg" onClick={() => setBgIndex((i) => (i + 1) % (bgList.length || 1))} title="Next background">
            ✦ {bg?.name || '—'}
          </button>
          <button
            className={'ctl' + (bgMode === 'video' ? ' on' : '')}
            disabled={!hasVideos}
            onClick={() => { setBgMode((m) => (m === 'video' ? 'image' : 'video')); setBgIndex(0) }}
            title={hasVideos ? 'Toggle video backgrounds' : 'No videos in assets/videos yet'}
          >
            Video
          </button>
          <button className={'ctl' + (autoBg ? ' on' : '')} onClick={() => setAutoBg((v) => !v)} title="Auto-cycle backgrounds">Auto</button>
          <button className={'ctl' + (crt ? ' on' : '')} onClick={() => setCrt((v) => !v)} title="CRT / scanline effect">CRT</button>
          <button className={'ctl' + (cursorFx ? ' on' : '')} onClick={() => setCursorFx((v) => !v)} title="Cursor trail effect">Trail</button>
          <button className="ctl ctl-gear" onClick={() => setSettingsOpen(true)} title="Settings">⚙</button>
          {frameless && (
            <div className="win-btns">
              <button className="win-btn" onClick={() => window.nova.win.minimize()} title="Minimize">–</button>
              <button className="win-btn" onClick={() => window.nova.win.maximize()} title="Maximize">□</button>
              <button className="win-btn close" onClick={() => window.nova.win.close()} title="Close">×</button>
            </div>
          )}
        </div>
      </header>

      <div className="workspace">
        <section className="pane term-pane">
          <div className="tabbar">
            {tabs.map((t) => (
              <div
                key={t.id}
                className={'tab' + (t.id === activeId ? ' active' : '')}
                onClick={() => setActiveId(t.id)}
                draggable={renamingId !== t.id}
                onDragStart={() => { dragId.current = t.id }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); reorderTabs(dragId.current, t.id); dragId.current = null }}
              >
                {renamingId === t.id ? (
                  <input
                    className="tab-rename"
                    autoFocus
                    value={renameValue}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename(t.id)
                      else if (e.key === 'Escape') setRenamingId(null)
                    }}
                    onBlur={() => commitRename(t.id)}
                  />
                ) : (
                  <span className="tab-title" onDoubleClick={(e) => { e.stopPropagation(); startRename(t) }}>{t.title}</span>
                )}
                <span className="tab-close" onClick={(e) => closeTab(t.id, e)}>×</span>
              </div>
            ))}
            <div className="dropdown">
              <button className="tab-add" onClick={() => setNewOpen((o) => !o)} title="New tab">+</button>
              {newOpen && (
                <>
                  <div className="dropdown-backdrop" onClick={() => setNewOpen(false)} />
                  <ul className="dropdown-menu left">
                    <li onClick={() => addTab('shell')}>New shell</li>
                    {profiles.map((p) => (
                      <li key={p.id} onClick={() => addTab('claude', p.id)}>Claude · {p.label}</li>
                    ))}
                    {launchProfiles.map((p) => (
                      <li key={p.id} onClick={() => addProfileTab(p)}>▶ {p.name}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            <div className="tabbar-spacer" />
            <button className="tab-add split" onClick={() => splitActive('row')} title="Split left/right">⬌</button>
            <button className="tab-add split" onClick={() => splitActive('col')} title="Split top/bottom">⬍</button>
          </div>

          <div className="term-stack">
            {tabs.map((t) => {
              const l = layoutOf(t)
              return (
                <div key={t.id} className={'term-slot' + (t.id === activeId ? ' active' : '')}>
                  <div className={'panes ' + l.dir}>
                    {l.panes.map((pane, i) => (
                      <Fragment key={pane.id}>
                      {i > 0 && (
                        <div
                          className={'pane-divider ' + l.dir}
                          onMouseDown={(e) => startResize(t.id, i - 1, e)}
                        />
                      )}
                      <div
                        className={'pane-cell' + (t.id === activeId && pane.id === l.activePane ? ' focused' : '') + (broadcastTabs.has(t.id) && l.panes.length > 1 ? ' broadcast' : '')}
                        style={{ flexGrow: l.sizes?.[i] ?? 1 }}
                        onMouseDown={() => focusPane(t.id, pane.id)}
                      >
                        <TerminalPane
                          id={pane.id}
                          active={t.id === activeId}
                          focused={t.id === activeId && pane.id === l.activePane}
                          opts={{ kind: pane.kind, account: pane.account, cwd: pane.cwd, cmd: pane.cmd }}
                          cursorFx={fxCursor}
                          accent={accent}
                          powerMode={fxPower}
                          fontSize={fontSize}
                          fontFamily={fontFamily}
                          xtermTheme={termTheme}
                          reduceMotion={motionReduced}
                          autosuggest={autosuggest}
                          cmdColors={cmdColors}
                          scrollback={scrollback}
                          parkTabs={parkTabs}
                          renderer={renderer}
                          cmdBlocks={cmdBlocks}
                          safePaste={safePaste}
                          peers={broadcastTabs.has(t.id) ? l.panes.map((p) => p.id).filter((pid) => pid !== pane.id) : undefined}
                          onAskPaste={(paneId, text) => setPasteReq({ paneId, text })}
                          onCwd={termHandlers.onCwd}
                          onCmdStart={termHandlers.onCmdStart}
                          onCmdEnd={termHandlers.onCmdEnd}
                        />
                        {l.panes.length > 1 && (
                          <button
                            className="pane-close"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => closePane(t.id, pane.id, e)}
                            title="Close pane"
                          >×</button>
                        )}
                      </div>
                      </Fragment>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <StatusBar info={activeInfo} themeId={effTheme} customThemes={customThemes} perfActive={perfActive} sysStats={sysStats} />

      {fxCrt && <div className="crt-overlay" />}

      {booting && !motionReduced && <BootSequence onDone={() => setBooting(false)} />}

      {welcomeOpen && (
        <WelcomeModal onClose={() => { setWelcomeOpen(false); window.nova.settings.set({ seenWelcome: true }) }} />
      )}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />

      {searchOpen && <SearchBar paneId={activePaneId()} onClose={() => setSearchOpen(false)} />}

      {histOpen && <HistorySearch paneId={activePaneId()} onClose={() => setHistOpen(false)} />}

      {pasteReq && (
        <PasteConfirm
          text={pasteReq.text}
          onConfirm={() => { window.nova.pty.input(pasteReq.paneId, pasteReq.text); setPasteReq(null) }}
          onCancel={() => setPasteReq(null)}
        />
      )}

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={{
          theme, setTheme, crt, setCrt, cursorFx, setCursorFx,
          powerMode, setPowerMode, bootAnim, setBootAnim, autoBg, setAutoBg,
          bgOpacity, setBgOpacity, fontSize, setFontSize,
          audio, setAudio, music, setMusic, audioVolume, setAudioVolume,
          musicTrack, setMusicTrack, shellIntegration, setShellIntegration,
          notifyDone, setNotifyDone, reduceMotion, setReduceMotion,
          autosuggest, setAutosuggest, cmdColors, setCmdColors,
          pauseBgOnBlur, setPauseBgOnBlur, perfMode, setPerfMode, perfActive,
          scrollback, setScrollback, parkTabs, setParkTabs,
          renderer, setRenderer, cmdBlocks, setCmdBlocks, notifySecs, setNotifySecs,
          historyLog, setHistoryLog, safePaste, setSafePaste,
          fontFamily, setFontFamily, bgInterval, setBgInterval, bgShuffle, setBgShuffle,
          customThemes, setCustomThemes, launchProfiles, setLaunchProfiles,
          quakeEnabled, setQuakeEnabled, quakeHideOnBlur, setQuakeHideOnBlur,
          framelessPref, setFramelessPref, framelessActive: frameless,
          glassPanels, setGlassPanels, sysStats, setSysStats
        }}
      />

      {updateVersion !== null && (
        <div className="update-toast">
          <span>Update {updateVersion && <b>v{updateVersion}</b>} downloaded.</span>
          <button className="btn" onClick={() => window.nova.update.install()}>Restart</button>
          <button className="toast-x" onClick={() => setUpdateVersion(null)} title="Dismiss">×</button>
        </div>
      )}
    </div>
  )
}
