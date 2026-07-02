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
      '--panel': 'rgba(18, 16, 12, 0.66)',
      '--panel-edge': 'rgba(242, 206, 138, 0.22)',
      '--fg': '#f0e6d0',
      '--muted': '#b7a888',
      '--accent': '#f2ce8a',
      '--accent-dim': '#8a6f3a',
      '--on-accent': '#08111d'
    },
    xterm: { foreground: '#f0e6d0', cursor: '#f2ce8a', cursorAccent: '#16120a', selectionBackground: '#4a3a1f' }
  },
  {
    id: 'matrix',
    label: 'Matrix Green',
    swatch: '#57ff8f',
    accentRgb: '87, 255, 143',
    vars: {
      '--bg': '#02080a',
      '--panel': 'rgba(6, 18, 12, 0.66)',
      '--panel-edge': 'rgba(87, 255, 143, 0.22)',
      '--fg': '#d6ffd9',
      '--muted': '#7fb890',
      '--accent': '#57ff8f',
      '--accent-dim': '#2f7a4d',
      '--on-accent': '#032010'
    },
    xterm: { foreground: '#d6ffd9', cursor: '#57ff8f', cursorAccent: '#032010', selectionBackground: '#1f5a37' }
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    swatch: '#ff4fd8',
    accentRgb: '255, 79, 216',
    vars: {
      '--bg': '#0a0410',
      '--panel': 'rgba(22, 8, 30, 0.64)',
      '--panel-edge': 'rgba(255, 79, 216, 0.24)',
      '--fg': '#ffdcf5',
      '--muted': '#c48fc0',
      '--accent': '#ff4fd8',
      '--accent-dim': '#8a2e7a',
      '--on-accent': '#180420'
    },
    xterm: { foreground: '#ffdcf5', cursor: '#ff4fd8', cursorAccent: '#180420', selectionBackground: '#5a1f52' }
  },
  {
    id: 'ice',
    label: 'Ice Blue',
    swatch: '#6fd6ff',
    accentRgb: '111, 214, 255',
    vars: {
      '--bg': '#03070d',
      '--panel': 'rgba(10, 16, 24, 0.64)',
      '--panel-edge': 'rgba(111, 214, 255, 0.22)',
      '--fg': '#dcefff',
      '--muted': '#8fb2c8',
      '--accent': '#6fd6ff',
      '--accent-dim': '#356a86',
      '--on-accent': '#04121d'
    },
    xterm: { foreground: '#dcefff', cursor: '#6fd6ff', cursorAccent: '#04121d', selectionBackground: '#1f465a' }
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
      '--panel': `rgba(${br}, ${bgr}, ${bb}, 0.66)`,
      '--panel-edge': `rgba(${ar}, ${ag}, ${ab}, 0.22)`,
      '--fg': fg,
      '--muted': mixHex(fg, bg, 0.45),
      '--accent': accent,
      '--accent-dim': mixHex(accent, '#000000', 0.45),
      '--on-accent': onAccent
    },
    xterm: { foreground: fg, cursor: accent, cursorAccent: onAccent, selectionBackground: mixHex(accent, bg, 0.65) }
  }
}
