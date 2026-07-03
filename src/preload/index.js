import { contextBridge, ipcRenderer } from 'electron'

// Safe, minimal API surface exposed to the renderer as window.nova
contextBridge.exposeInMainWorld('nova', {
  pty: {
    create: (id, opts) => ipcRenderer.invoke('pty:create', id, opts),
    input: (id, data) => ipcRenderer.send('pty:input', { id, data }),
    resize: (id, cols, rows) => ipcRenderer.send('pty:resize', { id, cols, rows }),
    kill: (id) => ipcRenderer.send('pty:kill', id),
    pause: (id) => ipcRenderer.send('pty:pause', id),
    resume: (id) => ipcRenderer.send('pty:resume', id),
    onData: (cb) => {
      const listener = (_e, payload) => cb(payload)
      ipcRenderer.on('pty:data', listener)
      return () => ipcRenderer.off('pty:data', listener)
    },
    onExit: (cb) => {
      const listener = (_e, payload) => cb(payload)
      ipcRenderer.on('pty:exit', listener)
      return () => ipcRenderer.off('pty:exit', listener)
    }
  },
  profiles: () => ipcRenderer.invoke('profiles:list'),
  flags: () => ipcRenderer.invoke('app:flags'),
  win: {
    minimize: () => ipcRenderer.send('win:minimize'),
    maximize: () => ipcRenderer.send('win:maximize'),
    close: () => ipcRenderer.send('win:close')
  },
  clipboard: {
    write: (text) => ipcRenderer.invoke('clipboard:write', text),
    read: () => ipcRenderer.invoke('clipboard:read'),
    history: () => ipcRenderer.invoke('clipboard:history')
  },
  history: {
    record: (entry) => ipcRenderer.send('history:record', entry),
    search: (query, limit) => ipcRenderer.invoke('history:search', query, limit),
    suggest: (prefix, cwd, limit) => ipcRenderer.invoke('history:suggest', prefix, cwd, limit)
  },
  git: { info: (dir) => ipcRenderer.invoke('git:info', dir) },
  sys: { stats: () => ipcRenderer.invoke('sys:stats') },
  codex: {
    open: (mode) => ipcRenderer.invoke('codex:open', mode),
    list: () => ipcRenderer.invoke('codex:list'),
    save: (list) => ipcRenderer.invoke('codex:save', list)
  },
  session: {
    get: () => ipcRenderer.invoke('session:get'),
    set: (data) => ipcRenderer.invoke('session:set', data)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    set: (patch) => ipcRenderer.invoke('settings:set', patch)
  },
  version: () => ipcRenderer.invoke('app:version'),
  update: {
    check: () => ipcRenderer.invoke('update:check'),
    install: () => ipcRenderer.invoke('update:install'),
    onReady: (cb) => {
      const listener = (_e, version) => cb(version)
      ipcRenderer.on('nova:update-ready', listener)
      return () => ipcRenderer.off('nova:update-ready', listener)
    }
  }
})
