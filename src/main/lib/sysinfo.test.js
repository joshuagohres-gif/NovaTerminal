import { describe, it, expect } from 'vitest'
import { readCpuTimes, cpuPercent, parseMemInfo, parseBattery, maxThermal, parseNvidiaSmi } from './sysinfo.js'

describe('cpu sampling', () => {
  const mk = (idle, busy) => [{ times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } }]
  it('computes usage from two samples', () => {
    const a = readCpuTimes(mk(1000, 1000))
    const b = readCpuTimes(mk(1500, 1500)) // +500 idle, +500 busy → 50%
    expect(cpuPercent(a, b)).toBe(50)
  })
  it('handles zero/backwards deltas and missing samples', () => {
    const a = readCpuTimes(mk(100, 100))
    expect(cpuPercent(a, a)).toBe(null)
    expect(cpuPercent(null, a)).toBe(null)
  })
})

describe('parseMemInfo', () => {
  const text = 'MemTotal:       16000000 kB\nMemFree:         1000000 kB\nMemAvailable:    8000000 kB\n'
  it('uses MemAvailable, returns bytes', () => {
    const m = parseMemInfo(text)
    expect(m.total).toBe(16000000 * 1024)
    expect(m.used).toBe(8000000 * 1024)
  })
  it('returns null when fields are missing', () => {
    expect(parseMemInfo('MemTotal: 1 kB')).toBe(null)
    expect(parseMemInfo('')).toBe(null)
  })
})

describe('parseBattery', () => {
  it('discharging shows negative watts from power_now (µW)', () => {
    const b = parseBattery({ capacity: 84, status: 'Discharging', powerNow: 12400000 })
    expect(b).toEqual({ percent: 84, charging: false, watts: -12.4, status: 'Discharging' })
  })
  it('derives watts from current+voltage when power_now is absent', () => {
    const b = parseBattery({ capacity: 50, status: 'Charging', currentNow: 2000000, voltageNow: 12000000 })
    expect(b.watts).toBe(24)
    expect(b.charging).toBe(true)
  })
  it('clamps percent and tolerates missing rate data', () => {
    expect(parseBattery({ capacity: 120, status: 'Full' }).percent).toBe(100)
    expect(parseBattery({ capacity: 84, status: 'Discharging' }).watts).toBe(null)
    expect(parseBattery({ capacity: NaN, status: 'Full' })).toBe(null)
  })
})

describe('maxThermal', () => {
  it('returns the hottest zone in °C', () => {
    expect(maxThermal([45000, 62000, 51000])).toBe(62)
  })
  it('rejects sentinel/garbage values', () => {
    expect(maxThermal([0, -40000, 200000])).toBe(null)
    expect(maxThermal([])).toBe(null)
  })
})

describe('parseNvidiaSmi', () => {
  it('parses util + memory (MiB → bytes)', () => {
    const g = parseNvidiaSmi('23, 512, 4096\n')
    expect(g.util).toBe(23)
    expect(g.memUsed).toBe(512 * 1024 * 1024)
    expect(g.memTotal).toBe(4096 * 1024 * 1024)
  })
  it('rejects malformed output', () => {
    expect(parseNvidiaSmi('')).toBe(null)
    expect(parseNvidiaSmi('N/A, N/A, N/A')).toBe(null)
  })
})
