import { describe, it, expect } from 'vitest'
import { THEMES, DEFAULT_THEME, getTheme, accentArray } from './themes'

// Every theme must define the same set of CSS vars so switching never leaves a
// stale value from the previous theme lingering on :root.
const REQUIRED_VARS = ['--bg', '--panel', '--panel-edge', '--fg', '--muted', '--accent', '--accent-dim', '--on-accent']

describe('themes', () => {
  it('has a stable set of themes with unique ids', () => {
    expect(THEMES.length).toBeGreaterThanOrEqual(3)
    const ids = THEMES.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(DEFAULT_THEME)
  })

  it('every theme defines all required CSS vars, a label, swatch and xterm block', () => {
    for (const t of THEMES) {
      expect(t.label, `${t.id} label`).toBeTruthy()
      expect(t.swatch, `${t.id} swatch`).toMatch(/^#[0-9a-f]{3,8}$/i)
      for (const v of REQUIRED_VARS) {
        expect(t.vars[v], `${t.id} missing ${v}`).toBeTruthy()
      }
      expect(t.xterm.foreground, `${t.id} xterm.foreground`).toBeTruthy()
      expect(t.xterm.cursor, `${t.id} xterm.cursor`).toBeTruthy()
    }
  })

  it('accentRgb parses to three 0-255 integers', () => {
    for (const t of THEMES) {
      const rgb = accentArray(t.id)
      expect(rgb).toHaveLength(3)
      for (const n of rgb) {
        expect(Number.isInteger(n)).toBe(true)
        expect(n).toBeGreaterThanOrEqual(0)
        expect(n).toBeLessThanOrEqual(255)
      }
    }
  })

  it('getTheme falls back to the first theme for an unknown id', () => {
    expect(getTheme('does-not-exist')).toBe(THEMES[0])
    expect(getTheme('matrix').id).toBe('matrix')
  })
})
