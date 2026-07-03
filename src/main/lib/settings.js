import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'fs'
import { join } from 'path'

// The full set of persisted preferences and their defaults. Anything the
// renderer sends that isn't a key here is ignored, so a compromised/buggy
// renderer can't write arbitrary junk into the settings file.
export const DEFAULTS = {
  bgMode: 'image', // 'image' | 'video'
  bgIndex: 0,
  autoBg: false,
  crt: false,
  cursorFx: true,
  powerMode: false,
  theme: 'golden',
  bgOpacity: 1,
  fontSize: 13,
  bootAnim: true,
  audio: false, // ambient hum on/off
  music: false, // sci-fi music playlist on/off
  musicTrack: 0,
  audioVolume: 0.5,
  shellIntegration: true, // OSC 133/7 markers injected into spawned shells
  notifyDone: true, // desktop notification + chime when a long command finishes unfocused
  reduceMotion: false, // soften boot/CRT/particles/transitions
  seenWelcome: false, // first-run welcome shown?
  autosuggest: true, // history ghost-text suggestions
  cmdColors: true, // color the leading command word by type
  // — performance —
  pauseBgOnBlur: true, // pause video backgrounds when the window loses focus
  perfMode: 'off', // 'off' | 'on' | 'auto' — suppress effects for weak machines
  scrollback: 5000, // xterm scrollback lines
  parkTabs: true, // serialize + dispose terminals hidden >10 min (PTY stays alive)
  renderer: 'auto', // 'auto' | 'dom' — try WebGL when the GPU is on
  // — command blocks / notifications —
  cmdBlocks: true, // OSC-133 command-block gutter + navigation
  notifySecs: 8, // notify when an unfocused command ran at least this long
  // — history & input —
  historyLog: true, // persist command history (JSONL in userData)
  safePaste: true, // confirm multiline pastes
  // — appearance extras —
  fontFamily: '', // custom terminal font family ('' = built-in default)
  bgInterval: 12, // auto-cycle interval, seconds
  bgShuffle: false, // auto-cycle picks a random background instead of the next
  perTabThemes: {}, // tabId → theme id (session-scoped remnants are harmless)
  customThemes: [], // user-defined themes [{id,label,swatch,accentRgb,vars}]
  launchProfiles: [], // [{id,name,cmd,cwd,theme}] — custom tab launchers
  glassPanels: true, // frosted backdrop-blur on panels (auto-off in perf mode)
  sysStats: true, // CPU/mem/battery/temp diagnostics in the status bar
  // — window chrome —
  quakeEnabled: true, // F12 drop-down terminal
  quakeHideOnBlur: true,
  frameless: false // frameless window + in-app titlebar (needs restart; risky on Linux)
}

// Clamp ranges for numeric settings (min, max).
const NUMERIC = {
  bgIndex: [0, 100000],
  bgOpacity: [0.15, 1],
  fontSize: [8, 40],
  musicTrack: [0, 100000],
  audioVolume: [0, 1],
  scrollback: [500, 50000],
  notifySecs: [2, 600],
  bgInterval: [3, 3600]
}

// Allowed values for enum-ish string settings.
const ENUMS = {
  perfMode: ['off', 'on', 'auto'],
  renderer: ['auto', 'dom'],
  bgMode: ['image', 'video']
}

const str = (v, max = 128) => typeof v === 'string' && v.length <= max
// Validators for structured settings. Each returns a cleaned value or undefined.
const COMPLEX = {
  customThemes(v) {
    if (!Array.isArray(v)) return undefined
    const out = []
    for (const t of v.slice(0, 20)) {
      if (!t || typeof t !== 'object') continue
      if (!str(t.id, 64) || !t.id || !str(t.label, 64) || !t.label) continue
      if (!str(t.swatch, 32) || !str(t.accentRgb, 32)) continue
      if (!t.vars || typeof t.vars !== 'object') continue
      const vars = {}
      for (const [k, val] of Object.entries(t.vars)) {
        if (/^--[a-z-]{1,32}$/.test(k) && str(val, 64)) vars[k] = val
      }
      const clean = { id: t.id, label: t.label, swatch: t.swatch, accentRgb: t.accentRgb, vars }
      // Editor base colors (4 hex strings) — kept so themes stay re-editable.
      if (t.base && typeof t.base === 'object') {
        const base = {}
        for (const bk of ['bg', 'fg', 'accent', 'onAccent']) {
          if (str(t.base[bk], 16)) base[bk] = t.base[bk]
        }
        clean.base = base
      }
      if (t.xterm && typeof t.xterm === 'object') {
        const xt = {}
        for (const xk of ['foreground', 'cursor', 'cursorAccent', 'selectionBackground']) {
          if (str(t.xterm[xk], 32)) xt[xk] = t.xterm[xk]
        }
        clean.xterm = xt
      }
      out.push(clean)
    }
    return out
  },
  launchProfiles(v) {
    if (!Array.isArray(v)) return undefined
    const out = []
    for (const p of v.slice(0, 20)) {
      if (!p || typeof p !== 'object') continue
      if (!str(p.id, 64) || !p.id || !str(p.name, 64) || !p.name) continue
      const clean = { id: p.id, name: p.name }
      if (str(p.cmd, 512) && p.cmd) clean.cmd = p.cmd
      if (str(p.cwd, 512) && p.cwd) clean.cwd = p.cwd
      if (str(p.theme, 64) && p.theme) clean.theme = p.theme
      out.push(clean)
    }
    return out
  },
  perTabThemes(v) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined
    const out = {}
    for (const [k, val] of Object.entries(v).slice(0, 100)) {
      if (str(k, 80) && str(val, 64)) out[k] = val
    }
    return out
  }
}

// Type-check + clamp an incoming patch against DEFAULTS. Returns only the
// recognized, well-typed keys.
export function sanitize(patch) {
  const out = {}
  if (!patch || typeof patch !== 'object') return out
  for (const [k, def] of Object.entries(DEFAULTS)) {
    if (!(k in patch)) continue
    const v = patch[k]
    if (COMPLEX[k]) {
      const cleaned = COMPLEX[k](v)
      if (cleaned !== undefined) out[k] = cleaned
    } else if (typeof def === 'boolean') {
      if (typeof v === 'boolean') out[k] = v
    } else if (typeof def === 'number') {
      const n = Number(v)
      if (Number.isFinite(n)) {
        const [lo, hi] = NUMERIC[k] || [-Infinity, Infinity]
        out[k] = Math.min(hi, Math.max(lo, n))
      }
    } else if (typeof def === 'string') {
      if (typeof v !== 'string' || v.length >= 64) continue
      if (ENUMS[k] && !ENUMS[k].includes(v)) continue
      // fontFamily may legitimately be reset to '' — other strings stay non-empty.
      if (v.length === 0 && k !== 'fontFamily') continue
      out[k] = v
    }
  }
  return out
}

export function settingsPath(dir) {
  return join(dir, 'settings.json')
}

export function loadSettings(dir) {
  try {
    const raw = readFileSync(settingsPath(dir), 'utf8')
    return { ...DEFAULTS, ...sanitize(JSON.parse(raw)) }
  } catch {
    return { ...DEFAULTS }
  }
}

// Merge a sanitized patch onto the current settings and write atomically
// (tmp file + rename) so a crash mid-write can't corrupt the file.
export function saveSettings(dir, patch) {
  const merged = { ...loadSettings(dir), ...sanitize(patch) }
  try {
    mkdirSync(dir, { recursive: true })
    const tmp = settingsPath(dir) + '.tmp'
    writeFileSync(tmp, JSON.stringify(merged, null, 2))
    renameSync(tmp, settingsPath(dir))
  } catch {
    /* persistence is best-effort; never crash the app over it */
  }
  return merged
}
