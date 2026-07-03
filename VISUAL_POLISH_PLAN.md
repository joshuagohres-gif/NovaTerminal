# NovaTerminal Visual Polish Plan

> **STATUS (2026-07-02): ALL FOUR PHASES IMPLEMENTED** (commits ab7b45f →
> 64eac71, 84 unit tests green). Pending user decisions after visual pass:
> (1) glass default on Linux — test blur cost on the software-rendered stack
> and toggle "Frosted glass panels" off if janky (perf mode also strips it);
> (2) whether the lighter under-glass panel alpha needs a nudge on busy video
> backgrounds. Checklists below are the verification reference.

Scope agreed 2026-07-02: glassmorphism (1), layered elevation (2), radius +
hairline audit (4), tab redesign (5), typography hierarchy (6), focus-ring
unification (7, light touch), micro-transitions (8), theme-matched xterm ANSI
palette (10), terminal padding (11). Explicitly out of scope: text-protection
gradient (3), background cross-fade (9).

Ground rules: everything is CSS-token-driven so themes stay data-only; heavy
compositing (blur) gates off under performance mode; `.reduce-motion`
continues to neutralize all new animation; every phase ends build+tests green
with a user visual checklist (no GUI here). The panel was just lightened to
50% alpha — glass (Phase B) is what makes that brightness read as intentional.

---

## Phase A — Design tokens + small unifications (items 4, 6, 7, 8-foundation)

The token layer everything else consumes. Mostly `styles.css`; no JS.

**A1. Tokens** — define once on `:root`:
- Radii: `--r-sm: 6px; --r-md: 8px; --r-lg: 12px` and replace every hardcoded
  `border-radius` in styles.css + codex.css chrome (audit: grep `border-radius`).
- Motion: `--t-fast: 130ms cubic-bezier(0.2, 0, 0, 1); --t-slow: 240ms …` —
  all transitions reference these; `.reduce-motion` sets them to `0ms`.
- Hairlines: `--hairline: 1px solid rgba(var(--accent-rgb), 0.12)` plus an
  inner-highlight utility (`inset 0 1px 0 rgba(255,255,255,0.04)`); replace the
  heavier `--panel-edge` borders on chrome (keep `--panel-edge` for theme
  compatibility — it becomes the *strong* edge, hairline the default).
- Fonts: `--font-ui: 'Orbitron', system-ui, sans-serif` (display/labels),
  `--font-chrome: system-ui, 'Segoe UI', sans-serif` (small UI text),
  `--font-mono: 'Share Tech Mono', monospace` (terminal + data values).

**A2. Typography hierarchy (6)** — apply the font tokens:
- Chrome labels (tab titles, settings labels, palette hints, status-bar theme/
  clock) → `--font-chrome` at 11–12px, `letter-spacing: 0.3px`.
- Data values stay mono: cwd, git branch, exit/duration, history rows.
- Section headers (settings h4, brand) stay Orbitron but normalize sizes to a
  small scale (11/13/16/20).

**A3. Focus ring (7, light touch)** — one rule set:
- `:focus-visible { outline: 2px solid rgba(var(--accent-rgb), 0.7); outline-offset: 1px }`
  on buttons/inputs/tabs; remove the ad-hoc `box-shadow` focus styles.
- Focused pane keeps its current inset ring but switches to the same rgba
  formula so pane focus + control focus share one language.

Verify (user): settings/palette/tabs look consistent; keyboard-Tab around the
settings panel shows one coherent ring; no mono font left on chrome labels.

## Phase B — Materials: glass, elevation, padding (items 1, 2, 11)

**B1. Glassmorphism (1)** — `backdrop-filter: blur(14px) saturate(1.2)` on:
`.pane` (the terminal surface), `.topbar`, `.statusbar`, `.modal`, `.palette`,
dropdown menus. Implementation notes:
- New setting `glassPanels` (default ON). Effective value = setting AND NOT
  perfActive — reuse the existing `perfActive` wiring; a `glass` class on the
  app root gates all backdrop-filter rules, so perf mode strips blur cost.
- With glass on, panel alpha can drop further (0.5 → 0.42) because blur carries
  legibility; encode as `.app.glass .pane { background: <lower-alpha panel> }`
  via `color-mix(in srgb, var(--panel) 84%, transparent)` — no theme edits.
- RISK: this is real compositing cost on the software-rendered Linux stack.
  If the user reports jank, the setting (or perf AUTO) turns it off — and we
  ship it OFF-by-default on Linux if their verification says it's heavy
  (decide after their test; keep the decision one boolean).

**B2. Layered elevation (2)** — three surface levels via color-mix on --panel:
- `--surface-0` (recessed: topbar, tabbar, statusbar) = panel mixed 12% toward
  black; `--surface-1` (default: pane) = `--panel`; `--surface-2` (raised:
  modals, palette, dropdowns, block menu) = panel mixed 10% toward white +
  `box-shadow: 0 12px 40px rgba(0,0,0,0.45)` + hairline top highlight.
- Active tab sits on `--surface-1` while the tabbar is `--surface-0` — the
  "lifted" read that makes tabs look native.

**B3. Terminal padding (11)** — 10px inset around terminal text:
- Add the padding to `.terminal-host` (overlays already position via the
  measured `.xterm-screen` offset, and the fit/canvas math reads client sizes,
  so they follow). Verify the FitAddon accounts for padding — if it overflows,
  wrap xterm in an inner unpadded div instead (10-minute fallback, noted here
  so it isn't debugged from scratch).

Verify (user): brightness + glass together over a video background; drag a
window over the app (compositing stress); modals visibly "float"; no xterm
row clipped at the bottom edge after the padding change.

## Phase C — Tab redesign + motion pass (items 5, 8)

**C1. Tabs (5)** — underline-indicator style:
- Tab: transparent background, `--font-chrome` label, accent underline bar on
  the active tab (`::after`, 2px, `--r-sm` ends), ghost hover
  (`rgba(var(--accent-rgb), 0.07)`), close × hidden until hover/active
  (`opacity` transition), drag-reorder + rename affordances unchanged.
- Tab width behavior: min 90px / max 220px with ellipsis (currently intrinsic);
  the + button and split buttons pick up hairline styling from Phase A.
- The quake window inherits automatically (same component).

**C2. Motion pass (8)** — apply `--t-fast` everywhere interactive:
- Tab hover/active underline slide, settings panel slide-in (translateX 12px +
  fade), palette + modals enter (fade + scale 0.98→1, `--t-fast`), dropdown
  fade, status-bar segment changes (opacity only — no layout animation),
  update-toast slide-up. All keyframes ≤ 240ms, opacity/transform only (no
  layout properties — software renderer).
- `.reduce-motion` already zeroes these via the token override in A1.

Verify (user): tab switching feels snappy not laggy; nothing animates on
`prefers-reduced-motion`; palette/modal entrances are subtle (blink-and-miss,
not showy).

## Phase D — Theme-matched terminal palette (item 10)

**D1. ANSI ramps in themes** (`lib/themes.js` + tests):
- Each built-in theme gets a curated 16-color `ansi` array (black, red, green,
  yellow, blue, magenta, cyan, white + brights) tuned to its accent — golden
  gets warm amber-leaning brights, matrix green-leaning, synthwave
  magenta/violet, ice cyan/blue. Keep reds/greens clearly red/green (exit
  codes, diffs must stay readable at a glance).
- `makeCustomTheme` derives a default ramp: standard ANSI hues with brights
  tinted 15% toward the accent via `mixHex` — tested (16 entries, valid hex,
  red stays red-dominant).
- themes.test.js: every theme + generated customs have `ansi.length === 16`.

**D2. Apply to xterm** (`Terminal.jsx`, `App.jsx`):
- App passes `xtermTheme` (theme.xterm + ansi mapped to xterm's
  black/red/…/brightWhite keys, background stays transparent).
- Terminal sets it at creation and live via `term.options.theme = …` on
  change (cheap; xterm repaints). Selection/cursor colors come along.
- The cursor-trail accent already follows the theme via `accentArray`.

Verify (user): `ls --color`, a git diff, and htop under each theme — colors
harmonize but red/green semantics stay obvious; switching themes recolors
existing output live.

---

## Order, sizing, risk

| Phase | Items | Size | Risk | Depends on |
|---|---|---|---|---|
| A | tokens, typography, focus | M | Low | — |
| B | glass, elevation, padding | M | Medium (blur cost on software rendering; padding/fit) | A (tokens) |
| C | tabs, motion | M | Low | A |
| D | ANSI palettes | S–M | Low | — (independent) |

One commit per phase; build + 80-test suite green each time. codex.css gets
the token treatment only where it shares chrome patterns (its cherry/faction
identity stays untouched). Settings additions: `glassPanels` only — everything
else is pure CSS. After the user's visual pass on B, make the final call on
glass default for Linux.
