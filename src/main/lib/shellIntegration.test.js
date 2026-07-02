import { describe, it, expect } from 'vitest'
import { detectShell, buildIntegration, BASH_RC, ZSH_RC } from './shellIntegration.js'

describe('detectShell', () => {
  it('detects bash and zsh from a path', () => {
    expect(detectShell('/bin/bash')).toBe('bash')
    expect(detectShell('/usr/bin/zsh')).toBe('zsh')
    expect(detectShell('/usr/local/bin/bash')).toBe('bash')
  })
  it('returns null for unsupported shells', () => {
    expect(detectShell('/usr/bin/fish')).toBeNull()
    expect(detectShell('/usr/bin/pwsh')).toBeNull()
    expect(detectShell('')).toBeNull()
    expect(detectShell(undefined)).toBeNull()
  })
})

describe('integration scripts emit the OSC markers', () => {
  it('bash rc sources user config and emits 133 A/C/D + osc7', () => {
    expect(BASH_RC).toMatch(/\.bashrc/)
    expect(BASH_RC).toContain('133;A')
    expect(BASH_RC).toContain('133;C')
    expect(BASH_RC).toContain('133;D')
    expect(BASH_RC).toContain(']7;file://')
    // must capture exit code before anything else clobbers $?
    expect(BASH_RC).toMatch(/local ec=\$\?/)
  })
  it('zsh rc re-points ZDOTDIR, sources user zshrc, installs hooks', () => {
    expect(ZSH_RC).toContain('__NOVA_USER_ZDOTDIR')
    expect(ZSH_RC).toContain('add-zsh-hook precmd')
    expect(ZSH_RC).toContain('add-zsh-hook preexec')
    expect(ZSH_RC).toContain('133;D')
  })
  it('both shells define the hidden `aries` command emitting OSC 1338', () => {
    expect(BASH_RC).toContain('aries()')
    expect(BASH_RC).toContain(']1338;')
    expect(ZSH_RC).toContain('aries()')
    expect(ZSH_RC).toContain(']1338;')
  })
})

describe('buildIntegration', () => {
  it('bash: uses --rcfile with a temp init file, no env changes', () => {
    const p = buildIntegration('/bin/bash', '/tmp/nova-x')
    expect(p.kind).toBe('bash')
    expect(p.args).toEqual(['--rcfile', '/tmp/nova-x/nova-bash-rc', '-i'])
    expect(p.files[0].path).toBe('/tmp/nova-x/nova-bash-rc')
    expect(p.files[0].content).toBe(BASH_RC)
    expect(p.env).toEqual({})
  })
  it('zsh: sets ZDOTDIR to the temp dir and preserves the user ZDOTDIR', () => {
    const p = buildIntegration('/usr/bin/zsh', '/tmp/nova-y', { ZDOTDIR: '/home/u/.zsh' })
    expect(p.env.ZDOTDIR).toBe('/tmp/nova-y')
    expect(p.env.__NOVA_USER_ZDOTDIR).toBe('/home/u/.zsh')
    expect(p.files[0].path).toBe('/tmp/nova-y/.zshrc')
  })
  it('zsh: omits __NOVA_USER_ZDOTDIR when the user had none', () => {
    const p = buildIntegration('/usr/bin/zsh', '/tmp/nova-z', {})
    expect(p.env.__NOVA_USER_ZDOTDIR).toBeUndefined()
  })
  it('returns null for unsupported shells', () => {
    expect(buildIntegration('/usr/bin/fish', '/tmp/x')).toBeNull()
  })
})
