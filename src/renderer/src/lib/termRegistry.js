// Maps a pane id -> its xterm SearchAddon, so the app-level search bar can drive
// find-next / find-previous on whichever pane is active. Terminal panes register
// themselves on mount and remove themselves on unmount.
export const searchAddons = new Map()
