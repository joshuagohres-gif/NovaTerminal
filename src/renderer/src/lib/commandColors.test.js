import { describe, it, expect } from 'vitest'
import { commandColor } from './commandColors'

describe('commandColor', () => {
  it('colors aries red', () => {
    expect(commandColor('aries')).toBe('#ff4d4d')
  })
  it('colors version-control commands', () => {
    expect(commandColor('git')).toBe('#f5a623')
    expect(commandColor('gh')).toBe('#f5a623')
  })
  it('groups JS toolchain and destructive commands distinctly', () => {
    expect(commandColor('npm')).toBe('#57ff8f')
    expect(commandColor('rm')).toBe('#ff6b6b')
    expect(commandColor('sudo')).toBe('#ff6b6b')
  })
  it('returns null for unknown/empty input', () => {
    expect(commandColor('frobnicate')).toBeNull()
    expect(commandColor('')).toBeNull()
    expect(commandColor(undefined)).toBeNull()
  })
})
