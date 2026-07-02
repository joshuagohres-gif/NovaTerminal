import { describe, it, expect, vi } from 'vitest'
import { createFloodGate, createBatcher } from './flood'

describe('createFloodGate', () => {
  it('pauses above high water and resumes below low water', () => {
    const onPause = vi.fn()
    const onResume = vi.fn()
    const g = createFloodGate({ highWater: 100, lowWater: 20, onPause, onResume })
    g.add(50)
    expect(g.paused).toBe(false)
    g.add(60) // 110 > 100
    expect(g.paused).toBe(true)
    expect(onPause).toHaveBeenCalledTimes(1)
    g.drain(50) // 60 still ≥ 20
    expect(g.paused).toBe(true)
    g.drain(45) // 15 < 20
    expect(g.paused).toBe(false)
    expect(onResume).toHaveBeenCalledTimes(1)
  })

  it('does not double-fire pause and never goes negative', () => {
    const onPause = vi.fn()
    const g = createFloodGate({ highWater: 10, lowWater: 2, onPause })
    g.add(20); g.add(20)
    expect(onPause).toHaveBeenCalledTimes(1)
    g.drain(1000)
    expect(g.pending).toBe(0)
  })

  it('reset resumes a paused gate', () => {
    const onResume = vi.fn()
    const g = createFloodGate({ highWater: 10, lowWater: 2, onResume })
    g.add(20)
    g.reset()
    expect(g.paused).toBe(false)
    expect(g.pending).toBe(0)
    expect(onResume).toHaveBeenCalledTimes(1)
  })
})

describe('createBatcher', () => {
  it('coalesces pushes into one flush per scheduled frame', () => {
    let frame = null
    const b = createBatcher((f) => { frame = f })
    const out = []
    b.onFlush((d) => out.push(d))
    b.push('a'); b.push('b'); b.push('c')
    expect(out).toEqual([])
    frame()
    expect(out).toEqual(['abc'])
    b.push('d')
    frame()
    expect(out).toEqual(['abc', 'd'])
  })

  it('trim keeps the newest bytes', () => {
    const b = createBatcher(() => {})
    b.push('11111'); b.push('22222'); b.push('33333')
    b.trim(12)
    expect(b.size).toBe(10) // drops oldest whole chunks until under the cap
    b.trim(3)
    expect(b.size).toBe(5) // never drops the final chunk
  })
})
