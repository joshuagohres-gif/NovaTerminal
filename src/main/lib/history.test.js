import { describe, it, expect, afterAll } from 'vitest'
import { rmSync, mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { parseLines, validEntry, filterSearch, scoreSuggest, createHistoryStore } from './history.js'

const E = (cmd, over = {}) => ({ cmd, cwd: '/home/u', exit: 0, durationMs: 10, ts: Date.now(), ...over })

describe('parseLines / validEntry', () => {
  it('parses good lines and skips corrupt ones', () => {
    const raw = JSON.stringify(E('ls')) + '\n{broken\n' + JSON.stringify(E('pwd')) + '\n'
    expect(parseLines(raw).map((e) => e.cmd)).toEqual(['ls', 'pwd'])
  })
  it('rejects empty/space-prefixed/oversized commands', () => {
    expect(validEntry(E('ls'))).toBe(true)
    expect(validEntry(E(' secret'))).toBe(false)
    expect(validEntry(E(''))).toBe(false)
    expect(validEntry(E('x'.repeat(5000)))).toBe(false)
    expect(validEntry(null)).toBe(false)
  })
})

describe('filterSearch', () => {
  const entries = [
    E('git status', { cwd: '/repo', ts: 1 }),
    E('git push', { cwd: '/repo', exit: 1, ts: 2 }),
    E('npm test', { cwd: '/app', ts: 3 }),
    E('git status', { cwd: '/app', ts: 4 })
  ]
  it('matches all terms, newest first, deduped by cmd', () => {
    const r = filterSearch(entries, 'git')
    expect(r.map((e) => e.cmd)).toEqual(['git status', 'git push'])
    expect(r[0].cwd).toBe('/app') // newest occurrence wins
  })
  it('supports cwd: and exit: filters', () => {
    expect(filterSearch(entries, 'cwd:repo').map((e) => e.cmd)).toEqual(['git push', 'git status'])
    expect(filterSearch(entries, 'git exit:1').map((e) => e.cmd)).toEqual(['git push'])
  })
  it('empty query returns newest distinct commands', () => {
    expect(filterSearch(entries, '').length).toBe(3)
  })
})

describe('scoreSuggest', () => {
  const now = Date.now()
  const entries = [
    E('git status', { ts: now - 30 * 864e5 }), // old
    E('git push', { ts: now }), // fresh
    E('git push', { ts: now }), // used twice
    E('grep foo', { ts: now })
  ]
  it('ranks by recency-weighted frequency under a prefix', () => {
    expect(scoreSuggest(entries, 'git', '', now)[0]).toBe('git push')
  })
  it('excludes exact match of the prefix itself', () => {
    expect(scoreSuggest(entries, 'git push', '', now)).toEqual([])
  })
  it('cwd bonus breaks ties', () => {
    const es = [E('make all', { cwd: '/a', ts: now }), E('make test', { cwd: '/b', ts: now })]
    expect(scoreSuggest(es, 'make', '/b', now)[0]).toBe('make test')
  })
})

describe('createHistoryStore round-trip', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nova-hist-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  it('records, persists, and reloads', () => {
    const s1 = createHistoryStore(dir)
    expect(s1.record({ cmd: 'echo hi', cwd: '/tmp', exit: 0, durationMs: 5 })).toBe(true)
    expect(s1.record({ cmd: ' secret' })).toBe(false)
    const s2 = createHistoryStore(dir)
    expect(s2.size()).toBe(1)
    expect(s2.search('echo')[0].cmd).toBe('echo hi')
  })
})
