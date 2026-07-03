import { useEffect, useState } from 'react'
import { THEMES, makeCustomTheme } from '../lib/themes'
import { MUSIC_TRACKS } from './AudioLayer'

const FONT_SUGGESTIONS = ['JetBrains Mono', 'Fira Code', 'Cascadia Code', 'Ubuntu Mono', 'DejaVu Sans Mono', 'Hack', 'Source Code Pro']
const uid = () => globalThis.crypto?.randomUUID?.() || 'p-' + Date.now() + '-' + Math.floor(Math.random() * 1e6)

function Toggle({ label, hint, on, onChange }) {
  return (
    <div className="set-row">
      <div className="set-label">{label}{hint && <span className="set-hint">{hint}</span>}</div>
      <button className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)} aria-pressed={on}>
        <span className="switch-knob" />
      </button>
    </div>
  )
}

export default function SettingsPanel({ open, onClose, prefs }) {
  const [version, setVersion] = useState('')
  const [updateMsg, setUpdateMsg] = useState('')

  useEffect(() => {
    if (open && !version) window.nova.version().then(setVersion)
  }, [open, version])

  // Close on Escape while open.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const checkUpdates = async () => {
    setUpdateMsg('Checking…')
    const r = await window.nova.update.check()
    if (r?.ok) setUpdateMsg(r.version ? `Update available: v${r.version} (downloading…)` : 'You’re up to date.')
    else setUpdateMsg(r?.reason === 'dev' ? 'Updates only in the packaged app.' : 'Update check failed.')
  }

  return (
    <>
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal settings" role="dialog" aria-label="Settings">
        <header className="modal-head">
          <span className="modal-title">Settings</span>
          <button className="modal-x" onClick={onClose} title="Close (Esc)">×</button>
        </header>

        <div className="modal-body">
          <section className="set-section">
            <h4>Theme</h4>
            <div className="swatches">
              {[...THEMES, ...prefs.customThemes].map((t) => (
                <button
                  key={t.id}
                  className={'swatch' + (prefs.theme === t.id ? ' active' : '')}
                  onClick={() => prefs.setTheme(t.id)}
                  title={t.label}
                >
                  <span className="swatch-dot" style={{ background: t.swatch }} />
                  {t.label}
                </button>
              ))}
            </div>
            {prefs.customThemes.map((t) => (
              <div className="set-row theme-edit" key={t.id}>
                <div className="set-label">{t.label}</div>
                <div className="theme-colors">
                  {['bg', 'fg', 'accent', 'onAccent'].map((k) => (
                    <input
                      key={k}
                      type="color"
                      title={k}
                      value={(t.base && t.base[k]) || '#000000'}
                      onChange={(e) => {
                        const base = { ...(t.base || {}), [k]: e.target.value }
                        const next = makeCustomTheme(t.id, t.label, base)
                        prefs.setCustomThemes(prefs.customThemes.map((x) => (x.id === t.id ? next : x)))
                      }}
                    />
                  ))}
                  <button className="btn sm" onClick={() => {
                    prefs.setCustomThemes(prefs.customThemes.filter((x) => x.id !== t.id))
                    if (prefs.theme === t.id) prefs.setTheme('golden')
                  }}>✕</button>
                </div>
              </div>
            ))}
            <div className="set-row">
              <div className="set-label">Custom themes <span className="set-hint">start from four colors, tweak live</span></div>
              <button className="btn" onClick={() => {
                const n = prefs.customThemes.length + 1
                const t = makeCustomTheme('custom-' + uid().slice(0, 8), 'Custom ' + n, { bg: '#07060a', fg: '#f0e6d0', accent: '#f2ce8a', onAccent: '#08111d' })
                prefs.setCustomThemes([...prefs.customThemes, t])
                prefs.setTheme(t.id)
              }}>＋ New theme</button>
            </div>
          </section>

          <section className="set-section">
            <h4>Display</h4>
            <div className="set-row">
              <div className="set-label">Background opacity</div>
              <input type="range" min="0.15" max="1" step="0.05"
                value={prefs.bgOpacity} onChange={(e) => prefs.setBgOpacity(Number(e.target.value))} />
            </div>
            <Toggle label="System diagnostics" hint="CPU · memory · temp · battery in the status bar" on={prefs.sysStats} onChange={prefs.setSysStats} />
            <div className="set-row">
              <div className="set-label">Terminal font <span className="set-hint">any installed monospace · blank = default</span></div>
              <input
                className="set-text"
                list="nova-fonts"
                placeholder="Share Tech Mono (default)"
                value={prefs.fontFamily}
                onChange={(e) => prefs.setFontFamily(e.target.value)}
              />
              <datalist id="nova-fonts">
                {FONT_SUGGESTIONS.map((f) => <option key={f} value={f} />)}
              </datalist>
            </div>
            <div className="set-row">
              <div className="set-label">Font size <span className="set-hint">Ctrl +/−/0</span></div>
              <div className="stepper">
                <button onClick={() => prefs.setFontSize(Math.max(8, prefs.fontSize - 1))}>−</button>
                <span>{prefs.fontSize}px</span>
                <button onClick={() => prefs.setFontSize(Math.min(40, prefs.fontSize + 1))}>+</button>
              </div>
            </div>
          </section>

          <section className="set-section">
            <h4>Effects</h4>
            <Toggle label="CRT / scanlines" on={prefs.crt} onChange={prefs.setCrt} />
            <Toggle label="Cursor trail" on={prefs.cursorFx} onChange={prefs.setCursorFx} />
            <Toggle label="Power mode" hint="subtle keystroke sparks" on={prefs.powerMode} onChange={prefs.setPowerMode} />
            <Toggle label="Boot animation" on={prefs.bootAnim} onChange={prefs.setBootAnim} />
            <Toggle label="Reduce motion" hint="soften boot / CRT / particles / transitions" on={prefs.reduceMotion} onChange={prefs.setReduceMotion} />
            <Toggle label="Auto-cycle backgrounds" on={prefs.autoBg} onChange={prefs.setAutoBg} />
            {prefs.autoBg && (
              <>
                <div className="set-row">
                  <div className="set-label">Cycle every <span className="set-hint">{prefs.bgInterval}s</span></div>
                  <input type="range" min="3" max="300" step="1"
                    value={prefs.bgInterval} onChange={(e) => prefs.setBgInterval(Number(e.target.value))} />
                </div>
                <Toggle label="Shuffle backgrounds" hint="random pick instead of next-in-order" on={prefs.bgShuffle} onChange={prefs.setBgShuffle} />
              </>
            )}
            <Toggle label="Shell integration" hint="cwd / exit-code / timing markers · applies to new tabs" on={prefs.shellIntegration} onChange={prefs.setShellIntegration} />
            <Toggle label="Finished-command alerts" hint="notify + chime when a long command ends unfocused" on={prefs.notifyDone} onChange={prefs.setNotifyDone} />
            <Toggle label="Autosuggest" hint="dim history suggestion · accept with →" on={prefs.autosuggest} onChange={prefs.setAutosuggest} />
            <Toggle label="Command colors" hint="tint known commands (aries, git, npm…)" on={prefs.cmdColors} onChange={prefs.setCmdColors} />
            <Toggle label="Command blocks" hint="gutter glyphs per command · Ctrl+↑/↓ jumps prompts" on={prefs.cmdBlocks} onChange={prefs.setCmdBlocks} />
            <Toggle label="Command history log" hint="persist commands for Ctrl+Shift+R search (space-prefix to skip)" on={prefs.historyLog} onChange={prefs.setHistoryLog} />
            <Toggle label="Safety paste" hint="confirm multiline / very long pastes" on={prefs.safePaste} onChange={prefs.setSafePaste} />
            <div className="set-row">
              <div className="set-label">Alert threshold <span className="set-hint">notify when an unfocused command ran ≥ {prefs.notifySecs}s</span></div>
              <input type="range" min="2" max="120" step="1"
                value={prefs.notifySecs} onChange={(e) => prefs.setNotifySecs(Number(e.target.value))} />
            </div>
          </section>

          <section className="set-section">
            <h4>Performance</h4>
            <div className="set-row">
              <div className="set-label">Performance mode{prefs.perfActive && <span className="set-hint on-hint">engaged</span>}<span className="set-hint">suppress video / trail / sparks / CRT</span></div>
              <div className="seg">
                {['off', 'on', 'auto'].map((m) => (
                  <button key={m} className={'seg-btn' + (prefs.perfMode === m ? ' on' : '')} onClick={() => prefs.setPerfMode(m)}>{m.toUpperCase()}</button>
                ))}
              </div>
            </div>
            <Toggle label="Frosted glass panels" hint="backdrop blur · auto-off in perf mode" on={prefs.glassPanels} onChange={prefs.setGlassPanels} />
            <Toggle label="Pause video on blur" hint="stop background decode when unfocused" on={prefs.pauseBgOnBlur} onChange={prefs.setPauseBgOnBlur} />
            <div className="set-row">
              <div className="set-label">Text renderer <span className="set-hint">WebGL needs the GPU on (new tabs)</span></div>
              <div className="seg">
                {['auto', 'dom'].map((m) => (
                  <button key={m} className={'seg-btn' + (prefs.renderer === m ? ' on' : '')} onClick={() => prefs.setRenderer(m)}>{m.toUpperCase()}</button>
                ))}
              </div>
            </div>
            <Toggle label="Park hidden tabs" hint="free a tab's renderer after 10 min hidden" on={prefs.parkTabs} onChange={prefs.setParkTabs} />
            <div className="set-row">
              <div className="set-label">Scrollback <span className="set-hint">{prefs.scrollback.toLocaleString()} lines</span></div>
              <input type="range" min="500" max="50000" step="500"
                value={prefs.scrollback} onChange={(e) => prefs.setScrollback(Number(e.target.value))} />
            </div>
          </section>

          <section className="set-section">
            <h4>Audio</h4>
            <Toggle label="Ambient hum" on={prefs.audio} onChange={prefs.setAudio} />
            <Toggle label="Sci-fi music" hint={MUSIC_TRACKS.length ? `${MUSIC_TRACKS.length} tracks` : 'no tracks bundled'} on={prefs.music} onChange={prefs.setMusic} />
            {MUSIC_TRACKS.length > 1 && (
              <div className="set-row">
                <div className="set-label">Track {(prefs.musicTrack % MUSIC_TRACKS.length) + 1} / {MUSIC_TRACKS.length}</div>
                <button className="btn" onClick={() => prefs.setMusicTrack((t) => (t + 1) % MUSIC_TRACKS.length)}>Skip ⏭</button>
              </div>
            )}
            <div className="set-row">
              <div className="set-label">Volume</div>
              <input type="range" min="0" max="1" step="0.05"
                value={prefs.audioVolume} onChange={(e) => prefs.setAudioVolume(Number(e.target.value))} />
            </div>
          </section>

          <section className="set-section">
            <h4>Launch profiles</h4>
            {prefs.launchProfiles.length === 0 && (
              <div className="set-hint">Named tab launchers: a command to run (then hand off to your shell), an optional directory and theme. They appear in the ＋ menu and the palette.</div>
            )}
            {prefs.launchProfiles.map((lp) => (
              <div className="lp-row" key={lp.id}>
                <input className="set-text" placeholder="Name" value={lp.name}
                  onChange={(e) => prefs.setLaunchProfiles(prefs.launchProfiles.map((x) => (x.id === lp.id ? { ...x, name: e.target.value } : x)))} />
                <input className="set-text grow" placeholder="Command (e.g. npm run dev)" value={lp.cmd || ''}
                  onChange={(e) => prefs.setLaunchProfiles(prefs.launchProfiles.map((x) => (x.id === lp.id ? { ...x, cmd: e.target.value } : x)))} />
                <input className="set-text grow" placeholder="Directory (optional)" value={lp.cwd || ''}
                  onChange={(e) => prefs.setLaunchProfiles(prefs.launchProfiles.map((x) => (x.id === lp.id ? { ...x, cwd: e.target.value } : x)))} />
                <button className="btn sm" onClick={() => prefs.setLaunchProfiles(prefs.launchProfiles.filter((x) => x.id !== lp.id))}>✕</button>
              </div>
            ))}
            <div className="set-row">
              <div className="set-label" />
              <button className="btn" onClick={() => prefs.setLaunchProfiles([...prefs.launchProfiles, { id: uid(), name: 'Profile ' + (prefs.launchProfiles.length + 1), cmd: '' }])}>＋ New profile</button>
            </div>
          </section>

          <section className="set-section">
            <h4>Window</h4>
            <Toggle label="Quake mode" hint="F12 drops a scratch terminal from the top of the screen" on={prefs.quakeEnabled} onChange={prefs.setQuakeEnabled} />
            {prefs.quakeEnabled && (
              <Toggle label="Hide quake on blur" hint="dismiss when it loses focus" on={prefs.quakeHideOnBlur} onChange={prefs.setQuakeHideOnBlur} />
            )}
            <Toggle
              label="Frameless titlebar"
              hint={'in-app window buttons + draggable header · needs restart' + (prefs.framelessPref !== prefs.framelessActive ? ' · RESTART PENDING' : '') + ' · experimental on Linux'}
              on={prefs.framelessPref}
              onChange={prefs.setFramelessPref}
            />
          </section>

          <section className="set-section about">
            <h4>About</h4>
            <div className="about-line">NovaTerminal {version && <b>v{version}</b>}</div>
            <div className="about-sub">A cosmic Electron terminal. Bundled space imagery/video is NASA/ESA
              public-domain &amp; free-use Wikimedia Commons. Ambient hum: NASA Voyager (public domain).
              Music: Kevin MacLeod · incompetech.com — CC BY 4.0. Full per-file credits ship in the
              app’s <code>assets/…/CREDITS.txt</code>.</div>
            <div className="set-row">
              <button className="btn" onClick={checkUpdates}>Check for updates</button>
              {updateMsg && <span className="update-msg">{updateMsg}</span>}
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
