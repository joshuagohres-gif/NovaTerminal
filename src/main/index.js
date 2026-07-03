import { app, BrowserWindow, ipcMain, Menu, session, shell as electronShell, clipboard, globalShortcut, screen } from 'electron'
import { join } from 'path'
import { homedir, tmpdir } from 'os'
import { appendFileSync, writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync, statSync } from 'fs'
import { execFile } from 'child_process'
import pty from 'node-pty'
import electronUpdater from 'electron-updater'
import { buildSpawn, listProfiles } from './lib/spawn.js'
import { loadSettings, saveSettings } from './lib/settings.js'
import { buildIntegration } from './lib/shellIntegration.js'
import { createHistoryStore } from './lib/history.js'
import { createSysCollector } from './lib/sysinfo.js'

const { autoUpdater } = electronUpdater

// TEMP diagnostics: record app/window lifecycle so we can see exactly what fires
// when the app "shuts down" on a drag near the top.
function logEvent(m) {
  try {
    appendFileSync(join(homedir(), '.cache', 'novaterminal-events.log'),
      '[' + new Date().toISOString() + '] ' + m + '\n')
  } catch { /* ignore */ }
}

// Ubuntu 24.04 restricts the unprivileged-namespace sandbox and the bundled
// chrome-sandbox isn't setuid-root in an npm checkout, so Electron aborts at
// startup. We launch with `--no-sandbox` (baked into the dev/preview scripts).
// SECURITY NOTE: this disables the Chromium sandbox. It's acceptable for a local
// dev tool, but the renderer is hardened in compensation: contextIsolation on,
// nodeIntegration off, a CSP, and navigation/new-window lockdown (below). For a
// production build, prefer the setuid chrome-sandbox fix and drop --no-sandbox.
// Linux GPU/X stacks (esp. Ubuntu 24.04) are frequently unstable with Electron:
// GPU compositing during a window drag can drop the X connection and hard-abort
// the app, and the bundled chrome-sandbox needs setuid that AppImages lack. So on
// Linux we disable the sandbox + render in software (rock-solid; a terminal
// doesn't need the GPU, and 720p videos still decode on the CPU). Windows/macOS
// keep full acceleration + sandbox. Overrides: NOVA_FORCE_GPU=1 to re-enable GPU
// on Linux; NOVA_SOFTWARE=1 to force software rendering anywhere.
if (process.platform === 'linux' && !process.env.NOVA_FORCE_GPU) {
  app.commandLine.appendSwitch('no-sandbox')
  app.disableHardwareAcceleration()
  app.commandLine.appendSwitch('disable-gpu')
  app.commandLine.appendSwitch('disable-gpu-compositing')
  app.commandLine.appendSwitch('disable-software-rasterizer')
} else if (process.env.NOVA_SOFTWARE === '1') {
  app.disableHardwareAcceleration()
  app.commandLine.appendSwitch('disable-gpu')
}

const isDev = !!process.env.ELECTRON_RENDERER_URL
const MAX_PTYS = 24
const isStr = (v) => typeof v === 'string' && v.length > 0 && v.length < 256
const isDir = (v) => { try { return isStr(v) && existsSync(v) && statSync(v).isDirectory() } catch { return false } }

let win = null
const ptys = new Map() // tab id -> pty process
const ptyTmp = new Map() // pty id -> temp shell-integration dir to clean up

function cleanupPtyTmp(id) {
  const dir = ptyTmp.get(id)
  if (!dir) return
  ptyTmp.delete(id)
  try { rmSync(dir, { recursive: true, force: true }) } catch { /* best effort */ }
}

function killAllPtys() {
  for (const p of ptys.values()) {
    try { p.kill() } catch { /* already gone */ }
  }
  ptys.clear()
  for (const id of [...ptyTmp.keys()]) cleanupPtyTmp(id)
}

let framelessActive = false // decided once at window creation (needs restart)

function createWindow() {
  framelessActive = !!loadSettings(settingsDir()).frameless
  win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 900,
    minHeight: 560,
    backgroundColor: '#05060a',
    title: 'NovaTerminal',
    frame: !framelessActive,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  // Lock the window down: deny popups, block navigation away from the app origin.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) electronShell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e, url) => {
    const ok = isDev ? url.startsWith(process.env.ELECTRON_RENDERER_URL) : url.startsWith('file://')
    if (!ok) e.preventDefault()
  })
  // A full reload destroys all renderer tabs; reap orphaned PTYs so they don't leak.
  win.webContents.on('did-start-navigation', (_e, url, _inPlace, isMainFrame) => {
    if (isMainFrame) { logEvent('did-start-navigation main -> ' + url); killAllPtys() }
  })
  // If the renderer process dies (e.g. a GPU crash), RECOVER by reloading instead
  // of leaving a dead window / letting the app quit.
  win.webContents.on('render-process-gone', (_e, details) => {
    logEvent('render-process-gone ' + JSON.stringify(details))
    killAllPtys()
    if (win && !win.isDestroyed()) { try { win.reload() } catch { /* ignore */ } }
  })
  win.webContents.on('unresponsive', () => logEvent('webContents unresponsive'))
  win.webContents.on('destroyed', () => logEvent('webContents destroyed'))
  win.on('close', () => logEvent('window close event'))
  win.on('closed', () => { logEvent('window closed'); killAllPtys(); win = null })

  if (isDev) win.loadURL(process.env.ELECTRON_RENDERER_URL)
  else win.loadFile(join(__dirname, '../renderer/index.html'))
}

// The hidden "ARIES" D&D window — a separate BrowserWindow loading the same
// bundle at #codex. Reused/focused if already open.
// Game windows (ARIES codex + per-org terminals), keyed by their route hash so
// each is reused/focused if already open.
const gameWins = new Map()
function openGameWindow(hash, title) {
  const existing = gameWins.get(hash)
  if (existing && !existing.isDestroyed()) { existing.focus(); return }
  const w = new BrowserWindow({
    width: 1060,
    height: 740,
    minWidth: 820,
    minHeight: 560,
    backgroundColor: '#0a0603',
    title: title || 'ARIES SYSTEM',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) electronShell.openExternal(url)
    return { action: 'deny' }
  })
  if (isDev) w.loadURL(process.env.ELECTRON_RENDERER_URL + '#' + hash)
  else w.loadFile(join(__dirname, '../renderer/index.html'), { hash })
  w.on('closed', () => gameWins.delete(hash))
  gameWins.set(hash, w)
}

// --- Terminals: one PTY per tab, piped to xterm.js in the renderer ---
function spawnPty(id, opts) {
  let { file, args, env } = buildSpawn(opts, {
    shell: process.env.SHELL || 'bash',
    baseEnv: process.env
  })

  // Session-only shell integration (OSC 133/7). Applied to plain shell tabs only
  // (claude tabs run `claude` first). Writes a temp init file that sources the
  // user's real rc — never edits their config. Falls back to a plain spawn if
  // the shell is unsupported or anything goes wrong.
  let tmpDir = null
  if ((!opts || opts.kind !== 'claude') && loadSettings(settingsDir()).shellIntegration) {
    try {
      const dir = mkdtempSync(join(tmpdir(), 'nova-shell-'))
      const plan = buildIntegration(file, dir, process.env)
      if (plan) {
        for (const f of plan.files) writeFileSync(f.path, f.content, { mode: 0o600 })
        file = plan.file; args = plan.args; env = { ...env, ...plan.env }
        tmpDir = dir
      } else {
        rmSync(dir, { recursive: true, force: true })
      }
    } catch (e) { logEvent('shell integration setup failed: ' + e) }
  }

  const proc = pty.spawn(file, args, {
    name: 'xterm-256color',
    cols: 80,
    rows: 24,
    cwd: isDir(opts?.cwd) ? opts.cwd : homedir(), // cwd-aware new tabs/splits
    env
  })
  if (tmpDir) ptyTmp.set(id, tmpDir)
  proc.onData((data) => win?.webContents.send('pty:data', { id, data }))
  proc.onExit(() => {
    ptys.delete(id)
    cleanupPtyTmp(id)
    win?.webContents.send('pty:exit', { id })
  })
  ptys.set(id, proc)
}

ipcMain.handle('pty:create', (_e, id, opts) => {
  if (!isStr(id)) return false
  if (ptys.has(id)) return true
  if (ptys.size >= MAX_PTYS) return false // resource-exhaustion guard
  try {
    spawnPty(id, opts && typeof opts === 'object' ? opts : {})
    return true
  } catch {
    return false
  }
})
ipcMain.on('pty:input', (_e, msg) => {
  if (!msg || !isStr(msg.id) || typeof msg.data !== 'string') return
  ptys.get(msg.id)?.write(msg.data)
})
ipcMain.on('pty:resize', (_e, msg) => {
  if (!msg || !isStr(msg.id)) return
  const cols = Number(msg.cols)
  const rows = Number(msg.rows)
  if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || cols > 2000 || rows > 2000) return
  try { ptys.get(msg.id)?.resize(cols, rows) } catch { /* transient */ }
})
ipcMain.on('pty:kill', (_e, id) => {
  if (!isStr(id)) return
  ptys.get(id)?.kill()
  ptys.delete(id)
})
// Flow control: the renderer pauses a pty whose output xterm can't keep up
// with (flood protection) and resumes it once the write buffer drains.
ipcMain.on('pty:pause', (_e, id) => {
  if (!isStr(id)) return
  try { ptys.get(id)?.pause() } catch { /* unsupported/gone */ }
})
ipcMain.on('pty:resume', (_e, id) => {
  if (!isStr(id)) return
  try { ptys.get(id)?.resume() } catch { /* unsupported/gone */ }
})

ipcMain.handle('profiles:list', () => listProfiles())

// Renderer-visible runtime flags. gpu: whether hardware acceleration is on
// (the renderer can't see the command-line switches), so the WebGL xterm
// renderer only attempts to load where it can actually work.
const gpuActive = !(process.platform === 'linux' && !process.env.NOVA_FORCE_GPU) && process.env.NOVA_SOFTWARE !== '1'
ipcMain.handle('app:flags', (e) => ({
  gpu: gpuActive,
  platform: process.platform,
  frameless: framelessActive && BrowserWindow.fromWebContents(e.sender) === win,
  quake: BrowserWindow.fromWebContents(e.sender) === quakeWin
}))

// Window controls for the frameless titlebar.
ipcMain.on('win:minimize', (e) => BrowserWindow.fromWebContents(e.sender)?.minimize())
ipcMain.on('win:maximize', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender)
  if (!w) return
  if (w.isMaximized()) w.unmaximize()
  else w.maximize()
})
ipcMain.on('win:close', (e) => BrowserWindow.fromWebContents(e.sender)?.close())

// --- Quake mode: a top-docked drop-down terminal on a global shortcut ---
// No slide animation on purpose: rapid setBounds loops are exactly the kind of
// window churn that upsets this Linux GPU stack. Show/hide is instant.
let quakeWin = null
function toggleQuake() {
  if (quakeWin && !quakeWin.isDestroyed()) {
    if (quakeWin.isVisible() && quakeWin.isFocused()) { quakeWin.hide(); return }
    positionQuake(quakeWin)
    quakeWin.show()
    quakeWin.focus()
    return
  }
  quakeWin = new BrowserWindow({
    show: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    backgroundColor: '#05060a',
    title: 'NovaTerminal — quake',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })
  positionQuake(quakeWin)
  quakeWin.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) electronShell.openExternal(url)
    return { action: 'deny' }
  })
  quakeWin.on('blur', () => {
    if (loadSettings(settingsDir()).quakeHideOnBlur && quakeWin && !quakeWin.isDestroyed()) quakeWin.hide()
  })
  quakeWin.on('closed', () => { quakeWin = null })
  quakeWin.once('ready-to-show', () => { quakeWin.show(); quakeWin.focus() })
  if (isDev) quakeWin.loadURL(process.env.ELECTRON_RENDERER_URL + '#quake')
  else quakeWin.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'quake' })
}
function positionQuake(w) {
  const area = screen.getPrimaryDisplay().workArea
  w.setBounds({ x: area.x, y: area.y, width: area.width, height: Math.round(area.height * 0.42) })
}
function syncQuakeShortcut(settings) {
  try {
    globalShortcut.unregister('F12')
    if (settings.quakeEnabled) {
      const ok = globalShortcut.register('F12', toggleQuake)
      if (!ok) logEvent('quake shortcut registration failed (F12 taken?)')
    }
  } catch (e) { logEvent('quake shortcut error: ' + e) }
}

// --- Persisted preferences (settings.json in the OS userData dir) ---
const settingsDir = () => app.getPath('userData')
ipcMain.handle('settings:get', () => loadSettings(settingsDir()))
ipcMain.handle('settings:set', (_e, patch) => {
  const merged = saveSettings(settingsDir(), patch)
  if (patch && typeof patch === 'object' && 'quakeEnabled' in patch) syncQuakeShortcut(merged)
  return merged
})

// --- System diagnostics for the status bar (sampled on renderer request) ---
let sysCollector = null
ipcMain.handle('sys:stats', () => {
  if (!sysCollector) sysCollector = createSysCollector({ getAppMetrics: () => app.getAppMetrics() })
  return sysCollector.sample().catch(() => null)
})

// --- Git info for the status bar (execFile: no shell, dir validated) ---
ipcMain.handle('git:info', (_e, dir) => {
  if (!isDir(dir)) return null
  return new Promise((resolve) => {
    execFile('git', ['-C', dir, 'rev-parse', '--abbrev-ref', 'HEAD'], { timeout: 2000 }, (err, stdout) => {
      if (err) return resolve(null)
      const branch = String(stdout).trim()
      execFile('git', ['-C', dir, 'status', '--porcelain'], { timeout: 2000 }, (e2, out2) => {
        resolve({ branch, dirty: !e2 && String(out2).trim().length > 0 })
      })
    })
  })
})

// --- D&D "ARIES" Codex: open the hidden window + persist the traveler roster ---
ipcMain.handle('codex:open', (_e, mode) => {
  if (mode === 'admin') return openGameWindow('codex-admin', 'ARIES SYSTEM — ADMIN')
  if (mode === 'direct') return openGameWindow('director', 'ARIES · DIRECTOR')
  if (typeof mode === 'string' && mode.startsWith('orgcmd:')) {
    const code = mode.slice(7).replace(/[^a-z_]/g, '')
    return openGameWindow('orgcmd-' + code, 'ARIES · COMMAND')
  }
  if (typeof mode === 'string' && mode.startsWith('org:')) {
    const code = mode.slice(4).replace(/[^a-z_]/g, '')
    return openGameWindow('org-' + code, 'ARIES · ORG TERMINAL')
  }
  openGameWindow('codex', 'ARIES SYSTEM')
})
const codexPath = () => join(app.getPath('userData'), 'aries-travelers.json')
ipcMain.handle('codex:list', () => {
  try { const r = JSON.parse(readFileSync(codexPath(), 'utf8')); return Array.isArray(r) ? r : [] } catch { return [] }
})
ipcMain.handle('codex:save', (_e, list) => {
  try {
    if (!Array.isArray(list)) return false
    const s = JSON.stringify(list)
    if (s.length > 1024 * 1024) return false
    writeFileSync(codexPath(), s)
    return true
  } catch { return false }
})

// --- Clipboard bridge (copy-on-select / right-click paste) ---
// A small in-memory ring of recent copies feeds the palette's clipboard
// history. Never persisted to disk.
const clipRing = []
ipcMain.handle('clipboard:write', (_e, text) => {
  if (typeof text !== 'string') return
  clipboard.writeText(text)
  const t = text.slice(0, 4096)
  if (t.trim() && clipRing[0] !== t) {
    const i = clipRing.indexOf(t)
    if (i >= 0) clipRing.splice(i, 1)
    clipRing.unshift(t)
    if (clipRing.length > 20) clipRing.pop()
  }
})
ipcMain.handle('clipboard:read', () => clipboard.readText())
ipcMain.handle('clipboard:history', () => [...clipRing])

// --- Persistent command history (JSONL in userData; see lib/history.js) ---
let historyStore = null
const getHistory = () => historyStore || (historyStore = createHistoryStore(app.getPath('userData')))
ipcMain.on('history:record', (_e, entry) => {
  if (!entry || typeof entry !== 'object') return
  if (!loadSettings(settingsDir()).historyLog) return
  try { getHistory().record(entry) } catch { /* best effort */ }
})
ipcMain.handle('history:search', (_e, query, limit) => {
  try { return getHistory().search(String(query ?? ''), Math.min(200, Number(limit) || 50)) } catch { return [] }
})
ipcMain.handle('history:suggest', (_e, prefix, cwd, limit) => {
  try { return getHistory().suggest(String(prefix ?? ''), typeof cwd === 'string' ? cwd : '', Math.min(200, Number(limit) || 20)) } catch { return [] }
})

// --- Session snapshot (tabs/splits/layout restore) ---
const sessionPath = () => join(app.getPath('userData'), 'session.json')
ipcMain.handle('session:get', () => {
  try { return JSON.parse(readFileSync(sessionPath(), 'utf8')) } catch { return null }
})
ipcMain.handle('session:set', (_e, data) => {
  try {
    if (!data || typeof data !== 'object') return false
    const s = JSON.stringify(data)
    if (s.length > 512 * 1024) return false // sanity cap
    writeFileSync(sessionPath(), s)
    return true
  } catch { return false }
})

// --- App / update info for the About + update UI ---
ipcMain.handle('app:version', () => app.getVersion())
ipcMain.handle('update:check', () => {
  if (!app.isPackaged) return { ok: false, reason: 'dev' }
  return autoUpdater.checkForUpdates().then(
    (r) => ({ ok: true, version: r?.updateInfo?.version || null }),
    (e) => ({ ok: false, reason: String(e?.message || e) })
  )
})
ipcMain.handle('update:install', () => {
  try { autoUpdater.quitAndInstall() } catch (e) { logEvent('quitAndInstall failed: ' + e) }
})

// Auto-update from GitHub Releases (packaged app only). Downloads new versions
// in the background and installs them on quit; friends just get updates.
// NOTE: works on Windows (NSIS) + Linux (AppImage). macOS auto-update requires a
// signed app, so unsigned mac builds won't self-update (re-download from Releases).
function initAutoUpdate() {
  if (!app.isPackaged) return
  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.on('error', (e) => logEvent('updater error: ' + (e?.message || e)))
  autoUpdater.on('update-available', (i) => logEvent('update-available ' + (i?.version || '')))
  autoUpdater.on('update-downloaded', (i) => {
    logEvent('update-downloaded ' + (i?.version || ''))
    win?.webContents.send('nova:update-ready', i?.version || '')
  })
  autoUpdater.checkForUpdatesAndNotify().catch((e) => logEvent('updater check failed: ' + e))
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 60 * 60 * 1000)
}

app.whenReady().then(() => {
  // Content-Security-Policy. Dev needs the Vite client (inline/eval + ws); prod
  // is strict. Either way the app only loads its own origin + local media.
  // Firebase/Firestore endpoints for the ARIES central sync (network is allowed
  // ONLY to these hosts, via connect-src — everything else stays locked down).
  const fb = "https://*.googleapis.com https://firestore.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com"
  const csp = isDev
    ? `default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob: http://localhost:* ws://localhost:*; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' http://localhost:* ws://localhost:* ${fb}`
    // Prod loads over file://, so allow the `file:` scheme for our own bundle/
    // assets while still blocking remote origins except the Firebase hosts above.
    : `default-src 'self' file: data: blob:; script-src 'self' file:; style-src 'self' file: 'unsafe-inline'; img-src 'self' file: data: blob:; media-src 'self' file: data: blob:; connect-src 'self' ${fb}`
  session.defaultSession.webRequest.onHeadersReceived((details, cb) => {
    cb({ responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] } })
  })

  // We use a custom in-app header; the native GTK menu popup can crash the GPU
  // process on some Linux GPUs, so remove it.
  Menu.setApplicationMenu(null)
  createWindow()
  initAutoUpdate()
  syncQuakeShortcut(loadSettings(settingsDir()))
})
app.on('will-quit', () => { try { globalShortcut.unregisterAll() } catch { /* fine */ } })
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
// Log GPU/utility child-process crashes (these are the prime suspects on a
// flaky hybrid GPU) and the quit path.
app.on('child-process-gone', (_e, d) => logEvent('child-process-gone ' + JSON.stringify(d)))
app.on('before-quit', () => logEvent('before-quit'))
app.on('window-all-closed', () => {
  logEvent('window-all-closed')
  killAllPtys()
  if (process.platform !== 'darwin') app.quit()
})
