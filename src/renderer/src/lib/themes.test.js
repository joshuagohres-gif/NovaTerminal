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

// ---- custom themes ----
import { makeCustomTheme, mixHex, hexToRgbArr } from './themes'
import { getTheme as getThemeC, accentArray as accentArrayC } from './themes'

describe('custom themes', () => {
  const custom = makeCustomTheme('night', 'Night Ops', { bg: '#000010', fg: '#e0e0ff', accent: '#4488ff', onAccent: '#ffffff' })

  it('hexToRgbArr parses and rejects', () => {
    expect(hexToRgbArr('#4488ff')).toEqual([68, 136, 255])
    expect(hexToRgbArr('4488ff')).toEqual([68, 136, 255])
    expect(hexToRgbArr('#fff')).toBe(null)
    expect(hexToRgbArr('nope')).toBe(null)
  })

  it('mixHex interpolates', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000')
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff')
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
  })

  it('makeCustomTheme defines every required var + xterm block', () => {
    for (const v of REQUIRED_VARS) expect(custom.vars[v], v).toBeTruthy()
    expect(custom.accentRgb).toBe('68, 136, 255')
    expect(custom.base.bg).toBe('#000010')
    expect(custom.xterm.cursor).toBe('#4488ff')
  })

  it('falls back to safe colors on bad input', () => {
    const t = makeCustomTheme('x', 'X', { bg: 'junk', fg: null, accent: undefined, onAccent: 7 })
    for (const v of REQUIRED_VARS) expect(t.vars[v], v).toBeTruthy()
  })

  it('getTheme/accentArray search custom list first', () => {
    expect(getThemeC('night', [custom]).label).toBe('Night Ops')
    expect(accentArrayC('night', [custom])).toEqual([68, 136, 255])
    expect(getThemeC('night', []).id).toBe('golden') // unknown → default
  })
})
