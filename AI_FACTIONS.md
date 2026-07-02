# AI-Controlled Factions — Design (Phase 3, not yet implemented)

Goal: NPC factions (Fleet Command, the Magi delegation, the Calrissian
delegation, the Dark Stars kingpin…) that read the live campaign and act in it
— posting bulletins, messaging players, reacting to news, and talking to each
other — so the game feels alive beyond the GM's direct control.

## Architecture

The channel layer built in `src/renderer/src/codex/channels.js` is the whole
integration surface. An AI faction is just another client:

- **Reads**: `aries_news`, `aries_bulletins`, `aries_mail` (addressed to it),
  `aries_events`, `aries_chronicle` — the same world state players see.
- **Writes**: the same channels the Director console writes — a bulletin to its
  own org, a mail from an NPC name, an intercept (its private traffic to
  another AI faction, Caesar-encrypted so players can decode it).

### The Faction Director service

Runs ONLY on the GM's machine — proposed as a small Node sidecar
(`tools/faction-director/`) or a main-process module enabled by config. Never
in the packaged app for players.

- **API key**: `ANTHROPIC_API_KEY` env var or a gitignored local config in
  userData. NEVER committed — the repo already bakes Firebase config into
  builds, so the key must not travel the same path.
- **Model**: `claude-opus-4-8` per faction call (short calls; ~1–3¢ per
  action). Per-faction override possible (e.g. `claude-haiku-4-5` for
  background chatter).
- **Trigger-driven, not a loop**: wake on (a) mail addressed to the faction,
  (b) a new news/event post, (c) a GM director's note, (d) a slow heartbeat
  (e.g. every 10–15 min of session time). Each wake = one API call.
- **Prompt**: persona file + secrets policy + a digest of recent channel
  activity + the trigger. Personas live in `personas/<faction>.md`.
- **Structured output**: use `output_config.format` (json_schema) so every
  response is a validated action list:

```json
{
  "actions": [
    { "type": "post_bulletin", "faction": "marines", "from": "FLEET COMMAND", "body": "…" },
    { "type": "send_mail", "from": "ENVOY VESH", "to": "Fen Sur", "body": "…" },
    { "type": "post_intercept", "targets": ["secret_police"], "shift": 7, "plaintext": "…" },
    { "type": "none", "reason": "nothing warrants a response" }
  ]
}
```

### GM controls (defaults)

- **Approval queue first**: actions land in a new Director tab (AI QUEUE) as
  pending docs in an `aries_ai_queue` channel; GM approves/edits/rejects.
  Per-faction toggle to autonomous once trusted; global kill switch.
- **Rate limits**: max N actions per faction per 10 minutes; a faction that
  triggers with nothing to say must return `none`.

### Secrets policy (hard rules)

- No persona ever contains Harrison Bailey's control of the Secret Police.
- The cause of the Old City's fall is never in any prompt.
- Each persona lists what its faction knows, suspects, and must never reveal;
  the model can't leak what it was never told, so the prompt is the boundary.

### Build steps when the API key exists

1. `tools/faction-director/` Node script: subscribe channels via the Firebase
   web SDK (reuse `firebaseConfig`), trigger router, Anthropic SDK calls with
   structured output, writer with rate limiter.
2. `personas/` — one markdown file per faction (voice, goals, knowledge,
   forbidden knowledge, action guidance).
3. Director console: AI QUEUE tab (approve/edit/reject) + per-faction
   autonomous toggles + kill switch.
4. Dry-run mode: log actions without posting, for tuning persona voice.
