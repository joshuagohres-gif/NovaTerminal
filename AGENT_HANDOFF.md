# NovaTerminal — Agent Handoff

A working guide for another AI agent (or developer) picking up this project. Read
this first, then `README.md` (user-facing) and `ARIES_SETUP.md` (Firebase).

---

## 1. What this is

**NovaTerminal** is a custom, cosmic-themed **Electron terminal emulator** — a real
terminal (xterm.js + node-pty) with space-image/video backgrounds, effects (CRT,
cursor trail, subtle power-mode particles), themes, tabs, split panes, a settings
panel, autocomplete, a status bar, and auto-update. Claude Code runs as first-class
tabs.

Bolted onto it is a hidden **"ARIES" D&D subsystem** — a separate secret window (and
per-faction "org terminal" windows) for the user's homebrew tabletop campaign,
launched by shell commands typed into the terminal. This is where most recent work
has happened.

- **Location:** `~/Desktop/NovaTerminal`
- **Platform:** built/tested on Ubuntu 24.04 (X11, hybrid Intel/NVIDIA GPU). Targets Win/Mac/Linux.
- **Git:** local repo; remote `origin` = `github.com/joshuagohres-gif/NovaTerminal` (the user's **personal** account). **Do NOT push** — the user pushes themselves. Never use their work account.
- Latest commit at handoff: `06b7ed6`. Everything is committed locally and **unpushed**.

---

## 2. Run / build / test

```bash
cd ~/Desktop/NovaTerminal
npm install          # postinstall runs electron-rebuild for node-pty
npm run dev          # dev with HMR (launches electron --no-sandbox)
npm run build        # electron-vite build → out/  (fast; ALWAYS run to verify a change compiles)
npm test             # vitest run — 42 unit tests, 6 files
npm run dist:linux   # package AppImage (also dist:win / dist:mac; Mac must build on macOS)
```

- **Node 18.19**, pinned Vite 5 / electron-vite 2 / electron 31.
- The user's launcher `~/.local/bin/novaterminal` does `npm run build && electron . --no-sandbox` (prod build, stable — see gotchas).
- **`npm run build` is the primary verification** every time you change code. Then `npm test` if you touched a `lib/`.

---

## 3. Architecture

Electron, three processes, built by electron-vite into `out/`:

```
src/main/index.js         Main: BrowserWindows, node-pty terminals, IPC, CSP, auto-update, game windows
src/preload/index.js      contextBridge → window.nova (the ONLY renderer→main surface)
src/renderer/src/         React app (Vite)
  main.jsx                Route by location.hash → terminal App | Codex | Org terminal
  App.jsx                 The terminal UI (tabs, splits, effects, settings, status bar)
  components/             Terminal, Background, AudioLayer, SettingsPanel, CommandPalette, SearchBar, StatusBar, BootSequence, WelcomeModal, ErrorBoundary
  lib/                    themes, tabs, commandColors, chime, termRegistry (+ *.test.js)
  codex/                  the ARIES D&D subsystem (see §6)
  assets/                 ~96 background images, ~100 videos, fonts, audio (all free-use; CREDITS.txt per dir)
  styles.css              terminal theme
```

**Renderer routing (`main.jsx`)** — one bundle, several apps by URL hash:
- `#codex` → `CodexApp` (ARIES traveler mode)
- `#codex-admin` → `CodexApp` (admin mode)
- `#org-<faction>` → `OrgApp` (org terminal, org-PIN gated)
- `#orgcmd-<faction>` → `OrgApp` command mode (admin-PIN gated; only FLEETNET wires this)
- anything else → `App` (the terminal)

**`window.nova` (preload) surface:** `pty.*` (create/input/resize/kill/onData/onExit), `profiles`, `clipboard`, `session`, `settings`, `version`, `update`, `git.info`, `codex.{open,list,save}`.

---

## 4. The terminal app (non-ARIES)

- **Terminal.jsx** — xterm.js per pane + node-pty via IPC. Also hosts: cursor-trail canvas, power-mode sparks, **command-color overlay**, **history ghost-text autosuggest**, OSC handlers (see below). All overlays are separate DOM/canvas layers that **never inject input**.
- **Effects/settings** persist to `settings.json` in userData via `settings:get/set`. App loads on mount, debounce-saves on change. Every toggle lives in `SettingsPanel.jsx`.
- **Themes** (`lib/themes.js`): golden/matrix/synthwave/ice; applied as CSS vars incl. `--accent-rgb`.
- **Status bar** (`StatusBar.jsx`): cwd · git branch/dirty (`git:info` IPC) · clock · theme · last exit code — fed by shell-integration OSC markers.
- **Shortcuts:** Ctrl+Shift+P palette, Ctrl+Shift+F search, Ctrl +/−/0 font zoom.
- **Packaging/auto-update:** electron-builder + electron-updater → GitHub Releases; `.github/workflows/release.yml` matrix builds on tag `v*`. `build.publish.owner` = `joshuagohres-gif`.

---

## 5. Shell integration (IMPORTANT — caused two bugs)

`src/main/lib/shellIntegration.js` injects **session-only** hooks into spawned bash/zsh
(via a temp `--rcfile` / `ZDOTDIR`, sourcing the user's real rc first — **never edits
their rc**). It emits OSC markers the renderer consumes: OSC 133 (prompt A / command C
/ exit D) and OSC 7 (cwd). Also defines the **game commands** (`aries`, `civnet`, etc.).

Terminal.jsx registers OSC handlers for 133, 7, and **1338** (the game-launch payload).

**Gotchas learned the hard way (do not repeat):**
1. **Never put per-redraw work in the shell prompt.** An OSC 133;B marker in zsh `PS1`
   ran a subshell every keystroke and made typed text invisible. We removed it. Keep
   markers in `PROMPT_COMMAND`/`precmd`/`DEBUG`, not `PS1`.
2. **Never create xterm decorations inside an OSC parser callback.** Doing so corrupted
   xterm's render pipeline so echoed input stopped painting (the "can't see typed text"
   bug). The exit-code gutter was removed for this reason; exit info lives in the status
   bar. If re-added, defer via `requestAnimationFrame`, never synchronously in the handler.
3. The user already has **WezTerm shell integration** in their `~/.bashrc`, so OSC 133/7
   markers flow even with our injection off. Our injection is redundant-but-harmless for
   them; it's a fallback for others. Toggle: Settings → Shell integration.

---

## 6. The ARIES D&D subsystem (`src/renderer/src/codex/`)

A secret in-game "interstellar travel authority" for the user's campaign. **All lore &
config is data-driven in `lore.js` and `pins.js`** — edit those, not the components.

### Launch (shell commands, via shell integration)
| Command | Opens | Gate |
|---|---|---|
| `aries system start` | ARIES Codex (traveler) | a traveler PIN |
| `aries system admin` | ARIES Codex (admin) | admin PIN |
| `civnet connect` | CIVNET org terminal | CIVNET org PIN |
| `fleetnet connect` | FLEETNET | FLEETNET org PIN |
| `fleetnet command` | FLEETNET **command console** | admin PIN |
| `blackfile connect` | BLACKFILE | BLACKFILE org PIN |
| `warpnet connect` | WARPNET | WARPNET org PIN |
| `darknet connect` | DARKNET | DARKNET org PIN |
| `openchannel connect` | OPEN CHANNEL | its org PIN |

Each command prints a private `OSC 1338;<payload>`; Terminal.jsx catches it → `window.nova.codex.open(payload)` → main `openGameWindow(hash)` opens a themed window.

### PINs (`pins.js`) — client-side only (fine for a friends' game)
- 10 traveler PINs + `ADMIN_PIN` (`271828`).
- One `ORG_PINS` per faction.
- The actual values are in `pins.js`; regenerate freely.

### The Codex window (`CodexApp.jsx`)
Flow: `CodexBoot` (~15s retro boot, skippable) → `CodexGate` (PIN) → system.
- **Roles:** admin sees ALL filings + each filer's PIN + full detail; a user files **one**
  travel plan (character sheet) and sees other travelers only redacted ("F. Sur").
- **Character sheet** = an "interstellar travel plan": designation, species, allegiance,
  role, rank (dependent dropdowns from `lore.FACTIONS`), origin, tier, ability array
  (with **per-species modifiers** from `lore.SPECIES`), disposition, cargo, dossier, and
  **faction-gated cybernetics** (`lore.cyberneticsClearance`).
- **Storage:** Firestore when configured, else local file. See §7.
- Theme: **cherry red on cream** (`codex.css`).

### Org terminals (`OrgApp.jsx` → `OrgBoot` → `FactionTerminal.jsx`)
Flow: PIN gate → `OrgBoot` (short per-org boot, lines in `lore.FACTION_BOOTS`) → terminal.
`FactionTerminal` is **tabbed**: BRIEFING · RESOURCES · COMMON REFERENCE · `<feature>`.
- **Per-faction theming** via an `fs-<factionId>` class (FLEETNET gold grid, BLACKFILE red
  glow, DARKNET neon glitch, WARPNET starfield, CIVNET blue grid, OPEN CHANNEL gray) — CSS
  in `codex.css`, colors from `lore.FACTION_TERMINALS[x].{accent,bg,ink}`.
- **COMMON REFERENCE** = `lore.FACTION_KNOWLEDGE` (accordion; lore + real general knowledge).
- **Features** (`features/OrgFeature.jsx` dispatches by faction):
  - `FleetCommand` — Marine-ID sign-in → live **orders feed**; command console (admin)
    transmits orders (recipient/priority/body) with acknowledgements. Uses `orders.js`.
  - `CivnetCourses`, `BlackfileCases`, `WarpnetRouter`, `DarknetMarket`, `OpenChannelBoard`
    — local, `lore.js`-driven interactive features.

---

## 7. Central sync (Firebase/Firestore) — `store.js`, `orders.js`, `firebaseConfig.js`

- **Not yet activated.** `firebaseConfig.js` has empty placeholders; `isConfigured()`
  gates remote vs local. **User must paste their Firebase web config** (see `ARIES_SETUP.md`).
- When configured: traveler roster syncs live (collection `aries_travelers`), FLEETNET
  orders sync live (collection `fleet_orders`). Admin sees filings/orders as they arrive.
- When **not** configured: local fallback — Codex uses the `codex:*` file IPC; orders use
  `localStorage` + cross-window `storage` events (same-machine only).
- Firebase is **dynamically imported** (lazy chunk) so the terminal window never loads it.
- **CSP** in `main/index.js` allows only Firebase hosts on `connect-src`; everything else
  stays locked down.
- Keep the repo **private** (config baked into builds; Firestore rules are open). Auth
  hardening (anonymous auth / App Check) is an available future task.

---

## 8. Conventions & environment gotchas

- **Cannot GUI-test here.** The dev machine's headless display is wedged; you build,
  unit-test, and reason, then the user visually verifies. Say so honestly. Diagnose
  runtime issues by reproducing the shell/PTY in a script (a `python pty.fork` repro
  found the typing bug), not by guessing.
- **Linux GPU/sandbox:** main.js appends `--no-sandbox` + disables GPU **on Linux only**
  (gated by `process.platform`); Win/Mac keep accel+sandbox. Overrides: `NOVA_FORCE_GPU=1`,
  `NOVA_SOFTWARE=1`. Don't remove these — the hybrid GPU hard-aborts on window drag otherwise.
- **Dev vs prod:** React StrictMode was removed (double-mount churned xterm). Prod build is
  stable; the launcher uses it.
- **Cross-platform packaging** needs the CI matrix (`.github/workflows/release.yml`) — Mac
  can't build on Linux; node-pty compiles per-OS.
- **Style:** match surrounding code (2-space indent, single quotes, no semicolons-optional
  ASI style already in use, terse comments explaining *why*). Keep new lore/config in
  `lore.js`/`pins.js`, not hardcoded in components.
- **Commits:** the user commits/pushes. If asked to commit, end messages with the
  `Co-Authored-By: Claude Opus 4.8 (1M context)` trailer and never push.

---

## 9. Testing

Vitest, node env, `src/**/*.test.js` (42 tests):
- `main/lib/spawn.test.js` — PTY spawn arg safety.
- `main/lib/settings.test.js` — settings sanitize/clamp/round-trip.
- `main/lib/shellIntegration.test.js` — detectShell, script markers, buildIntegration, `aries`/`]1338;` hooks.
- `renderer/src/lib/{tabs,themes,commandColors}.test.js`.

No e2e runs here (needs a display; `e2e/` Playquiries exist per README but aren't wired into this env). Add unit tests for any new pure `lib/` logic.

---

## 10. Current state & pending work

**Done & committed (unpushed):** full terminal app; effects/themes/settings/palette/search/
autocomplete/status bar; packaging + auto-update; the entire ARIES subsystem (Codex with
roles/PINs/species-mods/cybernetics, 6 org terminals with per-org boots, theming, tabs,
Common Reference, and interactive features incl. the FLEETNET command console); Firebase
sync scaffolding with local fallback.

**Live-play layer (added 2026-07-02):** `codex/channels.js` — generic GM↔player
channels (Firestore when configured, else localStorage + storage events; same
pattern as orders.js). `aries system direct` (admin PIN) opens the **Director
Console** (`DirectorApp.jsx`, route `#director`): NewsNet, per-org bulletins,
NPC messaging, credit ledger, alert level + terminal-intrusion events, Caesar
intercepts, VK subjects + dossiers, campaign chronicle. Player side: NewsNet
crawl + alert band + intrusion overlay + TRAFFIC tab in org terminals; Codex
COMMS tab (mail + ledger) + incident log in the Destination Briefing; BLACKFILE
Voight-Kampff bench + unlockable dossiers; DARKNET market can link a ledger ID.
Unit tests in `codex/channels.test.js`. AI-controlled factions are designed but
NOT built — see `AI_FACTIONS.md` (blocked on the user's Anthropic API key).

**Terminal upgrades (2026-07-02, commits ec72837→e4b1f96):** all six
UPGRADE_PLAN.md phases shipped: perf pass (video pause on blur/hidden +
perf-mode OFF/ON/AUTO w/ jank+battery probe, PTY flood control lib/flood.js,
scrollback slider, 10-min tab parking via addon-serialize, ARIES code-split,
font preload), WebGL renderer (AUTO/DOM w/ fallback; DOM on this machine),
command blocks (lib/blocks.js + gutter overlay + Ctrl+↑/↓ + copy/re-run,
markers deferred via rAF per the typing-bug rule), persistent history
(main/lib/history.js JSONL + Ctrl+Shift+R overlay + frecency ghost seed),
broadcast input, safety paste + clipboard ring, launch profiles (buildSpawn
'custom'), custom-theme editor (makeCustomTheme) + per-tab themes + bg
playlists + font picker, quake mode (F12) + opt-in frameless titlebar.
New settings keys are all defaulted/validated in main/lib/settings.js.
NOT GUI-verified here (headless) — needs the user's visual pass.

**Pending / next (from the user):**
1. **Activate Firebase** — user pastes config + sets Firestore rules (`ARIES_SETUP.md`). Then verify live sync end-to-end (roster + fleet orders).
2. **More lore** — user will provide briefing/world text to expand `lore.js` (they said "expand briefings based on what I give you"; expanded modestly so far).
3. Possible: more per-org features (e.g. GM-postable DARKNET contracts / BLACKFILE case board like FLEETNET orders), auth hardening, per-species score caps, autocomplete phase-2 (Fig-spec popup), WebGL post-FX, frameless titlebar, quake mode.

**Do not:** push to git; use the work GitHub account; GUI-claim things you can't verify;
create xterm decorations in OSC handlers; put per-redraw work in the shell prompt.

---

## 11. Memory

Persistent project memory lives at `~/.claude/projects/-home-joshua-gohres/memory/`:
- `project_novaterminal.md` — full NovaTerminal history/decisions/gotchas.
- `project_aries_dnd.md` — the ARIES subsystem in detail (setting, PINs, mechanics, features).

Update these as you work (one fact per file; index in `MEMORY.md`).
