// Pure tab-state helpers (unit-tested in src/renderer/src/lib/tabs.test.js).

export function createTab(id, kind = 'shell', account, profiles = []) {
  const title =
    kind === 'claude'
      ? 'claude · ' + (profiles.find((p) => p.id === account)?.label || account)
      : 'shell'
  return { id, title, kind, account }
}

// Remove a tab. NEVER leaves zero tabs: removing the last one returns a fresh
// shell tab in its place (so a new PTY gets spawned, avoiding a dead "zombie"
// terminal). `freshId` is the id for that replacement tab.
export function removeTabState(tabs, activeId, id, freshId) {
  const remaining = tabs.filter((t) => t.id !== id)
  if (remaining.length === 0) {
    const fresh = createTab(freshId, 'shell')
    return { tabs: [fresh], activeId: fresh.id, replaced: true }
  }
  const nextActive = activeId === id ? remaining[remaining.length - 1].id : activeId
  return { tabs: remaining, activeId: nextActive, replaced: false }
}
