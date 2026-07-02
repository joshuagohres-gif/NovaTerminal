// Command-block tracker. Built on the OSC 133 semantic markers the shell
// integration already emits: A = prompt, C = command starts executing,
// D;exit = command finished. Each block is one command: the prompt row it was
// typed at, the command text, timing, and the exit code.
//
// Markers are xterm IMarker objects (their .line tracks buffer trimming and
// goes -1 when disposed); tests pass plain {line} stubs. The tracker itself is
// pure bookkeeping — marker CREATION stays in the caller, deferred via rAF,
// never inside the OSC parser callback (see the typing-bug note in Terminal.jsx).

export function createBlockTracker({ max = 300 } = {}) {
  let blocks = []
  let pendingPrompt = null // marker of the most recent prompt row
  let open = null // block currently executing

  const alive = (m) => m && m.line >= 0
  const prune = () => {
    blocks = blocks.filter((b) => alive(b.marker))
    if (blocks.length > max) blocks.splice(0, blocks.length - max)
  }

  return {
    // OSC 133;A — a fresh prompt was printed.
    onPrompt(marker) {
      pendingPrompt = marker
    },
    // OSC 133;C — a command began. cmd is the typed text (best effort).
    onCmdStart(marker, cmd, ts) {
      const m = alive(pendingPrompt) ? pendingPrompt : marker
      open = { marker: m, cmd: cmd || '', startTs: ts, endTs: null, exit: null, running: true }
      pendingPrompt = null
      blocks.push(open)
      prune()
    },
    // OSC 133;D;exit — the command finished.
    onCmdEnd(exit, ts) {
      if (!open) return
      open.exit = Number.isFinite(exit) ? exit : null
      open.endTs = ts
      open.running = false
      open = null
    },
    list() {
      prune()
      return blocks
    },
    // Line numbers of block starts, ascending — the navigation stops.
    lines() {
      prune()
      return blocks.map((b) => b.marker.line)
    },
    // Nearest block start strictly above/below a given line (for Ctrl+Up/Down).
    prevLine(fromLine) {
      const ls = this.lines().filter((l) => l < fromLine)
      return ls.length ? ls[ls.length - 1] : null
    },
    nextLine(fromLine) {
      const ls = this.lines().filter((l) => l > fromLine)
      return ls.length ? ls[0] : null
    },
    // The block whose extent covers a given line (from its start to the next
    // block's start, or the end of the buffer).
    at(line) {
      const bs = this.list()
      for (let i = bs.length - 1; i >= 0; i--) {
        if (bs[i].marker.line <= line) {
          const end = i + 1 < bs.length ? bs[i + 1].marker.line - 1 : Infinity
          return { block: bs[i], startLine: bs[i].marker.line, endLine: end }
        }
      }
      return null
    }
  }
}
