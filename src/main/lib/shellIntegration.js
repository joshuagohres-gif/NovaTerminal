import { join } from 'path'

// Session-only shell integration. We DO NOT edit the user's rc files. Instead we
// spawn the shell pointed at a temp init file that (1) sources the user's real
// config first, then (2) installs hooks that emit standard OSC escape sequences
// the renderer parses:
//   OSC 133 ; A    prompt start
//   OSC 133 ; B    prompt end (command input begins)
//   OSC 133 ; C    command execution begins
//   OSC 133 ; D;<n> command finished with exit code n
//   OSC 7  ; file://host/path   current working directory
// These power the exit-code gutter, per-command timing, run-state (reactive bg /
// finished-notification), and cwd-aware new tabs + status bar.
//
// Escape sequences are written as octal (\033, \007) so the shell's printf emits
// the real bytes; JS backslashes are doubled so the file gets a single one.

export function detectShell(shellPath) {
  const base = (shellPath || '').split('/').pop().toLowerCase()
  if (base.includes('zsh')) return 'zsh'
  if (base.includes('bash')) return 'bash'
  return null // unsupported (fish/pwsh/cmd/…) → caller falls back to a plain spawn
}

export const BASH_RC = [
  '# NovaTerminal shell integration (session-only — your shell config is sourced below).',
  'if [ -f /etc/profile ]; then . /etc/profile; fi',
  'if [ -f ~/.bash_profile ]; then . ~/.bash_profile; elif [ -f ~/.bash_login ]; then . ~/.bash_login; elif [ -f ~/.profile ]; then . ~/.profile; fi',
  'if [ -f ~/.bashrc ]; then . ~/.bashrc; fi',
  '__nova_osc7() { printf "\\033]7;file://%s%s\\033\\\\" "${HOSTNAME:-}" "$PWD"; }',
  '__nova_preexec_done=""',
  '__nova_preexec() {',
  '  [ -n "$COMP_LINE" ] && return',
  '  case "$BASH_COMMAND" in __nova_precmd*|"$PROMPT_COMMAND") return;; esac',
  '  [ -n "$__nova_preexec_done" ] && return',
  '  __nova_preexec_done=1',
  '  printf "\\033]133;C\\007"',
  '}',
  '__nova_precmd() {',
  '  local ec=$?',
  '  printf "\\033]133;D;%s\\007" "$ec"',
  '  __nova_osc7',
  '  __nova_preexec_done=""',
  '  printf "\\033]133;A\\007"',
  '}',
  'trap "__nova_preexec" DEBUG',
  'case "$PROMPT_COMMAND" in *__nova_precmd*) :;; *) PROMPT_COMMAND="__nova_precmd${PROMPT_COMMAND:+;$PROMPT_COMMAND}";; esac',
  '# Hidden game hook: `aries system start` opens the ARIES D&D window.',
  'aries() {',
  '  if [ "$1" = system ] && [ "$2" = start ]; then printf "\\033]1338;start\\007"; echo "ARIES SYSTEM :: establishing secure link…";',
  '  elif [ "$1" = system ] && [ "$2" = admin ]; then printf "\\033]1338;admin\\007"; echo "ARIES SYSTEM :: administrator link…";',
  '  elif [ "$1" = system ] && [ "$2" = direct ]; then printf "\\033]1338;direct\\007"; echo "ARIES SYSTEM :: director uplink…";',
  '  else echo "aries: unknown command (try: aries system start)"; fi',
  '}',
  '# Organization terminals — each needs its org PIN to log in.',
  'civnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:citizen\\007"; echo "CIVNET :: linking…"; else echo "usage: civnet connect"; fi; }',
  'fleetnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:marines\\007"; echo "FLEETNET :: linking…"; elif [ "$1" = command ]; then printf "\\033]1338;orgcmd:marines\\007"; echo "FLEETNET COMMAND :: authenticating…"; else echo "usage: fleetnet connect | fleetnet command"; fi; }',
  'blackfile() { if [ "$1" = connect ]; then printf "\\033]1338;org:secret_police\\007"; echo "BLACKFILE :: linking…"; else echo "usage: blackfile connect"; fi; }',
  'warpnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:spacers\\007"; echo "WARPNET :: linking…"; else echo "usage: warpnet connect"; fi; }',
  'darknet() { if [ "$1" = connect ]; then printf "\\033]1338;org:criminal\\007"; echo "DARKNET :: linking…"; else echo "usage: darknet connect"; fi; }',
  'openchannel() { if [ "$1" = connect ]; then printf "\\033]1338;org:unaffiliated\\007"; echo "OPEN CHANNEL :: linking…"; else echo "usage: openchannel connect"; fi; }',
  ''
].join('\n')

export const ZSH_RC = [
  '# NovaTerminal zsh integration (session-only).',
  'ZDOTDIR="${__NOVA_USER_ZDOTDIR:-$HOME}"',
  'if [ -f "$ZDOTDIR/.zshrc" ]; then source "$ZDOTDIR/.zshrc"; fi',
  'autoload -Uz add-zsh-hook 2>/dev/null',
  '__nova_osc7() { printf "\\033]7;file://%s%s\\033\\\\" "${HOST}" "$PWD"; }',
  '__nova_precmd() { local ec=$?; printf "\\033]133;D;%s\\007" "$ec"; __nova_osc7; printf "\\033]133;A\\007"; }',
  '__nova_preexec() { printf "\\033]133;C\\007"; }',
  'add-zsh-hook precmd __nova_precmd 2>/dev/null',
  'add-zsh-hook preexec __nova_preexec 2>/dev/null',
  '# Hidden game hook: `aries system start` opens the ARIES D&D window.',
  'aries() {',
  '  if [ "$1" = system ] && [ "$2" = start ]; then printf "\\033]1338;start\\007"; echo "ARIES SYSTEM :: establishing secure link…";',
  '  elif [ "$1" = system ] && [ "$2" = admin ]; then printf "\\033]1338;admin\\007"; echo "ARIES SYSTEM :: administrator link…";',
  '  elif [ "$1" = system ] && [ "$2" = direct ]; then printf "\\033]1338;direct\\007"; echo "ARIES SYSTEM :: director uplink…";',
  '  else echo "aries: unknown command (try: aries system start)"; fi',
  '}',
  '# Organization terminals — each needs its org PIN to log in.',
  'civnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:citizen\\007"; echo "CIVNET :: linking…"; else echo "usage: civnet connect"; fi; }',
  'fleetnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:marines\\007"; echo "FLEETNET :: linking…"; elif [ "$1" = command ]; then printf "\\033]1338;orgcmd:marines\\007"; echo "FLEETNET COMMAND :: authenticating…"; else echo "usage: fleetnet connect | fleetnet command"; fi; }',
  'blackfile() { if [ "$1" = connect ]; then printf "\\033]1338;org:secret_police\\007"; echo "BLACKFILE :: linking…"; else echo "usage: blackfile connect"; fi; }',
  'warpnet() { if [ "$1" = connect ]; then printf "\\033]1338;org:spacers\\007"; echo "WARPNET :: linking…"; else echo "usage: warpnet connect"; fi; }',
  'darknet() { if [ "$1" = connect ]; then printf "\\033]1338;org:criminal\\007"; echo "DARKNET :: linking…"; else echo "usage: darknet connect"; fi; }',
  'openchannel() { if [ "$1" = connect ]; then printf "\\033]1338;org:unaffiliated\\007"; echo "OPEN CHANNEL :: linking…"; else echo "usage: openchannel connect"; fi; }',
  ''
].join('\n')

// Given the shell path and a writable temp dir, return the spawn overrides +
// the files to write. Returns null for unsupported shells.
export function buildIntegration(shellPath, tmpDir, baseEnv = {}) {
  const kind = detectShell(shellPath)
  if (!kind) return null

  if (kind === 'bash') {
    const rc = join(tmpDir, 'nova-bash-rc')
    return {
      kind,
      files: [{ path: rc, content: BASH_RC }],
      file: shellPath,
      args: ['--rcfile', rc, '-i'],
      env: {}
    }
  }

  // zsh: point ZDOTDIR at our temp dir; the temp .zshrc re-points ZDOTDIR to the
  // user's real one and sources their config before installing hooks.
  const env = { ZDOTDIR: tmpDir }
  if (baseEnv.ZDOTDIR) env.__NOVA_USER_ZDOTDIR = baseEnv.ZDOTDIR
  return {
    kind,
    files: [{ path: join(tmpDir, '.zshrc'), content: ZSH_RC }],
    file: shellPath,
    args: ['-i'],
    env
  }
}
