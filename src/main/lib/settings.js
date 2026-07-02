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
  cmdColors: true // color the leading command word by type
}

// Clamp ranges for numeric settings (min, max).
const NUMERIC = {
  bgIndex: [0, 100000],
  bgOpacity: [0.15, 1],
  fontSize: [8, 40],
  musicTrack: [0, 100000],
  audioVolume: [0, 1]
}

// Type-check + clamp an incoming patch against DEFAULTS. Returns only the
// recognized, well-typed keys.
export function sanitize(patch) {
  const out = {}
  if (!patch || typeof patch !== 'object') return out
  for (const [k, def] of Object.entries(DEFAULTS)) {
    if (!(k in patch)) continue
    const v = patch[k]
    if (typeof def === 'boolean') {
      if (typeof v === 'boolean') out[k] = v
    } else if (typeof def === 'number') {
      const n = Number(v)
      if (Number.isFinite(n)) {
        const [lo, hi] = NUMERIC[k] || [-Infinity, Infinity]
        out[k] = Math.min(hi, Math.max(lo, n))
      }
    } else if (typeof def === 'string') {
      if (typeof v === 'string' && v.length > 0 && v.length < 64) out[k] = v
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
