import { describe, it, expect } from 'vitest'
import { byNewest, balanceOf, caesar, uid } from './channels'

describe('channels helpers', () => {
  it('byNewest sorts descending by ts and does not mutate', () => {
    const list = [{ ts: 1 }, { ts: 3 }, { ts: 2 }, {}]
    const sorted = byNewest(list)
    expect(sorted.map((x) => x.ts)).toEqual([3, 2, 1, undefined])
    expect(list[0].ts).toBe(1)
  })

  it('balanceOf sums deltas per account, case/space-insensitively', () => {
    const ledger = [
      { account: 'Fen Sur', delta: 5000 },
      { account: ' fen sur ', delta: -1200 },
      { account: 'Other', delta: 99 },
      { account: 'Fen Sur', delta: '300' }
    ]
    expect(balanceOf(ledger, 'fen sur')).toBe(4100)
    expect(balanceOf(ledger, '')).toBe(0)
    expect(balanceOf(ledger, 'nobody')).toBe(0)
  })

  it('caesar shifts letters both ways and preserves case/punctuation', () => {
    expect(caesar('ATLAS', 3)).toBe('DWODV')
    expect(caesar('DWODV', -3)).toBe('ATLAS')
    expect(caesar('Burn the Accords!', 5)).toBe('Gzws ymj Fhhtwix!')
    expect(caesar(caesar('round trip 3526', 17), -17)).toBe('round trip 3526')
  })

  it('caesar normalizes negative and oversized shifts', () => {
    expect(caesar('abc', 29)).toBe(caesar('abc', 3))
    expect(caesar('abc', -1)).toBe(caesar('abc', 25))
  })

  it('uid returns unique non-empty ids', () => {
    expect(uid()).toBeTruthy()
    expect(uid()).not.toBe(uid())
  })
})
