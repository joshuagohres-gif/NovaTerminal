import { describe, it, expect, afterAll } from 'vitest'
import { rmSync, mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { DEFAULTS, sanitize, loadSettings, saveSettings } from './settings.js'

describe('sanitize', () => {
  it('drops unknown keys', () => {
    expect(sanitize({ hack: 'rm -rf', __proto__: {} })).toEqual({})
  })
  it('keeps well-typed known keys', () => {
    expect(sanitize({ crt: true, theme: 'matrix', fontSize: 16 }))
      .toEqual({ crt: true, theme: 'matrix', fontSize: 16 })
  })
  it('rejects wrong types', () => {
    expect(sanitize({ crt: 'yes', fontSize: 'big', theme: 42 })).toEqual({})
  })
  it('clamps numeric ranges', () => {
    expect(sanitize({ fontSize: 999 }).fontSize).toBe(40)
    expect(sanitize({ fontSize: 1 }).fontSize).toBe(8)
    expect(sanitize({ bgOpacity: 5 }).bgOpacity).toBe(1)
    expect(sanitize({ bgOpacity: 0 }).bgOpacity).toBe(0.15)
    expect(sanitize({ audioVolume: -3 }).audioVolume).toBe(0)
  })
  it('rejects over-long strings and non-objects', () => {
    expect(sanitize({ theme: 'x'.repeat(100) })).toEqual({})
    expect(sanitize(null)).toEqual({})
    expect(sanitize('nope')).toEqual({})
  })
})

describe('load/save round-trip', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nova-settings-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('returns defaults when no file exists', () => {
    expect(loadSettings(dir)).toEqual(DEFAULTS)
  })
  it('persists a sanitized merge and reloads it', () => {
    saveSettings(dir, { crt: true, theme: 'ice', bogus: 1 })
    const s = loadSettings(dir)
    expect(s.crt).toBe(true)
    expect(s.theme).toBe('ice')
    expect(s.bogus).toBeUndefined()
    expect(s.cursorFx).toBe(DEFAULTS.cursorFx) // untouched keys keep defaults
  })
  it('merges successive saves', () => {
    saveSettings(dir, { fontSize: 18 })
    const s = loadSettings(dir)
    expect(s.fontSize).toBe(18)
    expect(s.theme).toBe('ice') // from the previous save
  })
})
