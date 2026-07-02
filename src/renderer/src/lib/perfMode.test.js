import { describe, it, expect, vi } from 'vitest'
import { resolvePerfActive, createJankProbe } from './perfMode'

describe('resolvePerfActive', () => {
  it('off is never active', () => {
    expect(resolvePerfActive('off', { onBattery: true, janky: true })).toBe(false)
  })
  it('on is always active', () => {
    expect(resolvePerfActive('on', {})).toBe(true)
  })
  it('auto follows battery or jank', () => {
    expect(resolvePerfActive('auto', {})).toBe(false)
    expect(resolvePerfActive('auto', { onBattery: true })).toBe(true)
    expect(resolvePerfActive('auto', { janky: true })).toBe(true)
  })
})

describe('createJankProbe', () => {
  it('flags sustained slow frames and recovers', () => {
    const onChange = vi.fn()
    const p = createJankProbe({ thresholdMs: 40, windowMs: 1000, onChange })
    let ts = 0
    // 60 slow frames (60ms each) over 3.6s → janky
    for (let i = 0; i < 60; i++) { ts += 60; p.sample(ts, 60) }
    expect(p.janky).toBe(true)
    expect(onChange).toHaveBeenLastCalledWith(true)
    // then fast frames (10ms) → recovers once the window refills
    for (let i = 0; i < 200; i++) { ts += 10; p.sample(ts, 10) }
    expect(p.janky).toBe(false)
    expect(onChange).toHaveBeenLastCalledWith(false)
  })

  it('needs a full window of data before flagging', () => {
    const p = createJankProbe({ thresholdMs: 40, windowMs: 1000 })
    expect(p.sample(100, 200)).toBe(false) // one bad frame ≠ jank
  })

  it('ignores suspension-sized deltas', () => {
    const p = createJankProbe({ thresholdMs: 40, windowMs: 1000 })
    let ts = 0
    for (let i = 0; i < 50; i++) { ts += 60; p.sample(ts, 60) }
    expect(p.janky).toBe(true)
    p.sample(ts + 5000, 5000) // tab was hidden — resets samples, keeps state until real data
    expect(p.janky).toBe(true)
  })
})
