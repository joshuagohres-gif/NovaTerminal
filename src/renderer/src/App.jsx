import { useEffect, useRef, useState } from 'react'
import TerminalPane from './components/Terminal'
import Background, { IMAGE_BACKGROUNDS, VIDEO_BACKGROUNDS } from './components/Background'
import { createTab, removeTabState } from './lib/tabs'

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

  const bgList = bgMode === 'video' ? VIDEO_BACKGROUNDS : IMAGE_BACKGROUNDS
  const bg = bgList[bgIndex % (bgList.length || 1)]
  const hasVideos = VIDEO_BACKGROUNDS.length > 0

  const tabsRef = useRef(tabs); tabsRef.current = tabs
  const activeRef = useRef(activeId); activeRef.current = activeId
  const layoutRef = useRef(layout); layoutRef.current = layout

  const layoutOf = (tab) => layoutRef.current[tab.id] || defaultLayout(tab)

  useEffect(() => { window.nova.profiles().then(setProfiles) }, [])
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

  return (
    <div className={'app' + (crt ? ' crt' : '')}>
      <Background src={bg?.src} />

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
    </div>
  )
}
