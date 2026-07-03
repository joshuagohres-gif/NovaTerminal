// Theme presets. Each theme is a set of CSS custom properties applied to
// :root, plus an xterm color block used by Terminal.jsx. `accentRgb` drives the
// cursor-trail / power-mode particles (kept as an "r,g,b" string for rgba()).
//
// Adding a theme = add an entry here; the settings panel lists them
// automatically and the switcher applies it. No other file needs editing.

export const THEMES = [
  {
    id: 'golden',
    label: 'Golden Nova',
    swatch: '#f2ce8a',
    accentRgb: '242, 206, 138',
    vars: {
      '--bg': '#07060a',
      '--panel': 'rgba(18, 16, 12, 0.5)',
      '--panel-edge': 'rgba(242, 206, 138, 0.22)',
      '--fg': '#f0e6d0',
      '--muted': '#b7a888',
      '--accent': '#f2ce8a',
      '--accent-dim': '#8a6f3a',
      '--on-accent': '#08111d'
    },
    xterm: { foreground: '#f0e6d0', cursor: '#f2ce8a', cursorAccent: '#16120a', selectionBackground: '#4a3a1f' },
    ansi: ['#1a1712', '#e06c5a', '#a8c47a', '#f2ce8a', '#7fa8d8', '#c99ac2', '#8fc7b8', '#e8dcc0', '#55493a', '#ff8a72', '#c2e08e', '#ffe2a4', '#9cc2f0', '#e6b3de', '#a8e2d0', '#f8f0dc']
  },
  {
    id: 'matrix',
    label: 'Matrix Green',
    swatch: '#57ff8f',
    accentRgb: '87, 255, 143',
    vars: {
      '--bg': '#02080a',
      '--panel': 'rgba(6, 18, 12, 0.5)',
      '--panel-edge': 'rgba(87, 255, 143, 0.22)',
      '--fg': '#d6ffd9',
      '--muted': '#7fb890',
      '--accent': '#57ff8f',
      '--accent-dim': '#2f7a4d',
      '--on-accent': '#032010'
    },
    xterm: { foreground: '#d6ffd9', cursor: '#57ff8f', cursorAccent: '#032010', selectionBackground: '#1f5a37' },
    ansi: ['#0a1410', '#ff6b5f', '#57ff8f', '#c8e87a', '#5fb8a8', '#9a8fd0', '#6fe8c8', '#d6ffd9', '#2a4a38', '#ff8f84', '#8fffb4', '#e2ff9e', '#8fd8c8', '#b8aff0', '#9ef8dc', '#eefff0']
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    swatch: '#ff4fd8',
    accentRgb: '255, 79, 216',
    vars: {
      '--bg': '#0a0410',
      '--panel': 'rgba(22, 8, 30, 0.5)',
      '--panel-edge': 'rgba(255, 79, 216, 0.24)',
      '--fg': '#ffdcf5',
      '--muted': '#c48fc0',
      '--accent': '#ff4fd8',
      '--accent-dim': '#8a2e7a',
      '--on-accent': '#180420'
    },
    xterm: { foreground: '#ffdcf5', cursor: '#ff4fd8', cursorAccent: '#180420', selectionBackground: '#5a1f52' },
    ansi: ['#180a20', '#ff5f7a', '#7ae8a8', '#ffd07a', '#8f8fff', '#ff4fd8', '#7ad8e8', '#ffdcf5', '#4a2a52', '#ff8fa0', '#a4ffc4', '#ffe2a4', '#b3b3ff', '#ff8ae8', '#a4ecf8', '#fff0fb']
  },
  {
    id: 'ice',
    label: 'Ice Blue',
    swatch: '#6fd6ff',
    accentRgb: '111, 214, 255',
    vars: {
      '--bg': '#03070d',
      '--panel': 'rgba(10, 16, 24, 0.5)',
      '--panel-edge': 'rgba(111, 214, 255, 0.22)',
      '--fg': '#dcefff',
      '--muted': '#8fb2c8',
      '--accent': '#6fd6ff',
      '--accent-dim': '#356a86',
      '--on-accent': '#04121d'
    },
    xterm: { foreground: '#dcefff', cursor: '#6fd6ff', cursorAccent: '#04121d', selectionBackground: '#1f465a' },
    ansi: ['#0a1420', '#ff7a7a', '#7ae0a8', '#e8d08a', '#6fa8ff', '#b89ae8', '#6fd6ff', '#dcefff', '#2a3a4e', '#ffa0a0', '#a4f0c4', '#ffe4a4', '#9ac2ff', '#d0b8f8', '#a0e8ff', '#f0f8ff']
  }
]

export const DEFAULT_THEME = 'golden'

// Custom (user-authored) themes are passed alongside the built-ins.
export function getTheme(id, custom = []) {
  return custom.find((t) => t.id === id) || THEMES.find((t) => t.id === id) || THEMES[0]
}

// Parse an "r, g, b" string into [r,g,b] numbers for canvas fillStyle.
export function accentArray(id, custom = []) {
  return getTheme(id, custom).accentRgb.split(',').map((n) => Number(n.trim()))
}

// Apply a theme's CSS variables to :root. Called on load and whenever the
// theme changes.
export function applyTheme(id, custom = []) {
  const t = getTheme(id, custom)
  const root = document.documentElement
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v)
  root.style.setProperty('--accent-rgb', t.accentRgb)
  return t
}

// ---- custom-theme construction (the settings-panel theme editor) ----

export function hexToRgbArr(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const clamp255 = (n) => Math.max(0, Math.min(255, Math.round(n)))
const toHex = (rgb) => '#' + rgb.map((c) => clamp255(c).toString(16).padStart(2, '0')).join('')
// Linear mix of two hex colors: 0 → a, 1 → b.
export function mixHex(a, b, t) {
  const A = hexToRgbArr(a) || [0, 0, 0]
  const B = hexToRgbArr(b) || [0, 0, 0]
  return toHex(A.map((c, i) => c + (B[i] - c) * t))
}

// Standard ANSI hues used as the seed for generated (custom-theme) ramps.
const BASE_ANSI = ['#181818', '#e05a5a', '#5ac878', '#d8b85a', '#5a8ad8', '#b878c8', '#5ac8c8', '#d8d8d8']

// Derive a 16-color ANSI ramp for a custom theme: normals ground toward the
// theme bg; brights lighten and tint 15% toward the accent. Reds stay red,
// greens stay green — exit codes and diffs must read at a glance.
export function makeAnsiRamp(bg, accent) {
  const normals = BASE_ANSI.map((c) => mixHex(c, bg, 0.1))
  const brights = BASE_ANSI.map((c) => mixHex(mixHex(c, '#ffffff', 0.25), accent, 0.15))
  return [...normals, ...brights]
}

// xterm's theme-object color keys, in ANSI order 0-15.
const ANSI_KEYS = [
  'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite'
]

// Full xterm theme for a theme id: cursor/selection anchors + the ANSI ramp.
// Background stays transparent so the space imagery shows through.
export function xtermTheme(id, custom = []) {
  const t = getTheme(id, custom)
  const out = { background: 'rgba(0,0,0,0)', ...(t.xterm || {}) }
  const ramp = (t.ansi && t.ansi.length === 16) ? t.ansi : THEMES[0].ansi
  ANSI_KEYS.forEach((k, i) => { out[k] = ramp[i] })
  return out
}

// Build a full theme from four base colors. Derived vars follow the same
// relationships the built-ins use, so every REQUIRED_VAR is always defined.
export function makeCustomTheme(id, label, base) {
  const bg = hexToRgbArr(base.bg) ? base.bg : '#07060a'
  const fg = hexToRgbArr(base.fg) ? base.fg : '#f0e6d0'
  const accent = hexToRgbArr(base.accent) ? base.accent : '#f2ce8a'
  const onAccent = hexToRgbArr(base.onAccent) ? base.onAccent : '#08111d'
  const [ar, ag, ab] = hexToRgbArr(accent)
  const [br, bgr, bb] = hexToRgbArr(mixHex(bg, accent, 0.08))
  return {
    id,
    label,
    swatch: accent,
    accentRgb: `${ar}, ${ag}, ${ab}`,
    base: { bg, fg, accent, onAccent },
    vars: {
      '--bg': bg,
      '--panel': `rgba(${br}, ${bgr}, ${bb}, 0.5)`,
      '--panel-edge': `rgba(${ar}, ${ag}, ${ab}, 0.22)`,
      '--fg': fg,
      '--muted': mixHex(fg, bg, 0.45),
      '--accent': accent,
      '--accent-dim': mixHex(accent, '#000000', 0.45),
      '--on-accent': onAccent
    },
    xterm: { foreground: fg, cursor: accent, cursorAccent: onAccent, selectionBackground: mixHex(accent, bg, 0.65) },
    ansi: makeAnsiRamp(bg, accent)
  }
}
