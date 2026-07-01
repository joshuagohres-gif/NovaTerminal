// A soft two-note "done" chime synthesized with WebAudio — no audio asset
// needed, and it recolors nothing. Lazily creates a single AudioContext.
let ctx = null

export function playChime(volume = 0.08) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime
    const notes = [880, 1174.66] // A5 → D6, a gentle rising ping
    notes.forEach((f, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const t0 = now + i * 0.12
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(volume, t0 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35)
      o.connect(g)
      g.connect(ctx.destination)
      o.start(t0)
      o.stop(t0 + 0.4)
    })
  } catch { /* audio unavailable */ }
}
