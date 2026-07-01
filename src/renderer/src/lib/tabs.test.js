import { describe, it, expect } from 'vitest'
import { createTab, removeTabState } from './tabs.js'

describe('createTab', () => {
  it('builds a shell tab', () => {
    expect(createTab('a', 'shell')).toEqual({ id: 'a', title: 'shell', kind: 'shell', account: undefined })
  })

  it('labels a claude tab by its profile label', () => {
    const t = createTab('b', 'claude', 'business', [{ id: 'business', label: 'Work' }])
    expect(t.title).toBe('claude · Work')
  })

  it('falls back to the account id when the profile is unknown', () => {
    expect(createTab('c', 'claude', 'mystery', []).title).toBe('claude · mystery')
  })
})

describe('removeTabState', () => {
  const tabs = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  it('removes a non-active tab and keeps the active one', () => {
    const r = removeTabState(tabs, 'a', 'b', 'fresh')
    expect(r.tabs.map((t) => t.id)).toEqual(['a', 'c'])
    expect(r.activeId).toBe('a')
    expect(r.replaced).toBe(false)
  })

  it('moves active to the last remaining tab when the active tab is removed', () => {
    const r = removeTabState(tabs, 'b', 'b', 'fresh')
    expect(r.activeId).toBe('c')
  })

  // FAIL-TEST: the "exit the last tab" zombie bug — must respawn, never go to 0.
  it('never leaves zero tabs: replaces the last one with a fresh shell', () => {
    const r = removeTabState([{ id: 'only' }], 'only', 'only', 'fresh')
    expect(r.replaced).toBe(true)
    expect(r.tabs).toHaveLength(1)
    expect(r.tabs[0]).toMatchObject({ id: 'fresh', kind: 'shell' })
    expect(r.activeId).toBe('fresh')
  })

  it('is a no-op-ish when removing an id that is not present', () => {
    const r = removeTabState(tabs, 'a', 'zzz', 'fresh')
    expect(r.tabs.map((t) => t.id)).toEqual(['a', 'b', 'c'])
    expect(r.activeId).toBe('a')
  })
})
