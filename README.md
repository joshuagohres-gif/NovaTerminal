# NovaTerminal

A custom, cosmic-themed terminal built on Electron — a real terminal with
**~96 space-image backgrounds**, a **100-clip NASA/ESA video playlist**, **tabs**,
**split panes**, a cyberpunk theme, and CRT / cursor-trail effects. Claude Code
also runs as first-class tabs (full interactive TUI, per-account) if you use it.

## Download
Grab the installer for your OS from the [**Releases**](../../releases) page:
- **Windows** — `NovaTerminal-<version>-win-x64.exe`
- **macOS** — `NovaTerminal-<version>-mac-*.dmg`
- **Linux** — `NovaTerminal-<version>-linux-x86_64.AppImage` (`chmod +x` then run)

The app is **not code-signed** (no paid Apple/Windows certs), so the OS will warn
on first launch — this is expected for a hobby app:
- **macOS:** right-click the app → **Open** → **Open** (or `xattr -cr /Applications/NovaTerminal.app`).
- **Windows:** SmartScreen → **More info** → **Run anyway**.
- **Linux:** if the AppImage won't launch, run it from a terminal to see errors;
  on some setups you may need `--no-sandbox` (already applied automatically).

## Architecture
```
Electron (electron-vite)
├── main      src/main/index.js      Window, node-pty terminals (shell OR claude+account), IPC
├── preload   src/preload/index.js   contextBridge → window.nova
└── renderer  src/renderer/          React UI (Vite)
              ├── App.jsx                  layout, tabs, effect controls
              ├── components/Terminal.jsx  xterm.js ↔ PTY + cursor-trail canvas
              ├── components/Background.jsx image/GIF/video background layer
              ├── public/backgrounds/      bundled space imagery
              └── styles.css               cosmic theme + CRT overlay
```
- **Terminals:** `node-pty` per tab. A tab is either a shell or `claude` running
  under a chosen account's `CLAUDE_CONFIG_DIR` (reuses the FX Terminal profiles).
- **Backgrounds:** a full-window layer behind transparent terminals — images,
  GIFs, and real video, no compositor hacks (the win of owning the frontend).
- **Effects:** a canvas cursor-trail synced to the xterm caret, and a toggleable
  CSS CRT/scanline overlay.

## Prerequisites
- Node 18+, npm, the `claude` CLI on PATH
- Build tools for `node-pty` (`python3`, `make`, a C/C++ compiler)
- Linux: launches with `--no-sandbox` (Ubuntu 24.04 restricts the userns sandbox)

## Install & run
```bash
cd ~/Desktop/NovaTerminal
npm install        # also rebuilds node-pty for Electron (postinstall)
npm run dev        # launch with hot reload  (or click the NovaTerminal icon)
```
`npm run rebuild` if node-pty ever reports an ABI mismatch.

## Using it
- **Tabs:** `+` opens a menu — *New shell*, or *Claude · Personal* / *Claude · Work*
  (each is a full interactive Claude Code session on that account). Typing `exit`
  closes a tab.
- **Split panes:** the `⬌` / `⬍` buttons split the active tab left/right or
  top/bottom into multiple terminals; click a pane to focus it, hover for its
  close `×`. Closing the last pane respawns a fresh shell.
- **Top-bar controls:**
  - **✦ <name>** — cycle to the next background
  - **Video** — switch to the space-video playlist (orbit, Moon, rocket, timelapse)
  - **Auto** — auto-cycle backgrounds every 12 s
  - **CRT** — scanline / vignette / flicker overlay
  - **Trail** — cursor particle trail
- **Backgrounds & videos:** drop any image/gif into
  `src/renderer/src/assets/backgrounds/` or any `.mp4/.webm` into
  `src/renderer/src/assets/videos/` — they're auto-discovered via Vite
  `import.meta.glob` (no manual list), and bundled correctly for dev **and**
  prod. The full FXTerm space library (~96 images) ships by default, plus a
  **100-clip video playlist** of NASA/ESA public-domain + free-use Wikimedia
  Commons footage spanning launches (Saturn V → Shuttle → Soyuz → Atlas/Delta/
  Falcon/Angara → Artemis), Apollo moonwalk, ISS orbit/cupola/EVA/flyovers,
  docking & reentry, the planets & many moons, the Sun (flares, prominences,
  transits), eclipses, dozens of auroras & Milky-Way/comet/meteor timelapses,
  deep-space nebulae & galaxies (Hubble/JWST), Earth features from orbit, and
  comets/asteroids/dwarf-planets (67P, Bennu, Ryugu, Pluto, Ceres). Per-file
  credits + licenses in `assets/videos/CREDITS.txt`.

## Fonts
Self-hosted (bundled woff2, no network / CSP-safe): **Orbitron** for the brand,
**Share Tech Mono** for the terminal + UI — a futuristic/cyberpunk pairing.

## Accounts
Reuses `~/.claude-personal` and `~/.claude-business` (same as the FX Terminal
launchers). Each must be logged in once (`/login`); after that, "Claude · …" tabs
open straight into that account.

## Testing
```bash
npm test        # unit/logic (Vitest) — spawn-arg safety, tab lifecycle
npm run test:e2e   # builds, then Playwright drives the real Electron app
```
- **Unit (`src/**/*.test.js`):** injection/fallback fail-tests for the PTY spawn
  builder, and the tab-state reducer (incl. the "last tab never zombies" case).
- **E2E (`e2e/app.spec.js`):** launches the built app via Playwright's `_electron`
  API and exercises branding, tab open/close, the Claude-account menu, CRT/Trail
  toggles, background cycling, and terminal input. No browser download needed.
  Requires a display (won't run headless without Xvfb).

## Keyboard shortcuts
- **Ctrl + Shift + P** — command palette (fuzzy-run any action: new tab, split,
  toggle effects, switch background/theme, search, open settings)
- **Ctrl + Shift + F** — search the scrollback (Enter / Shift+Enter = next / prev)
- **Ctrl + `+` / `−` / `0`** — font size up / down / reset
- **Esc** — close the settings panel / palette / search
- **Double-click a tab** to rename it; **drag** tabs to reorder; **drag a split
  divider** to resize panes.

## Daily-driver features
- **Session restore** — your tabs, splits, and each pane's working directory come
  back on next launch.
- **Shell integration** (bash/zsh, session-only — never edits your rc) powers a
  **status bar** (cwd · git branch/dirty · clock · theme · last exit code + time),
  an **exit-code gutter** (green/red bar per prompt), **cwd-aware new tabs/splits**,
  a **reactive background** that dims while a command runs, and **finished-command
  alerts** (notification + soft chime when a long command ends while unfocused).
- **Copy-on-select + right-click paste**, clickable URLs.

## Settings (⚙ in the top bar)
All preferences persist across launches (`settings.json` in the OS userData dir):
- **Theme** — Golden Nova, Matrix Green, Synthwave, Ice Blue (recolors the whole
  UI, terminal, and particle effects)
- **Display** — background opacity, font size
- **Effects** — CRT, cursor trail, power mode, boot animation, reduce motion,
  auto-cycle, shell integration, finished-command alerts
- **Audio** — ambient hum + a sci-fi music playlist (both off by default), volume
- **About** — version + a "Check for updates" button

Respects `prefers-reduced-motion` (OS-level) automatically; "Reduce motion" also
forces it on.

## Auto-update
Packaged builds auto-update from GitHub Releases (electron-updater): new versions
download in the background and install on quit, with an in-app "restart to
update" toast. Works on **Windows (NSIS)** and **Linux (AppImage)**; unsigned
**macOS** builds can't self-update (re-download the `.dmg` from Releases).

## Roadmap
- [x] Terminal tabs (shell + per-account Claude)
- [x] Image / GIF / video backgrounds + slideshow (full FXTerm library + space videos)
- [x] Cursor-trail effect + CRT / scanline overlay
- [x] Theme switcher (4 presets) + cyberpunk fonts (Orbitron / Share Tech Mono)
- [x] Split panes (per-tab, left/right + top/bottom)
- [x] Power-mode typing particles (subtle keystroke sparks)
- [x] Cosmic boot sequence
- [x] Settings panel with persisted prefs
- [x] Command palette (Ctrl+Shift+P)
- [x] Clickable URLs + font zoom + background opacity
- [x] Ambient hum + sci-fi music playlist
- [x] Packaging (Win/Mac/Linux) + auto-update
- [x] Session restore (tabs/splits/cwd) + scrollback search + copy-on-select
- [x] Tab rename/reorder + split drag-to-resize + cwd-aware new tabs
- [x] Shell integration (status bar, exit gutter, reactive dim, finished alerts)
- [x] Reduced-motion support + first-run welcome
- [ ] WebGL post-FX (bloom, chromatic aberration) via vfx-js
- [ ] Frameless custom titlebar + quake/drop-down mode
- [ ] Smart shell profiles (auto-detect PowerShell/WSL/zsh)
