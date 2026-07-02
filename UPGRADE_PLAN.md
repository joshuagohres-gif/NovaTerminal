# NovaTerminal Upgrade Plan

> **STATUS (2026-07-02): ALL SIX PHASES IMPLEMENTED** (commits ec72837 →
> e4b1f96, 80 unit tests green). Deviations from plan: notifications/duration
> already existed (extended with command name, threshold setting, click-to-
> focus); block "collapse" deferred to v2 as the plan allowed; history overlay
> binds Ctrl+Shift+R (not Ctrl+R, which stays the shell's reverse-search);
> ligature addon skipped; playlists = interval+shuffle (no time-of-day);
> quake has no slide animation (Linux GPU safety). Everything below is
> reference for what shipped + the user-verification checklists.

Phased implementation plan for the 17 terminal upgrades brainstormed 2026-07-02.
Ordered so each phase ships alone (build + tests green, user visually verifies),
early phases de-risk later ones, and the flagship features land on plumbing the
performance pass already proved. Conventions: match existing style, keep config
in `lib/` modules with unit tests, every toggle lives in `SettingsPanel.jsx`
and persists via `settings:get/set`, never do per-redraw work in shell prompts,
never create xterm decorations synchronously inside OSC handlers.

---

## Phase 1 — Performance pass (items 1, 2, 4, 5, 6)

The biggest wins per line of code; no new UI concepts. One commit per item.

**1.1 Pause background video when unseen** (`components/Background.jsx`)
- `useEffect` hooks on `document.visibilitychange` + window `blur`/`focus`
  (blur→pause is a setting, default on; hidden→pause unconditional).
- `video.pause()` / `video.play()` on the ref; also `preload="metadata"` on
  non-active layers if any.
- Verify: `htop` CPU of renderer process focused vs unfocused.

**1.2 Output flood protection** (`components/Terminal.jsx`, `main/index.js`)
- Renderer: buffer `pty:data` chunks into an array, flush once per
  `requestAnimationFrame` with a single `term.write(joined)`.
- Flow control: use xterm's write callback to count pending bytes; above a
  high-water mark (~1MB) send `pty:pause`, below low-water resume. Main:
  `proc.pause()` / `proc.resume()` (node-pty supports it) behind new IPC.
- New `lib/flood.js` with the watermark logic → unit tests.
- Verify: `yes`, `cat /dev/urandom | base64`, giant build log — UI stays
  responsive, Ctrl+C still interrupts instantly.

**1.3 Performance mode** (`lib/perfMode.js`, `SettingsPanel.jsx`, `App.jsx`)
- One derived boolean gating: video backgrounds → static `poster` frame
  (capture first frame or use image fallback), cursor trail off, power-mode
  sparks off, CRT/scanline animation off (CSS class), chime unaffected.
- Three-state setting: OFF / ON / AUTO. AUTO engages on
  `navigator.getBattery()` discharging, or when a rolling frame-time probe
  (rAF delta sampler in `lib/perfMode.js`, unit-testable) sees sustained jank
  (>3s of avg frame >40ms). Status-bar glyph when engaged.
- Verify: toggle each state; AUTO via battery mock.

**1.4 Scrollback + instance hygiene** (`Terminal.jsx`, `SettingsPanel.jsx`)
- `scrollback` setting (slider 500–50k, default 5000; xterm default is 1000)
  applied at `new Terminal()` and live via `term.options.scrollback`.
- Park hidden tabs: tabs invisible >10min get their xterm `dispose()`d after
  serializing the last N lines (`@xterm/addon-serialize`); on re-focus,
  recreate + restore serialized content. PTY stays alive throughout —
  only the view is parked. Registry work in `lib/termRegistry.js`.
- Verify: park/restore cycle preserves visible history; memory drop visible
  in Task Manager with 10 tabs.

**1.5 Startup: code-split + font preload** (`main.jsx`, `electron.vite.config.js`, `index.html`)
- `React.lazy(() => import('./codex/...'))` for CodexApp/OrgApp/DirectorApp so
  the game code leaves the terminal chunk (routes already branch in main.jsx;
  wrap in `<Suspense>` with a null fallback).
- `<link rel="preload" as="font">` for Share Tech Mono + Orbitron.
- Verify: chunk sizes in build output (terminal chunk should drop well below
  930KB); no font flash during boot sequence.

## Phase 2 — WebGL renderer (item 3)

Isolated because it's the one item with real regression risk on this machine
(GPU disabled on Linux, historical xterm rendering bugs).

- Add `@xterm/addon-webgl`. After `term.open()`, try
  `term.loadAddon(new WebglAddon())` in try/catch; listen for
  `webglcontextlost` → dispose addon, fall back to DOM renderer.
- Setting: renderer = AUTO / DOM (default AUTO; AUTO only attempts WebGL when
  `NOVA_FORCE_GPU` or non-Linux or GPU not disabled — expose a flag from main
  via preload since the renderer can't read the switches).
- Verify: on this machine expect DOM fallback (log line); ask user to test
  with `NOVA_FORCE_GPU=1`. Win/Mac verification deferred to CI builds/friends.

## Phase 3 — Command blocks + notifications (items 7, 8) — flagship

Builds on OSC 133 markers already parsed in Terminal.jsx for the status bar.

**3.1 Block model** (`lib/blocks.js` + tests)
- Track `{promptLine, cmdText, startTs, endTs, exitCode, startMarker}` per
  command using xterm's marker API (`term.registerMarker()` at OSC 133 A/C/D).
  Store per-terminal block list in the existing term registry entry.
- Rules learned the hard way: create markers via `requestAnimationFrame`
  deferral, never synchronously in the OSC handler.

**3.2 Block UI** (`Terminal.jsx` overlay + `components/BlockGutter.jsx`)
- Slim gutter column rendered as a positioned overlay (like the command-color
  overlay — never injects input): row glyph per block start, click → select
  block, hover → highlight extent.
- Actions on selected block: copy command, copy output (extract lines between
  markers via `term.buffer`), re-run (writes cmd to pty), collapse (xterm has
  no native fold — v1 "collapse" copies output + clears to a one-line summary
  via decoration; if that fights the renderer, defer collapse to v2).
- Ctrl+Up/Down jump between prompts (`term.scrollToLine(marker.line)`).
- Settings toggle: Command blocks ON/OFF (default on).

**3.3 Duration + notifications** (`StatusBar.jsx`, main notifications)
- Status bar: show last command duration (endTs−startTs) next to exit code.
- If duration > threshold (setting, default 15s) AND window unfocused at D
  marker: `new Notification()` from main via IPC ("`npm run build` finished —
  exit 0, 2m14s") + optional themed chime. Click focuses window+tab.
- Verify: `sleep 20` unfocused → notification; focused → none.

## Phase 4 — History + input power (items 9, 10, 13)

**4.1 Persistent history (Atuin-lite)** (`main/lib/history.js` + tests, IPC, `components/HistorySearch.jsx`)
- On each block end (Phase 3 gives cmd/cwd/exit/duration), append JSONL record
  to `userData/history.jsonl` via new `history:append` IPC. Main keeps an
  in-memory index, loads once, rotates file at ~50k entries (compact dupes).
- Ctrl+R overlay: fuzzy search (reuse palette's matcher), filters (`cwd:`,
  `exit:0`, `today`), Enter pastes into terminal, Ctrl+Enter runs.
- Upgrade ghost-text autosuggest to rank by frecency from the same index
  (renderer queries `history:suggest(prefix, cwd)`).
- Privacy: setting to disable logging; commands starting with space skipped.

**4.2 Broadcast input** (`App.jsx`, `Terminal.jsx`)
- Per-split-group toggle (palette + status-bar indicator, e.g. ⇶). When on,
  `term.onData` in the focused pane also calls `pty.input` for sibling panes.
  Indicator must be loud (red-tinted borders) — this is a footgun feature.

**4.3 Safety paste + clipboard history** (`Terminal.jsx`, `components/PasteConfirm.jsx`)
- Intercept paste: if text contains `\n` (or >500 chars), show modal preview
  with the payload, Enter=paste / Esc=cancel; "don't ask again" setting.
- Clipboard history: ring buffer (last 20 copies) in main; palette section
  "Clipboard: …" pastes selection. Never persist to disk.

## Phase 5 — Profiles + theming (items 11, 16, 17)

**5.1 Launch profiles** (`lib/profiles.js` + tests, `SettingsPanel.jsx`, palette)
- Profile = {name, shell/cmd, args, cwd, env, theme, background, perfMode?}.
  Stored in settings.json. "New tab with profile" via palette + tab-bar
  right-click. Default-profile setting replaces current shell defaults.
- The existing `window.nova.profiles` surface suggests scaffolding exists —
  audit and extend rather than duplicate.

**5.2 Theme editor + per-tab themes + playlists** (`lib/themes.js`, `SettingsPanel.jsx`)
- Custom themes: user themes persisted alongside built-ins; editor UI =
  color inputs for the ~8 CSS vars + live preview; export/import JSON.
- Per-tab theme override (profile-driven or tab context menu) — themes are
  already CSS vars, so scope them to the pane container instead of :root.
- Background playlists: ordered list + shuffle + interval, or time-of-day
  bands (day/dusk/night). Engine in `lib/playlist.js` + tests.

**5.3 Fonts: picker + ligatures + Nerd Font** (`SettingsPanel.jsx`, `Terminal.jsx`)
- Font-family picker (curated bundled list + free-text system font), size
  already exists. Bundle a Nerd Font Mono (check license, add CREDITS).
- Ligatures: try `@xterm/addon-ligatures` (needs font parsing — verify it
  works in renderer under electron-vite; if not, skip — low value at this
  aesthetic).

## Phase 6 — Window chrome (items 14, 15) — highest platform risk, last

**6.1 Quake mode** (`main/index.js`)
- `globalShortcut` (setting, default F12) toggles a dedicated top-docked
  frameless window (width=work area, height ~40%), slide animation via
  incremental `setBounds` (~150ms), hide on blur (setting). Reuses the normal
  renderer; separate session-snapshot slot.
- Linux caveat: global shortcuts and always-on-top vary by compositor —
  feature-detect and surface failures in settings text.

**6.2 Frameless + custom titlebar** (`main/index.js`, new `components/TitleBar.jsx`)
- `frame: false` + `-webkit-app-region: drag` titlebar containing the tab
  strip + window buttons. **Gate behind a setting, default OFF on Linux** —
  this machine hard-aborts on window drag with GPU on, and frameless drag
  paths are exactly where it bites. Ship for Win/Mac confidence first, let
  Linux users opt in.
- Requires: context-menu affordances that the OS titlebar provided, double-
  click maximize, drag regions that exclude buttons/tabs overflow.

---

## Cross-cutting

- **Testing**: every new `lib/*.js` gets vitest coverage (flood watermarks,
  frame-time probe, block state machine, history index/frecency, playlist
  scheduler, profile validation). GUI cannot be tested here — each phase ends
  with a user visual-verification checklist in the commit message.
- **Settings migrations**: `main/lib/settings.js` sanitizer must default every
  new key (existing pattern; keep its tests green).
- **Docs**: update `AGENT_HANDOFF.md` + `README.md` per phase.
- **Commits**: one feature per commit, user pushes (repo public — nothing
  secret in this work).

## Suggested order & sizing

| Phase | Contents | Rough size | Risk |
|---|---|---|---|
| 1 | video pause, flood control, perf mode, scrollback/parking, code-split | M | Low |
| 2 | WebGL renderer w/ fallback | S | Medium (GPU) |
| 3 | command blocks, duration, notifications | L | Medium (xterm decorations) |
| 4 | history search, broadcast, safety paste | M–L | Low |
| 5 | profiles, theme editor, playlists, fonts | M–L | Low |
| 6 | quake mode, frameless titlebar | M | High (Linux WM) |

Dependencies: 3.3 needs 3.1; 4.1 needs 3.1 (block records feed history);
everything else is independent. If sessions are short, Phase 1 items are
individually shippable in any order.
