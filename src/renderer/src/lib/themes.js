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

export function getTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0]
}

// Parse an "r, g, b" string into [r,g,b] numbers for canvas fillStyle.
export function accentArray(id) {
  return getTheme(id).accentRgb.split(',').map((n) => Number(n.trim()))
}

// Apply a theme's CSS variables to :root. Called on load and whenever the
// theme changes.
export function applyTheme(id) {
  const t = getTheme(id)
  const root = document.documentElement
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v)
  root.style.setProperty('--accent-rgb', t.accentRgb)
  return t
}
