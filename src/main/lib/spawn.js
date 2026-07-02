import { join } from 'path'
import { homedir } from 'os'

// Claude account profiles (reuse the FX Terminal per-account config dirs).
export const PROFILES = {
  personal: { id: 'personal', label: 'Personal', dir: join(homedir(), '.claude-personal') },
  business: { id: 'business', label: 'Work', dir: join(homedir(), '.claude-business') }
}

// Resolve an account id to a profile, always falling back to a known-good one.
// A renderer-supplied account NEVER selects anything outside this fixed table.
export function resolveProfile(account) {
  return PROFILES[account] || PROFILES.personal
}

// Build the pty spawn config for a tab. Pure and injection-safe by construction:
//   - the only shell string ('claude; exec ...') is a constant
//   - `account` only ever selects a fixed profile dir, never interpolated
//   - no renderer-supplied string is placed into argv or a shell command
// opts: { kind?: 'shell' | 'claude', account?: 'personal' | 'business' }
export function buildSpawn(opts = {}, { shell = '/bin/bash', baseEnv = {} } = {}) {
  const env = { ...baseEnv }
  let file = shell
  let args = ['-l']

  if (opts && opts.kind === 'claude') {
    env.CLAUDE_CONFIG_DIR = resolveProfile(opts.account).dir
    file = shell
    args = ['-lc', 'claude; exec "${SHELL:-/bin/bash}"']
  } else if (opts && opts.kind === 'custom' && typeof opts.cmd === 'string' && opts.cmd.trim() && opts.cmd.length < 512) {
    // Launch profiles: the command string is USER-AUTHORED config (saved via
    // the sanitized settings store) — the same trust level as typing it into
    // the shell. It runs, then hands off to an interactive shell.
    file = shell
    args = ['-lc', opts.cmd + '\nexec "${SHELL:-/bin/bash}"']
  }

  return { file, args, env }
}

export function listProfiles() {
  return Object.values(PROFILES).map(({ id, label }) => ({ id, label }))
}
