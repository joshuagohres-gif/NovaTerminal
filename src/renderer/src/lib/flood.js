// Output flood protection. Two cooperating pieces, both pure enough to test:
//
// createBatcher — coalesces many small PTY chunks into one xterm write per
// animation frame, so a torrent of output costs one parse/refresh per frame
// instead of hundreds.
//
// createFloodGate — tracks bytes handed to xterm that it hasn't consumed yet
// (via term.write's callback). Above the high-water mark we pause the PTY;
// once xterm drains below the low-water mark we resume. Prevents `yes` /
// giant logs from ballooning memory or freezing the UI, while Ctrl+C stays
// instant because input never queues behind output.

export const HIGH_WATER = 1024 * 1024 // 1 MB pending → pause the pty
export const LOW_WATER = 128 * 1024 // drained below 128 KB → resume

export function createFloodGate({ highWater = HIGH_WATER, lowWater = LOW_WATER, onPause, onResume } = {}) {
  let pending = 0
  let paused = false
  return {
    get pending() { return pending },
    get paused() { return paused },
    // n bytes queued into xterm
    add(n) {
      pending += n
      if (!paused && pending > highWater) { paused = true; onPause?.() }
    },
    // n bytes consumed by xterm
    drain(n) {
      pending = Math.max(0, pending - n)
      if (paused && pending < lowWater) { paused = false; onResume?.() }
    },
    reset() {
      pending = 0
      if (paused) { paused = false; onResume?.() }
    }
  }
}

// Frame-coalescing buffer. push() chunks; schedule(flush) is called with a
// scheduler (requestAnimationFrame in the app, a stub in tests). take()
// returns and clears the joined buffer.
export function createBatcher(schedule) {
  let chunks = []
  let scheduled = false
  let flushFn = null
  const flush = () => {
    scheduled = false
    if (!flushFn || chunks.length === 0) return
    const data = chunks.join('')
    chunks = []
    flushFn(data)
  }
  return {
    onFlush(fn) { flushFn = fn },
    push(data) {
      chunks.push(data)
      if (!scheduled) { scheduled = true; schedule(flush) }
    },
    // Buffered size in chars (≈bytes for typical terminal output).
    get size() { return chunks.reduce((s, c) => s + c.length, 0) },
    // Cap the buffer (used while a pane is parked): keep only the newest bytes.
    trim(maxChars) {
      let total = this.size
      while (chunks.length > 1 && total > maxChars) total -= chunks.shift().length
    },
    clear() { chunks = [] }
  }
}
