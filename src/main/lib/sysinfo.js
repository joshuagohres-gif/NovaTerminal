import { readFileSync, readdirSync } from 'fs'
import { cpus, loadavg, totalmem, freemem, uptime } from 'os'
import { execFile } from 'child_process'

// System diagnostics for the status bar. The parsers are pure (unit-tested);
// createSysCollector wires them to /proc and /sys (Linux) with portable
// os.* fallbacks, plus optional nvidia-smi GPU sampling. Everything is
// best-effort: a missing source just omits that datapoint.

// --- CPU: usage % from the delta of two os.cpus() samples ---
export function readCpuTimes(cpuList) {
  let idle = 0
  let total = 0
  for (const c of cpuList || []) {
    for (const [k, v] of Object.entries(c.times)) {
      total += v
      if (k === 'idle') idle += v
    }
  }
  return { idle, total }
}

export function cpuPercent(prev, cur) {
  if (!prev || !cur) return null
  const dTotal = cur.total - prev.total
  const dIdle = cur.idle - prev.idle
  if (dTotal <= 0) return null
  return Math.max(0, Math.min(100, Math.round(((dTotal - dIdle) / dTotal) * 100)))
}

// --- Memory: prefer MemAvailable from /proc/meminfo (Linux) ---
export function parseMemInfo(text) {
  const get = (key) => {
    const m = new RegExp('^' + key + ':\\s+(\\d+) kB', 'm').exec(text || '')
    return m ? Number(m[1]) * 1024 : null
  }
  const total = get('MemTotal')
  const avail = get('MemAvailable')
  if (total == null || avail == null) return null
  return { total, used: total - avail }
}

// --- Battery: /sys/class/power_supply/BAT* ---
// power_now is µW; some machines expose current_now (µA) + voltage_now (µV).
export function parseBattery({ capacity, status, powerNow, currentNow, voltageNow }) {
  const percent = Number.isFinite(capacity) ? Math.max(0, Math.min(100, capacity)) : null
  if (percent == null) return null
  const charging = status === 'Charging'
  let watts = null
  if (Number.isFinite(powerNow) && powerNow > 0) watts = powerNow / 1e6
  else if (Number.isFinite(currentNow) && Number.isFinite(voltageNow)) watts = (currentNow * voltageNow) / 1e12
  if (watts != null) {
    watts = Math.round(watts * 10) / 10
    if (status === 'Discharging') watts = -watts
    else if (!charging && status !== 'Charging') watts = status === 'Full' ? 0 : watts
  }
  return { percent, charging, watts, status: status || 'Unknown' }
}

// --- Temperature: hottest thermal zone, °C ---
export function maxThermal(milliDegrees) {
  const valid = (milliDegrees || []).filter((n) => Number.isFinite(n) && n > 1000 && n < 150000)
  if (!valid.length) return null
  return Math.round(Math.max(...valid) / 1000)
}

// --- GPU: parse `nvidia-smi --query-gpu=... --format=csv,noheader,nounits` ---
export function parseNvidiaSmi(out) {
  const line = String(out || '').trim().split('\n')[0]
  if (!line) return null
  const parts = line.split(',').map((s) => Number(s.trim()))
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null
  return { util: parts[0], memUsed: parts[1] * 1024 * 1024, memTotal: parts[2] * 1024 * 1024 }
}

const readNum = (p) => { try { return Number(readFileSync(p, 'utf8').trim()) } catch { return NaN } }
const readStr = (p) => { try { return readFileSync(p, 'utf8').trim() } catch { return null } }

// The live collector. getAppMetrics is injected (Electron's app.getAppMetrics)
// so this module stays testable without Electron.
export function createSysCollector({ getAppMetrics } = {}) {
  let prevCpu = readCpuTimes(cpus())
  let gpuFails = 0

  const readBattery = () => {
    try {
      const base = '/sys/class/power_supply'
      const bat = readdirSync(base).find((d) => d.startsWith('BAT'))
      if (!bat) return null
      return parseBattery({
        capacity: readNum(`${base}/${bat}/capacity`),
        status: readStr(`${base}/${bat}/status`),
        powerNow: readNum(`${base}/${bat}/power_now`),
        currentNow: readNum(`${base}/${bat}/current_now`),
        voltageNow: readNum(`${base}/${bat}/voltage_now`)
      })
    } catch { return null }
  }

  const readTemp = () => {
    try {
      const base = '/sys/class/thermal'
      const zones = readdirSync(base).filter((d) => d.startsWith('thermal_zone'))
      return maxThermal(zones.map((z) => readNum(`${base}/${z}/temp`)))
    } catch { return null }
  }

  const readGpu = () => new Promise((resolve) => {
    if (gpuFails >= 2) return resolve(null) // nvidia-smi absent/broken — stop asking
    execFile('nvidia-smi', ['--query-gpu=utilization.gpu,memory.used,memory.total', '--format=csv,noheader,nounits'],
      { timeout: 900 }, (err, stdout) => {
        if (err) { gpuFails++; return resolve(null) }
        gpuFails = 0
        resolve(parseNvidiaSmi(stdout))
      })
  })

  return {
    async sample() {
      const curCpu = readCpuTimes(cpus())
      const cpu = cpuPercent(prevCpu, curCpu)
      prevCpu = curCpu

      let mem = null
      if (process.platform === 'linux') {
        try { mem = parseMemInfo(readFileSync('/proc/meminfo', 'utf8')) } catch { /* fall through */ }
      }
      if (!mem) mem = { total: totalmem(), used: totalmem() - freemem() }

      // This app's own footprint across all Electron processes.
      let app = null
      try {
        const metrics = getAppMetrics ? getAppMetrics() : []
        let cpuSum = 0
        let memSum = 0
        const procs = metrics.map((m) => {
          cpuSum += m.cpu?.percentCPUUsage || 0
          const kb = m.memory?.workingSetSize || 0
          memSum += kb * 1024
          return { type: m.type, cpu: Math.round((m.cpu?.percentCPUUsage || 0) * 10) / 10, mem: kb * 1024 }
        })
        app = { cpu: Math.round(cpuSum * 10) / 10, mem: memSum, procs }
      } catch { /* metrics unavailable */ }

      const [gpu] = await Promise.all([process.platform === 'linux' ? readGpu() : Promise.resolve(null)])

      return {
        ts: Date.now(),
        cpu,
        load: loadavg()[0],
        cores: cpus().length,
        mem,
        battery: process.platform === 'linux' ? readBattery() : null,
        temp: process.platform === 'linux' ? readTemp() : null,
        gpu,
        app,
        uptime: uptime()
      }
    }
  }
}
