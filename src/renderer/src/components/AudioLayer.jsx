import { useEffect, useRef } from 'react'

// Audio is auto-discovered like the backgrounds/videos: drop a loopable ambient
// bed into assets/audio/hum and any number of tracks into assets/audio/music —
// they're bundled via import.meta.glob for dev and prod. Everything is off by
// default (see settings) so the app is silent until the user opts in.
const humMods = import.meta.glob('../assets/audio/hum/*.{mp3,ogg,m4a,webm,wav}', {
  eager: true, query: '?url', import: 'default'
})
const musicMods = import.meta.glob('../assets/audio/music/*.{mp3,ogg,m4a,webm,wav}', {
  eager: true, query: '?url', import: 'default'
})
const toList = (m) => Object.entries(m).sort((a, b) => a[0].localeCompare(b[0])).map(([, src]) => src)

export const HUM_TRACKS = toList(humMods)
export const MUSIC_TRACKS = toList(musicMods)

export default function AudioLayer({ hum, music, musicTrack, volume, onTrackEnd }) {
  const humRef = useRef(null)
  const musicRef = useRef(null)

  // Ambient hum: a quiet, always-looping bed (kept well below music level).
  useEffect(() => {
    const el = humRef.current
    if (!el) return
    el.volume = Math.min(1, volume * 0.4)
    if (hum) el.play().catch(() => { /* autoplay gate; a later toggle retries */ })
    else el.pause()
  }, [hum, volume])

  // Music playlist: play the current track; remounts (via key) on track change.
  useEffect(() => {
    const el = musicRef.current
    if (!el) return
    el.volume = volume
    if (music) el.play().catch(() => {})
    else el.pause()
  }, [music, volume, musicTrack])

  if (!HUM_TRACKS.length && !MUSIC_TRACKS.length) return null
  const musicSrc = MUSIC_TRACKS.length ? MUSIC_TRACKS[musicTrack % MUSIC_TRACKS.length] : null
  return (
    <>
      {HUM_TRACKS.length > 0 && <audio ref={humRef} src={HUM_TRACKS[0]} loop preload="auto" />}
      {musicSrc && <audio ref={musicRef} key={musicSrc} src={musicSrc} preload="auto" onEnded={onTrackEnd} />}
    </>
  )
}
