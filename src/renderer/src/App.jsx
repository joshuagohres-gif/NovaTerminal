import { useEffect, useMemo, useRef, useState } from 'react'
import TerminalPane from './components/Terminal'
import Background, { IMAGE_BACKGROUNDS, VIDEO_BACKGROUNDS } from './components/Background'
import SettingsPanel from './components/SettingsPanel'
import BootSequence from './components/BootSequence'
import CommandPalette from './components/CommandPalette'
import AudioLayer, { MUSIC_TRACKS } from './components/AudioLayer'
import { createTab, removeTabState } from './lib/tabs'
import { applyTheme, accentArray, THEMES } from './lib/themes'

const uid = () =>
  globalThis.crypto?.randomUUID?.() || 'id-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)

// Each tab can hold multiple terminal panes (split view). The first pane reuses
// the tab id as its PTY id; extra panes get fresh ids.
function defaultLayout(tab) {
  return { dir: 'row', panes: [{ id: tab.id, kind: tab.kind, account: tab.account }], activePane: tab.id }
}

export default function App() {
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
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [updateVersion, setUpdateVersion] = useState(null)
  const [booting, setBooting] = useState(true)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const loadedRef = useRef(false)

  const bgList = bgMode === 'video' ? VIDEO_BACKGROUNDS : IMAGE_BACKGROUNDS
  const bg = bgList[bgIndex % (bgList.length || 1)]
  const hasVideos = VIDEO_BACKGROUNDS.length > 0
  const accent = accentArray(theme)

  const tabsRef = useRef(tabs); tabsRef.current = tabs
  const activeRef = useRef(activeId); activeRef.current = activeId
  const layoutRef = useRef(layout); layoutRef.current = layout

  const layoutOf = (tab) => layoutRef.current[tab.id] || defaultLayout(tab)

  useEffect(() => { window.nova.profiles().then(setProfiles) }, [])

  // Apply the theme's CSS variables whenever it changes.
  useEffect(() => { applyTheme(theme) }, [theme])

  // When the auto-updater finishes downloading a release, surface a restart toast.
  useEffect(() => window.nova.update.onReady((v) => setUpdateVersion(v || '')), [])

  // Load persisted preferences once on startup, then seed all effect state.
  useEffect(() => {
    window.nova.settings.get().then((s) => {
      if (!s) return
      setBgMode(s.bgMode); setBgIndex(s.bgIndex); setAutoBg(s.autoBg)
      setCrt(s.crt); setCursorFx(s.cursorFx); setPowerMode(s.powerMode)
      setTheme(s.theme); setBgOpacity(s.bgOpacity); setFontSize(s.fontSize)
      setBootAnim(s.bootAnim); setAudio(s.audio); setMusic(s.music)
      setMusicTrack(s.musicTrack); setAudioVolume(s.audioVolume)
      if (s.bootAnim === false) setBooting(false) // respect a disabled boot anim
      loadedRef.current = true
    })
  }, [])

  // Persist preferences (debounced) whenever any of them change — but never
  // before the initial load, or we'd overwrite saved prefs with defaults.
  useEffect(() => {
    if (!loadedRef.current) return
    const t = setTimeout(() => window.nova.settings.set({
      bgMode, bgIndex, autoBg, crt, cursorFx, powerMode, theme,
      bgOpacity, fontSize, bootAnim, audio, music, musicTrack, audioVolume
    }), 300)
    return () => clearTimeout(t)
  }, [bgMode, bgIndex, autoBg, crt, cursorFx, powerMode, theme,
      bgOpacity, fontSize, bootAnim, audio, music, musicTrack, audioVolume])
  useEffect(() => window.nova.pty.onExit(({ id }) => onPaneExit(id)), [])
  useEffect(() => {
    if (!autoBg || bgList.length < 2) return
    const t = setInterval(() => setBgIndex((i) => (i + 1) % bgList.length), 12000)
    return () => clearInterval(t)
  }, [autoBg, bgMode, bgList.length])

  function addTab(kind, account) {
    const tab = createTab(uid(), kind, account, profiles)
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

  function splitActive(dir) {
    const tab = tabsRef.current.find((t) => t.id === activeRef.current)
    if (!tab) return
    const l = layoutOf(tab)
    const pane = { id: uid(), kind: 'shell' }
    setLayout((L) => ({ ...L, [tab.id]: { dir, panes: [...l.panes, pane], activePane: pane.id } }))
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
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        if (e.key === '=' || e.key === '+') { e.preventDefault(); setFontSize((n) => Math.min(40, n + 1)) }
        else if (e.key === '-' || e.key === '_') { e.preventDefault(); setFontSize((n) => Math.max(8, n - 1)) }
        else if (e.key === '0') { e.preventDefault(); setFontSize(13) }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
      ...THEMES.map((t) => ({ id: 'theme-' + t.id, title: 'Theme: ' + t.label, hint: 'theme', run: () => setTheme(t.id) })),
      { id: 'toggle-hum', title: 'Toggle ambient hum', hint: 'audio', run: () => setAudio((v) => !v) },
      { id: 'toggle-music', title: 'Toggle sci-fi music', hint: 'audio', run: () => setMusic((v) => !v) },
      ...(MUSIC_TRACKS.length > 1 ? [{ id: 'music-next', title: 'Next music track', hint: 'audio', run: () => setMusicTrack((t) => (t + 1) % MUSIC_TRACKS.length) }] : []),
      { id: 'settings', title: 'Open settings…', hint: 'settings', run: () => setSettingsOpen(true) }
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profiles, bgMode, hasVideos])

  return (
    <div className={'app' + (crt ? ' crt' : '')}>
      <Background src={bg?.src} opacity={bgOpacity} />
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
              >
                <span className="tab-title">{t.title}</span>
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
                    {l.panes.map((pane) => (
                      <div
                        key={pane.id}
                        className={'pane-cell' + (t.id === activeId && pane.id === l.activePane ? ' focused' : '')}
                        onMouseDown={() => focusPane(t.id, pane.id)}
                      >
                        <TerminalPane
                          id={pane.id}
                          active={t.id === activeId}
                          focused={t.id === activeId && pane.id === l.activePane}
                          opts={{ kind: pane.kind, account: pane.account }}
                          cursorFx={cursorFx}
                          accent={accent}
                          powerMode={powerMode}
                          fontSize={fontSize}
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
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {crt && <div className="crt-overlay" />}

      {booting && <BootSequence onDone={() => setBooting(false)} />}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={{
          theme, setTheme, crt, setCrt, cursorFx, setCursorFx,
          powerMode, setPowerMode, bootAnim, setBootAnim, autoBg, setAutoBg,
          bgOpacity, setBgOpacity, fontSize, setFontSize,
          audio, setAudio, music, setMusic, audioVolume, setAudioVolume,
          musicTrack, setMusicTrack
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
