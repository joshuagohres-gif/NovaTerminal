// Performance mode. Setting is 'off' | 'on' | 'auto'.
//   off  → all effects as configured
//   on   → effects suppressed (video paused, trail/sparks/CRT anim off)
//   auto → engage when on battery power or when sustained jank is detected
//
// resolvePerfActive is the pure decision; createJankProbe samples rAF deltas
// and reports sustained jank (avg frame time above threshold for a window).

export function resolvePerfActive(mode, { onBattery = false, janky = false } = {}) {
  if (mode === 'on') return true
  if (mode === 'auto') return onBattery || janky
  return false
}

export function createJankProbe({ thresholdMs = 40, windowMs = 3000, onChange } = {}) {
  let samples = [] // [ts, dt]
  let janky = false
  return {
    get janky() { return janky },
    // Feed one frame delta (ms) with its timestamp.
    sample(ts, dt) {
      // Ignore huge deltas (tab hidden / suspended) — they're not render jank.
      if (dt > 1000) { samples = []; return janky }
      samples.push([ts, dt])
      const cutoff = ts - windowMs
      while (samples.length && samples[0][0] < cutoff) samples.shift()
      const span = samples.length ? ts - samples[0][0] : 0
      if (span < windowMs * 0.8 || samples.length < 10) return janky
      const avg = samples.reduce((s, [, d]) => s + d, 0) / samples.length
      const next = avg > thresholdMs
      if (next !== janky) { janky = next; onChange?.(janky) }
      return janky
    },
    reset() { samples = []; if (janky) { janky = false; onChange?.(false) } }
  }
}
