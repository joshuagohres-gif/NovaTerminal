import { contextBridge, ipcRenderer } from 'electron'

// Safe, minimal API surface exposed to the renderer as window.nova
contextBridge.exposeInMainWorld('nova', {
  pty: {
    create: (id, opts) => ipcRenderer.invoke('pty:create', id, opts),
    input: (id, data) => ipcRenderer.send('pty:input', { id, data }),
    resize: (id, cols, rows) => ipcRenderer.send('pty:resize', { id, cols, rows }),
    kill: (id) => ipcRenderer.send('pty:kill', id),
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
