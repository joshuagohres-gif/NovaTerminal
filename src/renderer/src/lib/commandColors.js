// Color the leading command token by category as you type. Extend freely —
// add a command to a list (or a new color group) and it lights up.
const MAP = {}
const add = (color, cmds) => cmds.forEach((c) => { MAP[c] = color })

add('#ff4d4d', ['aries'])                                              // the game
add('#f5a623', ['git', 'gh'])                                          // version control
add('#57ff8f', ['npm', 'npx', 'pnpm', 'yarn', 'node', 'bun', 'deno']) // JS toolchain
add('#5aa9ff', ['docker', 'kubectl', 'podman', 'k9s'])                // containers/infra
add('#b98bff', ['python', 'python3', 'pip', 'pip3', 'cargo', 'rustc', 'go', 'make', 'cmake']) // build/langs
add('#ff6b6b', ['sudo', 'rm', 'kill', 'killall', 'chmod', 'chown', 'dd', 'mkfs', 'shutdown', 'reboot']) // destructive/privileged
add('#7fd0c0', ['cd', 'ls', 'pwd', 'mkdir', 'cp', 'mv', 'cat', 'echo', 'touch', 'find', 'grep', 'which', 'clear', 'export', 'less', 'tail', 'head', 'man']) // nav/builtins

export const COMMAND_COLOR_MAP = MAP

export function commandColor(word) {
  if (!word) return null
  return MAP[word] || null
}
