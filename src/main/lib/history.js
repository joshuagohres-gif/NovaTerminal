import { readFileSync, appendFileSync, writeFileSync, mkdirSync, renameSync } from 'fs'
import { join } from 'path'

// Persistent command history ("Atuin-lite"). One JSONL line per executed
// command: {cmd, cwd, exit, durationMs, ts}. Lives in userData; loaded once
// into memory, appended on every command, rotated when it grows too large.
// The scoring/filter functions are pure and unit-tested.

const MAX_LINES = 50000
const KEEP_LINES = 25000
const DAY = 24 * 60 * 60 * 1000

export const historyPath = (dir) => join(dir, 'history.jsonl')

// --- pure helpers ---

export function parseLines(raw) {
  const out = []
  for (const line of String(raw || '').split('\n')) {
    if (!line.trim()) continue
    try {
      const e = JSON.parse(line)
      if (e && typeof e.cmd === 'string' && e.cmd) out.push(e)
    } catch { /* skip corrupt line */ }
  }
  return out
}

export function validEntry(e) {
  return !!e && typeof e === 'object' &&
    typeof e.cmd === 'string' && e.cmd.trim().length > 0 && e.cmd.length < 4096 &&
    !e.cmd.startsWith(' ') // leading space = "don't log me" (shell convention)
}

// Search: space-separated terms must all appear in cmd (case-insensitive).
// Special terms: cwd:<substr> filters directory, exit:<n> filters exit code.
// Returns newest-first, deduped by command text.
export function filterSearch(entries, query, limit = 50) {
  const terms = String(query || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const textTerms = []
  let cwdTerm = null
  let exitTerm = null
  for (const t of terms) {
    if (t.startsWith('cwd:')) cwdTerm = t.slice(4)
    else if (t.startsWith('exit:')) exitTerm = Number(t.slice(5))
    else textTerms.push(t)
  }
  const seen = new Set()
  const out = []
  for (let i = entries.length - 1; i >= 0 && out.length < limit; i--) {
    const e = entries[i]
    const cmd = e.cmd.toLowerCase()
    if (textTerms.some((t) => !cmd.includes(t))) continue
    if (cwdTerm && !(e.cwd || '').toLowerCase().includes(cwdTerm)) continue
    if (exitTerm != null && Number.isFinite(exitTerm) && e.exit !== exitTerm) continue
    if (seen.has(e.cmd)) continue
    seen.add(e.cmd)
    out.push(e)
  }
  return out
}

// Frecency suggestions: commands starting with `prefix`, scored by recency-
// decayed use count with a bonus for matching the current directory.
export function scoreSuggest(entries, prefix, cwd, now = Date.now(), limit = 20) {
  const scores = new Map()
  for (const e of entries) {
    if (prefix && !e.cmd.startsWith(prefix)) continue
    if (e.cmd === prefix) continue
    const ageDays = Math.max(0, (now - (e.ts || 0)) / DAY)
    let s = 1 / (1 + ageDays)
    if (cwd && e.cwd === cwd) s *= 1.5
    scores.set(e.cmd, (scores.get(e.cmd) || 0) + s)
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([cmd]) => cmd)
}

// --- store (filesystem-backed) ---

export function createHistoryStore(dir) {
  let entries = []
  let lines = 0
  try {
    const raw = readFileSync(historyPath(dir), 'utf8')
    entries = parseLines(raw)
    lines = entries.length
  } catch { /* first run */ }

  const rotate = () => {
    entries = entries.slice(-KEEP_LINES)
    lines = entries.length
    try {
      const tmp = historyPath(dir) + '.tmp'
      writeFileSync(tmp, entries.map((e) => JSON.stringify(e)).join('\n') + '\n')
      renameSync(tmp, historyPath(dir))
    } catch { /* best effort */ }
  }

  return {
    record(e) {
      if (!validEntry(e)) return false
      const entry = {
        cmd: e.cmd.trim().slice(0, 4096),
        cwd: typeof e.cwd === 'string' ? e.cwd.slice(0, 512) : '',
        exit: Number.isFinite(e.exit) ? e.exit : null,
        durationMs: Number.isFinite(e.durationMs) ? e.durationMs : null,
        ts: Number.isFinite(e.ts) ? e.ts : Date.now()
      }
      entries.push(entry)
      lines++
      try {
        mkdirSync(dir, { recursive: true })
        appendFileSync(historyPath(dir), JSON.stringify(entry) + '\n')
      } catch { /* best effort */ }
      if (lines > MAX_LINES) rotate()
      return true
    },
    search(query, limit) { return filterSearch(entries, query, limit) },
    suggest(prefix, cwd, limit) { return scoreSuggest(entries, prefix, cwd, Date.now(), limit) },
    size() { return entries.length }
  }
}
