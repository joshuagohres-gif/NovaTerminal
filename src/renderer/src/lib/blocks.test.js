import { describe, it, expect } from 'vitest'
import { createBlockTracker } from './blocks'

const mk = (line) => ({ line })

describe('createBlockTracker', () => {
  it('tracks prompt → start → end into one block', () => {
    const t = createBlockTracker()
    t.onPrompt(mk(3))
    t.onCmdStart(mk(4), 'npm test', 1000)
    t.onCmdEnd(0, 4000)
    const [b] = t.list()
    expect(b.marker.line).toBe(3) // anchored at the prompt row
    expect(b.cmd).toBe('npm test')
    expect(b.exit).toBe(0)
    expect(b.endTs - b.startTs).toBe(3000)
    expect(b.running).toBe(false)
  })

  it('falls back to the start marker when no prompt marker is alive', () => {
    const t = createBlockTracker()
    const dead = mk(-1)
    t.onPrompt(dead)
    t.onCmdStart(mk(7), 'ls', 1)
    expect(t.list()[0].marker.line).toBe(7)
  })

  it('navigates prev/next block lines', () => {
    const t = createBlockTracker()
    for (const [p, c] of [[0, 1], [10, 11], [20, 21]]) {
      t.onPrompt(mk(p)); t.onCmdStart(mk(c), 'x', 1); t.onCmdEnd(0, 2)
    }
    expect(t.prevLine(15)).toBe(10)
    expect(t.prevLine(10)).toBe(0)
    expect(t.nextLine(10)).toBe(20)
    expect(t.nextLine(25)).toBe(null)
    expect(t.prevLine(0)).toBe(null)
  })

  it('at() returns the covering block and its extent', () => {
    const t = createBlockTracker()
    t.onPrompt(mk(0)); t.onCmdStart(mk(1), 'a', 1); t.onCmdEnd(0, 2)
    t.onPrompt(mk(10)); t.onCmdStart(mk(11), 'b', 3); t.onCmdEnd(1, 4)
    const hit = t.at(5)
    expect(hit.block.cmd).toBe('a')
    expect(hit.startLine).toBe(0)
    expect(hit.endLine).toBe(9)
    expect(t.at(10).block.cmd).toBe('b')
    expect(t.at(10).endLine).toBe(Infinity)
  })

  it('prunes disposed markers and caps the list', () => {
    const t = createBlockTracker({ max: 2 })
    const m1 = mk(0)
    t.onPrompt(m1); t.onCmdStart(mk(1), 'one', 1); t.onCmdEnd(0, 2)
    t.onPrompt(mk(5)); t.onCmdStart(mk(6), 'two', 3); t.onCmdEnd(0, 4)
    t.onPrompt(mk(9)); t.onCmdStart(mk(10), 'three', 5); t.onCmdEnd(0, 6)
    expect(t.list().map((b) => b.cmd)).toEqual(['two', 'three'])
    m1.line = -1 // disposed markers vanish
    expect(t.list().length).toBe(2)
  })

  it('an unfinished command stays running', () => {
    const t = createBlockTracker()
    t.onPrompt(mk(0)); t.onCmdStart(mk(1), 'sleep 99', 1)
    expect(t.list()[0].running).toBe(true)
    t.onCmdEnd(130, 9)
    expect(t.list()[0].exit).toBe(130)
  })
})
