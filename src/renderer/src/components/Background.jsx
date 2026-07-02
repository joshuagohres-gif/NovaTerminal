import { useEffect, useRef, useState } from 'react'

// Backgrounds are auto-discovered from src/renderer/src/assets at build time via
// Vite's import.meta.glob — drop any file into assets/backgrounds (images/gifs)
// or assets/videos (mp4/webm) and it's picked up automatically, in dev and prod.
const imageMods = import.meta.glob('../assets/backgrounds/*.{jpg,jpeg,png,gif,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
})
const videoMods = import.meta.glob('../assets/videos/*.{mp4,webm,mov}', {
  eager: true,
  query: '?url',
  import: 'default'
})

function prettify(path) {
  const base = path.split('/').pop().replace(/\.[^.]+$/, '')
  const [set, ...rest] = base.split('-')
  let name = (rest.join('-') || set).replace(/^\d+[_-]?/, '').replace(/[_-]+/g, ' ').trim()
  return rest.length ? `${set} · ${name}` : name || set
}

function toList(mods, kind) {
  return Object.entries(mods)
    .map(([path, src]) => ({ name: prettify(path), src, kind }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export const IMAGE_BACKGROUNDS = toList(imageMods, 'image')
export const VIDEO_BACKGROUNDS = toList(videoMods, 'video')

export default function Background({ src, opacity = 1, dim = false, pauseOnBlur = true, forcePause = false }) {
  const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(src || '')
  const vidRef = useRef(null)
  // Decoding a looping video costs real CPU on this software-rendered stack, so
  // stop it whenever it can't be seen (window hidden/unfocused) or performance
  // mode asks for a static frame (forcePause). The paused frame stays visible.
  const [unseen, setUnseen] = useState(false)
  useEffect(() => {
    const update = () => setUnseen(document.hidden || (pauseOnBlur && !document.hasFocus()))
    update()
    document.addEventListener('visibilitychange', update)
    window.addEventListener('blur', update)
    window.addEventListener('focus', update)
    return () => {
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('blur', update)
      window.removeEventListener('focus', update)
    }
  }, [pauseOnBlur])
  const paused = forcePause || unseen
  useEffect(() => {
    const v = vidRef.current
    if (!v) return
    if (paused) v.pause()
    else v.play().catch(() => { /* not ready yet — autoplay attr covers it */ })
  }, [paused, src])
  // While a command runs, gently dim + desaturate so foreground output pops.
  const style = {
    opacity: dim ? Math.max(0.1, opacity * 0.55) : opacity,
    filter: dim ? 'brightness(0.6) saturate(0.7)' : 'none'
  }
  return (
    <div className="bg">
      {src &&
        (isVideo ? (
          <video
            key={src}
            ref={vidRef}
            className="bg-media"
            style={style}
            src={src}
            autoPlay={!paused}
            loop
            muted
            playsInline
            draggable={false}
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ) : (
          <img
            className="bg-media"
            style={style}
            src={src}
            alt=""
            draggable={false}
            onError={(e) => { e.currentTarget.style.display = 'none' }}
          />
        ))}
      <div className="bg-tint" />
    </div>
  )
}
